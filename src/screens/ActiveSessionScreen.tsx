import { useState, useEffect } from 'react'
import { useApp } from '../hooks/useApp'
import { buildExerciseEntry } from '../algo/exerciseSelector'
import { ConfirmModal } from '../components/ConfirmModal'
import { ActiveExerciseCard } from '../components/ActiveExerciseCard'
import { SwapExerciseModal } from '../components/SwapExerciseModal'
import type { Exercise, Feel } from '../data/constants'
import { ladderNeighbors } from '../algo/ladders'
import { useT, localizeSessionType } from '../i18n'
import { playRestEnd } from '../audio/sound'

export function ActiveSessionScreen() {
  const { currentSession, updateCurrentSession, finishSession, discardCurrentSession, sessions, settings } = useApp()
  const t = useT()
  const [restRemaining, setRestRemaining] = useState(0)
  const [sentiment, setSentiment] = useState<string | null>(null)
  const [sessionNote, setSessionNote] = useState('')
  const [confirmFinish, setConfirmFinish] = useState(false)
  const [showAbandonModal, setShowAbandonModal] = useState(false)
  const [swapTargetIdx, setSwapTargetIdx] = useState<number | null>(null)

  // Fin du repos stockée dans la séance : le chrono survit au changement d'onglet.
  const currentExIdx = Math.min(currentSession?.currentExIdx ?? 0, Math.max(0, (currentSession?.exercises.length ?? 1) - 1))
  const setCurrentExIdx = (i: number) => { void updateCurrentSession(cs => ({ ...cs, currentExIdx: i })) }

  const restEndsAt = currentSession?.restEndsAt ?? null
  const restTotal = currentSession?.restTotal ?? 60

  const stopRest = () => updateCurrentSession(cs => ({ ...cs, restEndsAt: undefined, restTotal: undefined }))

  useEffect(() => {
    if (!restEndsAt) { setRestRemaining(0); return }
    // Repos déjà écoulé (retour après longtemps) : on le ferme sans sonner.
    if (restEndsAt - Date.now() <= 0) { stopRest(); return }
    setRestRemaining(Math.ceil((restEndsAt - Date.now()) / 1000))
    const i = setInterval(() => {
      const remain = Math.max(0, Math.ceil((restEndsAt - Date.now()) / 1000))
      setRestRemaining(remain)
      if (remain <= 0) {
        clearInterval(i)
        playRestEnd()
        try { navigator.vibrate && navigator.vibrate([100, 50, 100]) } catch {}
        stopRest()
      }
    }, 200)
    return () => clearInterval(i)
  }, [restEndsAt])

  if (!currentSession) {
    return (
      <div className="p-6 text-center">
        <div className="font-mono text-xs text-[var(--ink-dim)] tracking-widest">{t('live.none')}</div>
      </div>
    )
  }

  const exercises = currentSession.exercises || []
  const allLogged = exercises.every(ex => ex.logged)

  const logSet = async (exIdx: number, setIdx: number, field: string, value: any) => {
    await updateCurrentSession(cs => {
      const next = { ...cs, exercises: [...cs.exercises] }
      const ex = { ...next.exercises[exIdx] }
      if (field === 'notes') {
        ex.notes = value
      } else {
        ex.actualSets = ex.actualSets || Array.from({ length: ex.sets }, () => ({ weight: null, reps: null, rpe: null, done: false }))
        ex.actualSets = [...ex.actualSets]
        ex.actualSets[setIdx] = { ...ex.actualSets[setIdx], [field]: value }
      }
      next.exercises[exIdx] = ex
      return next
    })
  }

  const toggleSetDone = async (exIdx: number, setIdx: number) => {
    const ex = exercises[exIdx]
    const wasDone = ex.actualSets?.[setIdx]?.done
    await updateCurrentSession(cs => {
      const next = { ...cs, exercises: [...cs.exercises] }
      const exCopy = { ...next.exercises[exIdx] }
      exCopy.actualSets = exCopy.actualSets || Array.from({ length: exCopy.sets }, () => ({ weight: null, reps: null, rpe: null, done: false }))
      exCopy.actualSets = [...exCopy.actualSets]
      exCopy.actualSets[setIdx] = { ...exCopy.actualSets[setIdx], done: !wasDone }
      next.exercises[exIdx] = exCopy
      // Cocher une série lance le chrono de repos prévu pour l'exo ; décocher l'arrête.
      if (!wasDone && ex.restSeconds > 0) {
        next.restEndsAt = Date.now() + ex.restSeconds * 1000
        next.restTotal = ex.restSeconds
      } else if (wasDone) {
        next.restEndsAt = undefined
        next.restTotal = undefined
      }
      return next
    })
  }

  const markExerciseLogged = async (exIdx: number) => {
    await updateCurrentSession(cs => {
      const next = { ...cs, exercises: [...cs.exercises] }
      next.exercises[exIdx] = { ...next.exercises[exIdx], logged: true }
      return next
    })
    if (exIdx < exercises.length - 1) setCurrentExIdx(exIdx + 1)
  }

  const handleSkip = async (exIdx: number) => {
    await updateCurrentSession(cs => {
      const next = { ...cs, exercises: [...cs.exercises] }
      next.exercises[exIdx] = { ...next.exercises[exIdx], logged: true, skipped: true }
      return next
    })
    if (exIdx < exercises.length - 1) setCurrentExIdx(exIdx + 1)
  }

  // Signal « trop facile / trop dur » : enregistré avec l'exo, l'échelle bouge à la séance suivante
  const setFeel = async (exIdx: number, feel: Feel | undefined) => {
    await updateCurrentSession(cs => {
      const next = { ...cs, exercises: [...cs.exercises] }
      next.exercises[exIdx] = { ...next.exercises[exIdx], feel }
      return next
    })
  }
  const ladderCtx = { location: currentSession.location ?? 'gym', homeGear: settings?.homeGear ?? [] } as const

  const handleSwap = async (exIdx: number, replacementDef: Exercise) => {
    const newEntry = buildExerciseEntry(replacementDef, currentSession.style as 'heavy' | 'hyper' || 'hyper', sessions, currentSession.focus || 'upper', currentSession.location === 'home', settings?.homeMaxDumbbellKg)
    await updateCurrentSession(cs => {
      const next = { ...cs, exercises: [...cs.exercises] }
      next.exercises[exIdx] = { ...newEntry, swapped: true }
      next.muscleGroups = [...new Set(next.exercises.map(e => e.group))]
      return next
    })
    setSwapTargetIdx(null)
  }

  const finishWholeSession = async () => {
    const loggedExercises = exercises
      .filter(ex => !ex.skipped)
      .map(ex => {
        const sets = ex.actualSets || []
        const weights = sets.map(s => s.weight).filter((v): v is number => v != null)
        const repSets = sets.filter(s => s.reps != null)
        const reps = repSets.map(s => s.reps as number)
        // Charge par série alignée sur les reps : la progression vérifie le haut de fourchette à la charge de travail
        const perSet = repSets.map(s => s.weight)
        const setWeights = perSet.length > 0 && perSet.every((v): v is number => v != null && v > 0) ? perSet as number[] : null
        const rpes = sets.map(s => s.rpe).filter((v): v is number => v != null)
        const avgRpe = rpes.length ? rpes.reduce((a, b) => a + b, 0) / rpes.length : null
        return {
          id: ex.id, name: ex.name, group: ex.group,
          weight: weights.length ? Math.max(...weights) : null,
          reps, rpe: avgRpe, notes: ex.notes || '',
          ...(setWeights ? { weights: setWeights } : {}),
          repsTarget: ex.repsTarget,
          ...(ex.feel ? { feel: ex.feel } : {}),
        }
      })
    await finishSession({ ...currentSession, loggedExercises, sentiment: sentiment || undefined, sessionNote })
  }

  return (
    <div className="p-4 max-w-screen-md mx-auto pb-safe anim-fade-up">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="font-mono text-[10px] text-[var(--accent)] tracking-widest">{t('live.label')}</div>
          <div className="font-display text-xl">{localizeSessionType(currentSession.type)}</div>
        </div>
        <button onClick={() => setShowAbandonModal(true)} className="btn btn-ghost text-[10px] px-2 py-1 btn-danger">{t('live.abandon')}</button>
      </div>

      {restEndsAt !== null && restRemaining > 0 && (
        <div className="card p-3 mb-3 border-[var(--accent)] bg-[var(--bg-3)]">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-mono text-[10px] text-[var(--accent)] tracking-widest">{t('live.rest')}</div>
              <div className="font-display text-3xl leading-none">
                {String(Math.floor(restRemaining / 60)).padStart(2, '0')}:{String(restRemaining % 60).padStart(2, '0')}
              </div>
            </div>
            <button onClick={() => { stopRest(); setRestRemaining(0) }} className="btn btn-ghost text-[10px]">{t('live.skip')}</button>
          </div>
          <div className="mt-2 h-1 bg-[var(--bg)] relative">
            <div
              className="absolute top-0 left-0 h-1 bg-[var(--accent)]"
              style={{ width: `${100 - (restRemaining / restTotal) * 100}%`, transition: 'width 0.2s linear' }}
            ></div>
          </div>
        </div>
      )}

      <div className="flex gap-1 mb-4">
        {exercises.map((ex, i) => (
          <button
            key={i}
            onClick={() => setCurrentExIdx(i)}
            className={`flex-1 h-1.5 ${ex.logged ? 'bg-[var(--accent)]' : i === currentExIdx ? 'bg-[var(--ink)]' : 'bg-[var(--line)]'}`}
          />
        ))}
      </div>

      <div className="space-y-3">
        {exercises.map((ex, i) => (
          <ActiveExerciseCard
            key={ex.id + i}
            ex={ex} idx={i}
            expanded={i === currentExIdx}
            onExpand={() => setCurrentExIdx(i)}
            onToggleSetDone={toggleSetDone}
            onLogSet={logSet}
            onMarkLogged={markExerciseLogged}
            onRequestSwap={idx => setSwapTargetIdx(idx)}
            onSkip={handleSkip}
            ladder={ladderNeighbors(ex.id, ladderCtx)}
            onFeel={setFeel}
            onSwitchVariant={handleSwap}
          />
        ))}
      </div>

      {allLogged && !confirmFinish && (
        <button onClick={() => setConfirmFinish(true)} className="btn btn-primary w-full mt-6 py-4">
          {t('live.finish')}
        </button>
      )}

      {confirmFinish && (
        <div className="card p-5 mt-6 anim-fade-up">
          <div className="font-mono text-[10px] text-[var(--accent)] tracking-widest">{t('live.debrief')}</div>
          <div className="font-display text-2xl mt-1">{t('live.howWasIt')}</div>
          <div className="mt-4 flex gap-2 justify-between">
            {[
              { emoji: '😤', key: 'angry',  label: t('live.mood.angry') },
              { emoji: '😌', key: 'zen',    label: t('live.mood.zen') },
              { emoji: '💪', key: 'strong', label: t('live.mood.strong') },
              { emoji: '🥴', key: 'flat',   label: t('live.mood.flat') },
            ].map(s => (
              <button
                key={s.key}
                onClick={() => setSentiment(s.key)}
                className={`flex-1 p-3 card text-center ${sentiment === s.key ? 'border-[var(--accent)]' : ''}`}
              >
                <div className="text-2xl">{s.emoji}</div>
                <div className="font-mono text-[9px] text-[var(--ink-dim)] tracking-widest mt-1">{s.label}</div>
              </button>
            ))}
          </div>
          <div className="mt-4">
            <div className="font-mono text-[10px] text-[var(--ink-dim)] tracking-widest mb-2">{t('live.notes')}</div>
            <textarea
              value={sessionNote}
              onChange={e => setSessionNote(e.target.value)}
              rows={3}
              placeholder={t('live.notesPlaceholder')}
              className="w-full p-3 text-sm"
            />
          </div>
          <button onClick={finishWholeSession} className="btn btn-primary w-full mt-4">{t('live.save')}</button>
          <button onClick={() => setConfirmFinish(false)} className="btn btn-ghost w-full mt-2 text-[11px]">{t('live.back')}</button>
        </div>
      )}

      {showAbandonModal && (
        <ConfirmModal
          title={t('today.abandonTitle')}
          body={t('live.abandonBody')}
          confirmLabel={t('today.abandonConfirm')}
          onConfirm={async () => { setShowAbandonModal(false); await discardCurrentSession() }}
          onCancel={() => setShowAbandonModal(false)}
        />
      )}

      {swapTargetIdx !== null && (
        <SwapExerciseModal
          currentExercise={exercises[swapTargetIdx]}
          onSelect={replacement => handleSwap(swapTargetIdx, replacement)}
          onCancel={() => setSwapTargetIdx(null)}
        />
      )}
    </div>
  )
}
