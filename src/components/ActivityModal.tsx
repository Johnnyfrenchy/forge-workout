import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { SPORT_IDS } from '../data/sports'
import type { Activity, Intensity, SportId } from '../data/sports'
import { useT } from '../i18n'
import type { MessageKey } from '../i18n'

interface Props {
  onSave: (activity: Activity) => void
  onCancel: () => void
}

const DURATIONS = [30, 45, 60, 90, 120] as const

const INTENSITIES: { key: Intensity; label: MessageKey; sub: MessageKey }[] = [
  { key: 'easy', label: 'activity.easy', sub: 'activity.easySub' },
  { key: 'moderate', label: 'activity.moderate', sub: 'activity.moderateSub' },
  { key: 'hard', label: 'activity.hard', sub: 'activity.hardSub' },
]

/** Date → valeur d'un <input type="datetime-local"> (heure locale). */
export function toLocalInput(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

function Choice({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`p-2 border font-mono text-[10px] tracking-widest transition-colors ${
        active ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--bg-3)]' : 'border-[var(--line)] text-[var(--ink-dim)]'
      }`}
    >
      {children}
    </button>
  )
}

/** Saisie d'une séance hors muscu : sport, durée, intensité, date de fin. */
export function ActivityModal({ onSave, onCancel }: Props) {
  const t = useT()
  const [sport, setSport] = useState<SportId>('run')
  const [minutes, setMinutes] = useState(60)
  const [intensity, setIntensity] = useState<Intensity>('moderate')
  const [when, setWhen] = useState(() => toLocalInput(new Date()))

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])

  const whenDate = new Date(when)
  const valid = minutes >= 5 && minutes <= 600 && !isNaN(whenDate.getTime()) && whenDate.getTime() <= Date.now() + 60_000

  const save = () => {
    if (!valid) return
    onSave({ id: `act_${Date.now()}`, date: whenDate.toISOString(), sport, minutes: Math.round(minutes), intensity })
  }

  const sub = INTENSITIES.find(i => i.key === intensity)?.sub

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 anim-backdrop"
      style={{
        background: 'rgba(0,0,0,0.8)',
        paddingBottom: 'calc(env(safe-area-inset-bottom) + 80px)',
        paddingTop: 'calc(env(safe-area-inset-top) + 16px)',
      }}
      onClick={onCancel}
    >
      <div className="w-full max-w-md card-accent anim-scan" style={{ maxHeight: '80vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
        <div className="p-5">
          <div className="font-mono text-[10px] text-[var(--accent)] tracking-widest">{t('activity.title')}</div>
          <div className="text-xs text-[var(--ink-dim)] mt-2">{t('activity.hint')}</div>

          <div className="font-mono text-[10px] text-[var(--ink-dim)] tracking-widest mt-4 mb-2">{t('activity.sport')}</div>
          <div className="grid grid-cols-3 gap-2">
            {SPORT_IDS.map(id => (
              <Choice key={id} active={sport === id} onClick={() => setSport(id)}>{t(`sport.${id}` as const)}</Choice>
            ))}
          </div>

          <div className="font-mono text-[10px] text-[var(--ink-dim)] tracking-widest mt-4 mb-2">{t('activity.duration')}</div>
          <div className="grid grid-cols-5 gap-2">
            {DURATIONS.map(m => (
              <Choice key={m} active={minutes === m} onClick={() => setMinutes(m)}>{m}</Choice>
            ))}
          </div>
          <label className="flex items-center gap-2 mt-2 font-mono text-[10px] text-[var(--ink-dim)]">
            <input
              type="number" inputMode="numeric" min={5} max={600} step={5}
              value={minutes}
              onChange={e => setMinutes(Number(e.target.value))}
              className="w-20 p-2 bg-[var(--bg-3)] border border-[var(--line)] text-[var(--ink)]"
            />
            {t('today.min')}
          </label>

          <div className="font-mono text-[10px] text-[var(--ink-dim)] tracking-widest mt-4 mb-2">{t('activity.intensity')}</div>
          <div className="grid grid-cols-3 gap-2">
            {INTENSITIES.map(o => (
              <Choice key={o.key} active={intensity === o.key} onClick={() => setIntensity(o.key)}>{t(o.label)}</Choice>
            ))}
          </div>
          {sub && <div className="font-mono text-[10px] text-[var(--ink-dim)] mt-2">→ {t(sub)}</div>}

          <div className="font-mono text-[10px] text-[var(--ink-dim)] tracking-widest mt-4 mb-2">{t('activity.when')}</div>
          <input
            type="datetime-local"
            value={when}
            max={toLocalInput(new Date())}
            onChange={e => setWhen(e.target.value)}
            className="w-full p-2 bg-[var(--bg-3)] border border-[var(--line)] text-[var(--ink)] font-mono text-xs"
          />

          <div className="mt-5 flex gap-2">
            <button onClick={onCancel} className="btn btn-ghost flex-1">{t('common.cancel')}</button>
            <button onClick={save} disabled={!valid} className="btn btn-primary flex-1">{t('activity.save')}</button>
          </div>
        </div>
      </div>
    </div>
  )
}
