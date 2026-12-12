import { useState, useEffect, useMemo } from 'react'
import { useApp } from '../hooks/useApp'
import { buildNextSession, buildSessionFromType, estimateDuration, equipmentContext } from '../algo/sessionBuilder'
import { CheckInCard } from '../components/CheckInCard'
import { isCheckInFresh } from '../algo/checkIn'
import type { CheckInAnswers, Energy } from '../algo/checkIn'
import { daysSinceLastSession } from '../algo/recovery'
import { shouldProposeDeload } from '../algo/deload'
import { computeFrequency, detectMesocycle } from '../algo/frequency'
import { ConfirmModal } from '../components/ConfirmModal'
import { ExercisePreviewCard } from '../components/ExercisePreviewCard'
import { SwapPanel } from '../components/SwapPanel'
import { MetaBlock } from '../components/MetaBlock'
import { ActivityBar } from '../components/ActivityBar'
import { useT, useLang, dateLocale, localizeSessionType } from '../i18n'
import type { MessageKey } from '../i18n'

const ENERGY_LABEL: Record<Energy, MessageKey> = { low: 'checkin.sumLow', ok: 'checkin.sumOk', high: 'checkin.sumHigh' }

export function TodayScreen() {
  const { sessions, activities, settings, currentSession, startSession, setTab, discardCurrentSession, updateSettings } = useApp()
  const t = useT()
  const lang = useLang()
  const [useDeload, setUseDeload] = useState(false)
  const [deloadAvailable, setDeloadAvailable] = useState(false)
  const [forcedSplit, setForcedSplit] = useState<string | null>(null)
  const [forcedSessionKey, setForcedSessionKey] = useState<string | null>(null)
  const [regenNonce, setRegenNonce] = useState(0)
  const [showAbandonModal, setShowAbandonModal] = useState(false)
  const [dismissDoubleSession, setDismissDoubleSession] = useState(false)
  const [dismissMesocycle, setDismissMesocycle] = useState(false)
  const [editCheckIn, setEditCheckIn] = useState(false)

  const lastCompletedAt = useMemo(() => {
    const times = sessions.filter(s => s.completed).map(s => new Date(s.date).getTime())
    return times.length ? Math.max(...times) : null
  }, [sessions])

  // Check-in valable (< 3 h, aucune séance terminée depuis) → pas de nouvelle question
  const last = settings?.lastCheckIn
  const checkInDone = !editCheckIn && isCheckInFresh(last, lastCompletedAt)
  const checkIn = checkInDone && last && !last.skipped ? { energy: last.energy, minutes: last.minutes } : undefined

  useEffect(() => {
    setDeloadAvailable(shouldProposeDeload(sessions, settings!))
  }, [sessions, settings])

  const proposedSession = useMemo(() => {
    if (!settings || !checkInDone) return null

    // La récup du jour passe par l'énergie du check-in ; la réduction liée à la durée de pause reste automatique
    if (forcedSessionKey) {
      return buildSessionFromType(forcedSessionKey, sessions, 'good', useDeload, forcedSplit || '', equipmentContext(settings), settings.excludedGroups || [], checkIn, activities)
    }

    return buildNextSession(sessions, settings, {
      recovery: 'good',
      deload: useDeload,
      acceptDeload: useDeload,
      split: forcedSplit || undefined,
      checkIn,
      activities,
    })
  }, [sessions, activities, settings, checkInDone, checkIn?.energy, checkIn?.minutes, useDeload, forcedSplit, forcedSessionKey, regenNonce, lang])

  const resetProposal = () => {
    setUseDeload(false)
    setForcedSplit(null)
    setForcedSessionKey(null)
    setRegenNonce(n => n + 1)
  }

  const submitCheckIn = async (answers: CheckInAnswers) => {
    setEditCheckIn(false)
    await updateSettings({
      location: answers.location,
      lastCheckIn: { energy: answers.energy, minutes: answers.minutes, at: new Date().toISOString() },
    })
  }

  const skipCheckIn = async () => {
    setEditCheckIn(false)
    await updateSettings({
      lastCheckIn: { energy: last?.energy ?? 'ok', minutes: last?.minutes ?? null, at: new Date().toISOString(), skipped: true },
    })
  }

  if (currentSession) {
    return (
      <div className="p-4 max-w-screen-md mx-auto">
        <div className="card p-5 anim-fade-up border-[var(--accent)]">
          <div className="font-mono text-[10px] text-[var(--accent)] tracking-widest">{t('today.activeSession')}</div>
          <div className="font-display text-2xl mt-2">{localizeSessionType(currentSession.type)}</div>
          <div className="font-mono text-xs text-[var(--ink-dim)] mt-1">
            {t('today.inProgress', { done: currentSession.exercises?.filter(e => e.logged).length || 0, total: currentSession.exercises?.length || 0 })}
          </div>
          <button onClick={() => setTab('active')} className="btn btn-primary w-full mt-4">{t('today.resume')}</button>
          <button onClick={() => setShowAbandonModal(true)} className="btn btn-ghost w-full mt-2 text-[10px] btn-danger">
            {t('today.abandon')}
          </button>
        </div>
        {showAbandonModal && (
          <ConfirmModal
            title={t('today.abandonTitle')}
            body={t('today.abandonBody')}
            confirmLabel={t('today.abandonConfirm')}
            onConfirm={async () => { setShowAbandonModal(false); await discardCurrentSession() }}
            onCancel={() => setShowAbandonModal(false)}
          />
        )}
      </div>
    )
  }

  if (!checkInDone && settings) {
    const days = daysSinceLastSession(sessions)
    return (
      <div className="p-4 max-w-screen-md mx-auto">
        <CheckInCard
          initial={{ location: settings.location ?? 'gym', energy: last?.energy ?? 'ok', minutes: last?.minutes ?? null }}
          pauseDays={days > 3 && isFinite(days) ? Math.round(days) : null}
          onSubmit={submitCheckIn}
          onSkip={skipCheckIn}
        />
      </div>
    )
  }

  if (!proposedSession) return null

  if ((proposedSession as any).type === 'rest') {
    return (
      <div className="p-4 max-w-screen-md mx-auto">
        <ActivityBar />
        <div className="card p-6 anim-fade-up">
          <div className="font-mono text-[10px] text-[var(--ink-dim)] tracking-widest">{t('today.rest')}</div>
          <div className="font-display text-3xl mt-2 leading-tight">{t('today.restTitle')}</div>
          <div className="text-sm text-[var(--ink-dim)] mt-3">{proposedSession.note}</div>
        </div>
      </div>
    )
  }

  const lastSession = sessions.filter(s => s.completed).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0]
  const hoursSinceLast = lastSession ? ((Date.now() - new Date(lastSession.date).getTime()) / (60 * 60 * 1000)) : null

  // Bug modéré #4 — Double session même jour
  // Jour local (pas UTC) : à 0h30 à Paris, la séance de la veille n'est pas « aujourd'hui »
  const today = new Date().toDateString()
  const trainedToday = sessions.some(s => s.completed && new Date(s.date).toDateString() === today)

  // Bug modéré #5 — Split transition
  const lastSplit = lastSession?.split ?? null
  const splitChanged = lastSplit && lastSplit !== proposedSession.split

  // Bug modéré #1 — Mésocycle
  const mesocycle = detectMesocycle(sessions)

  return (
    <div className="p-4 max-w-screen-md mx-auto pb-with-action">
      <div className="flex items-center justify-between mb-4 font-mono text-[10px] text-[var(--ink-dim)] tracking-widest">
        <div>{t('today.protocol', { split: proposedSession.split.toUpperCase() })}</div>
        <div>{new Date().toLocaleDateString(dateLocale(lang), { weekday: 'short', day: '2-digit', month: 'short' }).toUpperCase()}</div>
      </div>

      <div className="mb-4">
        <button
          onClick={() => setEditCheckIn(true)}
          className="w-full flex items-center justify-between p-2 border border-[var(--line)] font-mono text-[10px] tracking-widest"
        >
          <span>
            <span className="text-[var(--accent)]">■ {t(settings?.location === 'home' ? 'common.home' : 'common.gym')}</span>
            <span className="text-[var(--ink-dim)]">
              {checkIn ? ` · ${t(ENERGY_LABEL[checkIn.energy])} · ${checkIn.minutes === null ? t('checkin.noLimit') : `${checkIn.minutes} MIN`}` : ` · ${t('checkin.skipped')}`}
            </span>
          </span>
          <span className="text-[var(--ink-dim)]">{t('checkin.edit')}</span>
        </button>
        {settings?.location === 'home' && (settings.homeGear || []).length === 0 && (
          <button onClick={() => setTab('settings')} className="w-full mt-2 font-mono text-[10px] text-[var(--warn)] text-left">
            {t('today.noGear')}
          </button>
        )}
      </div>

      <ActivityBar />

      <div className="card-accent relative anim-fade-up">
        <div className="absolute top-0 right-0 w-16 h-1.5 bg-[var(--accent)]"></div>
        <div className="absolute top-0 right-16 w-8 h-1.5 stripes"></div>
        <div className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <div className="font-mono text-[10px] text-[var(--accent)] tracking-widest">{t('today.sessionNum', { n: sessions.filter(s => s.completed).length + 1 })}</div>
              <h2 className="font-display text-4xl mt-1 leading-none">{proposedSession.type}</h2>
            </div>
            <div className="text-right">
              <div className="font-display text-3xl">{proposedSession.exercises.length}</div>
              <div className="font-mono text-[10px] text-[var(--ink-dim)] tracking-widest">{t('today.exos')}</div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3">
            <MetaBlock label={t('today.volume')} value={proposedSession.plannedVolume || 0} unit={t('today.sets')} />
            <MetaBlock label={t('today.style')} value={t(proposedSession.style === 'heavy' ? 'today.styleHeavy' : 'today.styleHyper')} />
            <MetaBlock label={t('today.duration')} value={estimateDuration(proposedSession)} unit={t('today.min')} />
          </div>

          <div className="mt-5 pt-4 border-t border-[var(--line)]">
            <div className="font-mono text-[10px] text-[var(--ink-dim)] tracking-widest mb-2">{t('today.groups')}</div>
            <div className="flex flex-wrap gap-2">
              {proposedSession.muscleGroups.map(g => (
                <span key={g} className="font-mono text-[11px] px-2 py-1 bg-[var(--bg-3)] border border-[var(--line-bright)]">
                  {g.toUpperCase()}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-4 font-mono text-[11px] text-[var(--ink-dim)]">
            {lastSession
              ? t('today.lastTraining', { hours: Math.round(hoursSinceLast!), type: localizeSessionType(lastSession.type) })
              : t('today.firstSession')}
          </div>
        </div>
      </div>

      {/* Bug #4 — Double session */}
      {trainedToday && !dismissDoubleSession && (
        <div className="mt-3 card p-3 border-[var(--warn)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="font-mono text-[10px] text-[var(--warn)] tracking-widest">{t('today.doubleTitle')}</div>
              <div className="text-xs text-[var(--ink-dim)] mt-1">{t('today.doubleBody')}</div>
            </div>
            <button onClick={() => setDismissDoubleSession(true)} className="btn btn-ghost text-[10px] shrink-0">{t('common.ok')}</button>
          </div>
        </div>
      )}

      {/* Bug #5 — Split transition */}
      {splitChanged && (
        <div className="mt-3 card p-3 border-[var(--info)]">
          <div className="font-mono text-[10px] text-[var(--info)] tracking-widest">{t('today.splitChange')}</div>
          <div className="text-xs text-[var(--ink-dim)] mt-1">{t('today.splitChangeBody', { from: lastSplit, to: proposedSession.split })}</div>
        </div>
      )}

      {/* Bug #1 — Mésocycle */}
      {mesocycle.active && !dismissMesocycle && (
        <div className="mt-3 card p-3 border-[var(--info)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="font-mono text-[10px] text-[var(--info)] tracking-widest">{t('today.mesoTitle', { weeks: mesocycle.weeks })}</div>
              <div className="text-xs text-[var(--ink-dim)] mt-1">{t('today.mesoBody', { weeks: mesocycle.weeks, split: mesocycle.split })}</div>
            </div>
            <button onClick={() => setDismissMesocycle(true)} className="btn btn-ghost text-[10px] shrink-0">{t('common.ok')}</button>
          </div>
        </div>
      )}

      {proposedSession.note && (
        <div className="mt-3 card p-3 border-[var(--warn)]">
          <div className="font-mono text-[10px] text-[var(--warn)] tracking-widest mb-1">{t('today.rampTitle')}</div>
          <div className="text-xs text-[var(--ink-dim)]">{proposedSession.note}</div>
        </div>
      )}

      {deloadAvailable && !useDeload && (
        <div className="mt-3 card p-3 border-[var(--warn)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="font-mono text-[10px] text-[var(--warn)] tracking-widest">{t('today.deloadTitle')}</div>
              <div className="text-xs text-[var(--ink-dim)] mt-1">{t('today.deloadBody')}</div>
            </div>
            <button onClick={() => setUseDeload(true)} className="btn btn-ghost text-[10px]">{t('today.deloadAccept')}</button>
          </div>
        </div>
      )}
      {useDeload && (
        <div className="mt-3 card p-3 border-[var(--info)]">
          <div className="font-mono text-[10px] text-[var(--info)] tracking-widest">{t('today.deloadActive')}</div>
          <div className="text-xs text-[var(--ink-dim)] mt-1">{t('today.deloadActiveBody')} <button onClick={() => setUseDeload(false)} className="underline">{t('today.deloadCancel')}</button></div>
        </div>
      )}

      <div className="mt-5">
        <div className="font-mono text-[10px] text-[var(--ink-dim)] tracking-widest mb-3">{t('today.sequence', { n: proposedSession.exercises.length })}</div>
        <div className="space-y-2">
          {proposedSession.exercises.map((ex, i) => (
            <ExercisePreviewCard key={ex.id + i} ex={ex} idx={i} />
          ))}
        </div>
      </div>

      <SwapPanel
        currentSplit={proposedSession.split}
        currentKey={proposedSession.sessionKey}
        onForceSplit={s => { setForcedSplit(s); setForcedSessionKey(null); setRegenNonce(n => n + 1) }}
        onForceSession={k => { setForcedSessionKey(k); setRegenNonce(n => n + 1) }}
        onReset={resetProposal}
      />

      <div
        className="fixed left-0 right-0 border-t border-[var(--line-bright)]"
        style={{ bottom: 'calc(env(safe-area-inset-bottom) + 64px)', background: 'var(--bg)', zIndex: 25 }}
      >
        <div className="max-w-screen-md mx-auto px-4 py-3">
          <button onClick={() => startSession(proposedSession)} className="btn btn-primary w-full text-base py-4">
            {t('today.start')}
          </button>
        </div>
      </div>
    </div>
  )
}
