import { useState } from 'react'
import { useApp } from '../hooks/useApp'
import { useT } from '../i18n'
import { ActivityModal } from './ActivityModal'
import { ConfirmModal } from './ConfirmModal'

const RECENT_HOURS = 72
const HOUR = 60 * 60 * 1000

/** Bouton « + autre sport » et activités des 72 dernières heures (suppression possible). */
export function ActivityBar() {
  const { activities, addActivity, deleteActivity } = useApp()
  const t = useT()
  const [open, setOpen] = useState(false)
  const [toDelete, setToDelete] = useState<string | null>(null)
  const now = Date.now()
  const recent = activities
    .filter(a => now - new Date(a.date).getTime() < RECENT_HOURS * HOUR)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  return (
    <div className="mb-4">
      <button
        onClick={() => setOpen(true)}
        className="w-full p-2 border border-dashed border-[var(--line)] font-mono text-[10px] tracking-widest text-[var(--ink-dim)] text-left"
      >
        {t('activity.add')}
      </button>
      {recent.length > 0 && (
        <div className="mt-2 space-y-1">
          <div className="font-mono text-[9px] text-[var(--ink-dim)] tracking-widest">{t('activity.recent')}</div>
          {recent.map(a => (
            <div key={a.id} className="flex items-center justify-between font-mono text-[10px] text-[var(--ink-dim)]">
              <span>
                <span className="text-[var(--accent)]">■ </span>
                {t('activity.summary', { sport: t(`sport.${a.sport}` as const), minutes: a.minutes, hours: Math.round((now - new Date(a.date).getTime()) / HOUR) })}
              </span>
              <button onClick={() => setToDelete(a.id)} aria-label={t('hist.delete')} className="px-2">✕</button>
            </div>
          ))}
        </div>
      )}
      {open && (
        <ActivityModal
          onCancel={() => setOpen(false)}
          onSave={async a => { setOpen(false); await addActivity(a) }}
        />
      )}
      {toDelete && (
        <ConfirmModal
          title={t('activity.deleteTitle')}
          body={t('activity.deleteBody')}
          confirmLabel={t('hist.delete')}
          onConfirm={async () => { const id = toDelete; setToDelete(null); await deleteActivity(id) }}
          onCancel={() => setToDelete(null)}
        />
      )}
    </div>
  )
}
