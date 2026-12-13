import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Session } from '../data/constants'
import { useT } from '../i18n'
import { applySessionEdit, setWeights, logUnit, type RepUnit, type SessionEdit } from '../algo/history'
import { MAX_SANE_KG } from '../algo/sanitize'
import { toLocalInput } from './ActivityModal'

interface Props {
  session: Session
  onSave: (session: Session) => void
  onCancel: () => void
}

interface Row { w: string; r: string }
interface ExState { id: string; name: string; unit: RepUnit; rpe: string; sets: Row[]; removed: boolean }

const str = (n: number | null | undefined) => (n == null ? '' : String(n))
/** '' → null ; virgule décimale acceptée (clavier iOS FR) ; NaN si illisible */
const parse = (s: string): number | null => (s.trim() === '' ? null : Number(s.replace(',', '.')))

const okWeight = (v: number | null) => v === null || (Number.isFinite(v) && v >= 0 && v <= MAX_SANE_KG)
const okReps = (v: number | null) => v !== null && Number.isInteger(v) && v >= 0 && v <= 1000
const okRpe = (v: number | null) => v === null || (Number.isFinite(v) && v >= 1 && v <= 10)

/** Modification d'une séance terminée : date, séries (charge, reps), RPE, note. */
export function EditSessionModal({ session, onSave, onCancel }: Props) {
  const t = useT()
  const initialWhen = toLocalInput(new Date(session.date))
  const [when, setWhen] = useState(initialWhen)
  const [note, setNote] = useState(session.sessionNote ?? '')
  const [exs, setExs] = useState<ExState[]>(() =>
    (session.loggedExercises || []).map(l => {
      const ws = setWeights(l)
      return {
        id: l.id, name: l.name, unit: logUnit(session, l.id),
        rpe: l.rpe != null ? String(Math.round(l.rpe * 2) / 2) : '',
        sets: (l.reps || []).map((r, i) => ({ w: str(ws[i]), r: String(r) })),
        removed: false,
      }
    }))

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])

  const patchEx = (i: number, f: (e: ExState) => ExState) => setExs(prev => prev.map((e, j) => (j === i ? f(e) : e)))
  const patchSet = (i: number, k: number, field: keyof Row, v: string) =>
    patchEx(i, e => ({ ...e, sets: e.sets.map((s, j) => (j === k ? { ...s, [field]: v } : s)) }))

  const kept = exs.filter(e => !e.removed && e.sets.length > 0)
  const whenDate = new Date(when)
  const dateOk = !isNaN(whenDate.getTime()) && whenDate.getTime() <= Date.now() + 60_000
  const valuesOk = kept.every(e => okRpe(parse(e.rpe)) && e.sets.every(s => okWeight(parse(s.w)) && okReps(parse(s.r))))
  const valid = dateOk && valuesOk && kept.length > 0

  const save = () => {
    if (!valid) return
    const edit: SessionEdit = {
      date: when !== initialWhen ? whenDate.toISOString() : undefined,
      note,
      exercises: kept.map(e => ({
        id: e.id,
        rpe: parse(e.rpe),
        sets: e.sets.map(s => ({ weight: parse(s.w), reps: parse(s.r) as number })),
      })),
    }
    onSave(applySessionEdit(session, edit))
  }

  const input = 'w-full px-2 py-1.5 text-sm'

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 anim-backdrop"
      style={{
        background: 'rgba(0,0,0,0.8)',
        paddingBottom: 'calc(env(safe-area-inset-bottom) + 80px)',
        paddingTop: 'calc(env(safe-area-inset-top) + 16px)',
      }}
      onClick={onCancel}
    >
      <div className="w-full max-w-md card-accent anim-scan" style={{ maxHeight: '85vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
        <div className="p-5">
          <div className="font-mono text-[10px] text-[var(--accent)] tracking-widest">{t('hist.editTitle')}</div>
          <div className="text-xs text-[var(--ink-dim)] mt-2">{t('hist.editHint')}</div>

          <div className="font-mono text-[10px] text-[var(--ink-dim)] tracking-widest mt-4 mb-2">{t('hist.date')}</div>
          <input
            type="datetime-local"
            value={when}
            max={toLocalInput(new Date())}
            onChange={e => setWhen(e.target.value)}
            className="w-full p-2 bg-[var(--bg-3)] border border-[var(--line)] text-[var(--ink)] font-mono text-xs"
          />

          <div className="space-y-4 mt-4">
            {exs.map((ex, i) => (
              <div key={ex.id} className="border-t border-[var(--line)] pt-3">
                <div className="flex items-center justify-between gap-2">
                  <div className={`font-display text-sm truncate ${ex.removed ? 'line-through text-[var(--ink-low)]' : ''}`}>{ex.name}</div>
                  <button
                    type="button"
                    onClick={() => patchEx(i, e => ({ ...e, removed: !e.removed }))}
                    className="font-mono text-[9px] tracking-widest text-[var(--ink-dim)] shrink-0"
                  >
                    {ex.removed ? t('hist.restoreEx') : t('hist.removeEx')}
                  </button>
                </div>

                {!ex.removed && (
                  <>
                    <div className="grid grid-cols-12 gap-2 font-mono text-[9px] text-[var(--ink-low)] tracking-widest px-1 mt-2">
                      <div className="col-span-2 text-center">{t('ex.colSet')}</div>
                      <div className="col-span-4">{t('ex.colKg')}</div>
                      <div className="col-span-4">{t(ex.unit === 'sec' ? 'ex.colSec' : 'ex.colReps')}</div>
                    </div>
                    <div className="space-y-1.5 mt-1">
                      {ex.sets.map((s, k) => (
                        <div key={k} className="grid grid-cols-12 gap-2 items-center">
                          <div className="col-span-2 font-mono text-sm text-center tabular-nums">{k + 1}</div>
                          <div className="col-span-4">
                            <input
                              type="text" inputMode="decimal"
                              value={s.w}
                              onChange={e => patchSet(i, k, 'w', e.target.value)}
                              placeholder={t('hist.bw')}
                              aria-invalid={!okWeight(parse(s.w))}
                              className={input}
                            />
                          </div>
                          <div className="col-span-4">
                            <input
                              type="text" inputMode="numeric"
                              value={s.r}
                              onChange={e => patchSet(i, k, 'r', e.target.value)}
                              aria-invalid={!okReps(parse(s.r))}
                              className={input}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => patchEx(i, e => ({ ...e, sets: e.sets.filter((_, j) => j !== k) }))}
                            aria-label={t('hist.removeSet')}
                            className="col-span-2 font-mono text-xs text-[var(--ink-dim)] py-1.5"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        type="button"
                        onClick={() => patchEx(i, e => ({ ...e, sets: [...e.sets, e.sets[e.sets.length - 1] ?? { w: '', r: '' }] }))}
                        className="btn btn-ghost text-[10px] py-1.5 flex-1"
                      >
                        {t('hist.addSet')}
                      </button>
                      <label className="flex items-center gap-2 font-mono text-[10px] text-[var(--ink-dim)]">
                        RPE
                        <input
                          type="text" inputMode="decimal"
                          value={ex.rpe}
                          onChange={e => patchEx(i, x => ({ ...x, rpe: e.target.value }))}
                          aria-invalid={!okRpe(parse(ex.rpe))}
                          className="w-14 px-2 py-1.5 text-sm"
                        />
                      </label>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>

          <div className="font-mono text-[10px] text-[var(--ink-dim)] tracking-widest mt-4 mb-2">{t('hist.note')}</div>
          <textarea
            value={note}
            onChange={e => setNote(e.target.value)}
            rows={2}
            className="w-full p-2 text-xs"
          />

          {kept.length === 0 && <div className="font-mono text-[10px] text-[var(--danger)] mt-3">{t('hist.noExLeft')}</div>}
          {kept.length > 0 && !valuesOk && <div className="font-mono text-[10px] text-[var(--danger)] mt-3">{t('hist.invalid')}</div>}

          <div className="mt-5 flex gap-2">
            <button onClick={onCancel} className="btn btn-ghost flex-1">{t('common.cancel')}</button>
            <button onClick={save} disabled={!valid} className="btn btn-primary flex-1">{t('hist.save')}</button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
