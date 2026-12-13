import { useMemo, useState } from 'react'
import { useApp } from '../hooks/useApp'
import { ConfirmModal } from '../components/ConfirmModal'
import { EditSessionModal } from '../components/EditSessionModal'
import { sessionPRs, sessionVolume, setWeights, e1rm, logUnit } from '../algo/history'
import type { Session } from '../data/constants'
import type { Activity } from '../data/sports'
import { useT, useLang, dateLocale, localizeSessionType } from '../i18n'

export function HistoryScreen() {
  const { sessions, activities, deleteSession, updateSession, deleteActivity } = useApp()
  const t = useT()
  const prs = useMemo(() => sessionPRs(sessions), [sessions])
  const completed = sessions.filter(s => s.completed).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  // Muscu et autres sports mélangés, du plus récent au plus ancien
  const items: ({ kind: 'session'; s: Session } | { kind: 'activity'; a: Activity })[] = [
    ...completed.map(s => ({ kind: 'session' as const, s })),
    ...activities.map(a => ({ kind: 'activity' as const, a })),
  ].sort((x, y) => new Date(x.kind === 'session' ? x.s.date : x.a.date).getTime() < new Date(y.kind === 'session' ? y.s.date : y.a.date).getTime() ? 1 : -1)

  if (items.length === 0) {
    return (
      <div className="p-6 text-center">
        <div className="font-display text-xl">{t('hist.empty')}</div>
        <div className="font-mono text-xs text-[var(--ink-dim)] mt-2">{t('hist.emptyBody')}</div>
      </div>
    )
  }

  return (
    <div className="p-4 max-w-screen-md mx-auto pb-safe">
      <div className="font-mono text-[10px] text-[var(--ink-dim)] tracking-widest mb-3">{t('hist.header', { n: completed.length })}</div>
      <div className="space-y-2">
        {items.map(it => it.kind === 'session'
          ? <HistoryCard key={it.s.id} session={it.s} prs={prs.get(it.s.id)} onDelete={deleteSession} onSave={updateSession} />
          : <ActivityCard key={it.a.id} activity={it.a} onDelete={deleteActivity} />)}
      </div>
    </div>
  )
}

function HistoryCard({ session, prs, onDelete, onSave }: {
  session: Session
  prs?: Set<string>
  onDelete: (id: string) => void
  onSave: (s: Session) => void
}) {
  const t = useT()
  const lang = useLang()
  const [expanded, setExpanded] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [editing, setEditing] = useState(false)

  const totalVolume = sessionVolume(session)
  const date = new Date(session.date)

  return (
    <div className="card">
      <button onClick={() => setExpanded(!expanded)} className="w-full p-3 text-left">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-display text-base">
              {localizeSessionType(session.type)}
              {prs && prs.size > 0 && <span className="ml-2 font-mono text-[9px] tracking-widest text-[var(--accent)] align-middle">★ {t('hist.pr')}</span>}
            </div>
            <div className="font-mono text-[10px] text-[var(--ink-dim)] mt-0.5">
              {date.toLocaleDateString(dateLocale(lang), { weekday: 'short', day: '2-digit', month: 'short' })} · {session.muscleGroups?.join(' / ')}
              {session.editedAt && <> · {t('hist.edited')}</>}
            </div>
          </div>
          <div className="text-right">
            <div className="font-display text-sm">{totalVolume >= 1000 ? `${(totalVolume/1000).toFixed(1)}K` : Math.round(totalVolume)}<span className="font-mono text-[9px] text-[var(--ink-dim)]">KG·R</span></div>
            <div className="font-mono text-[9px] text-[var(--ink-dim)]">{expanded ? '▲' : '▼'}</div>
          </div>
        </div>
      </button>

      {expanded && (
        <div className="border-t border-[var(--line)] p-3 anim-fade-up">
          <div className="space-y-2">
            {(session.loggedExercises || []).map((ex, i) => {
              const ws = setWeights(ex)
              const unit = logUnit(session, ex.id)
              const best = unit === 'reps' ? Math.max(0, ...(ex.reps || []).map((r, k) => e1rm(ws[k], r) ?? 0)) : 0
              return (
                <div key={i} className="flex items-start justify-between text-xs gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="font-display truncate">
                      {ex.name}
                      {prs?.has(ex.id) && <span className="ml-1.5 font-mono text-[9px] text-[var(--accent)]">★ {t('hist.pr')}</span>}
                    </div>
                    <div className="font-mono text-[10px] text-[var(--ink-dim)]">{formatSets(ex.reps || [], ws, unit, t('hist.bw'))}</div>
                  </div>
                  <div className="font-mono text-[10px] text-[var(--ink-dim)] text-right">
                    <div>RPE {ex.rpe?.toFixed(1) || '-'}</div>
                    {best > 0 && <div>{t('hist.e1rm', { kg: fmtKg(best) })}</div>}
                  </div>
                </div>
              )
            })}
          </div>
          {session.sessionNote && (
            <div className="mt-3 p-2 bg-[var(--bg-3)] border-l-2 border-[var(--accent)]">
              <div className="font-mono text-[9px] text-[var(--ink-dim)] tracking-widest">{t('hist.note')}</div>
              <div className="text-xs mt-1">{session.sessionNote}</div>
            </div>
          )}
          <div className="flex gap-2 mt-3">
            <button onClick={() => setEditing(true)} className="btn btn-ghost text-[10px]">{t('hist.edit')}</button>
            <button onClick={() => setConfirmDelete(true)} className="btn btn-ghost btn-danger text-[10px]">{t('hist.delete')}</button>
          </div>
        </div>
      )}

      {editing && (
        <EditSessionModal
          session={session}
          onSave={s => { setEditing(false); onSave(s) }}
          onCancel={() => setEditing(false)}
        />
      )}

      {confirmDelete && (
        <ConfirmModal
          title={t('hist.deleteTitle')}
          body={t('hist.deleteBody')}
          confirmLabel={t('hist.delete')}
          onConfirm={() => { setConfirmDelete(false); onDelete(session.id) }}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </div>
  )
}

const fmtKg = (n: number) => String(Math.round(n * 10) / 10)

/** « 80kg × [8, 8, 7] », ou série par série si les charges varient (« 80×8 · 85×6 »). */
function formatSets(reps: number[], ws: (number | null)[], unit: 'reps' | 'sec', bw: string): string {
  const suffix = unit === 'sec' ? 's' : ''
  const uniq = [...new Set(ws.map(w => w ?? 0))]
  if (uniq.length <= 1) {
    const w = ws[0]
    return `${w != null ? `${fmtKg(w)}kg` : bw} × [${reps.map(r => `${r}${suffix}`).join(', ')}]`
  }
  return reps.map((r, i) => `${ws[i] != null ? fmtKg(ws[i] as number) : bw}×${r}${suffix}`).join(' · ')
}

const INTENSITY_KEY = { easy: 'activity.easy', moderate: 'activity.moderate', hard: 'activity.hard' } as const

function ActivityCard({ activity, onDelete }: { activity: Activity; onDelete: (id: string) => void }) {
  const t = useT()
  const lang = useLang()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const date = new Date(activity.date)

  return (
    <div className="card p-3 flex items-center justify-between">
      <div>
        <div className="font-display text-base">{t(`sport.${activity.sport}` as const)}</div>
        <div className="font-mono text-[10px] text-[var(--ink-dim)] mt-0.5">
          {date.toLocaleDateString(dateLocale(lang), { weekday: 'short', day: '2-digit', month: 'short' })} · {t('activity.histMeta', { minutes: activity.minutes, intensity: t(INTENSITY_KEY[activity.intensity]) })}
        </div>
      </div>
      <button onClick={() => setConfirmDelete(true)} aria-label={t('hist.delete')} className="font-mono text-[10px] text-[var(--ink-dim)] px-2">✕</button>
      {confirmDelete && (
        <ConfirmModal
          title={t('activity.deleteTitle')}
          body={t('activity.deleteBody')}
          confirmLabel={t('hist.delete')}
          onConfirm={() => { setConfirmDelete(false); onDelete(activity.id) }}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </div>
  )
}
