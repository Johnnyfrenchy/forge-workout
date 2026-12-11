import { useState } from 'react'
import type { ReactNode } from 'react'
import type { CheckInAnswers, Energy } from '../algo/checkIn'
import { TIME_OPTIONS } from '../algo/checkIn'
import type { Location } from '../data/gear'

interface Props {
  initial: CheckInAnswers
  /** Jours depuis la dernière séance, affiché si pause > 3 j */
  pauseDays?: number | null
  onSubmit: (answers: CheckInAnswers) => void
  onSkip: () => void
}

const LOCATIONS: { key: Location; label: string }[] = [
  { key: 'gym', label: 'SALLE' },
  { key: 'home', label: 'MAISON' },
]

const ENERGIES: { key: Energy; label: string; sub: string }[] = [
  { key: 'low', label: 'BASSE', sub: 'RPE -1, volume -25%' },
  { key: 'ok', label: 'OK', sub: 'Séance prévue' },
  { key: 'high', label: 'À FOND', sub: 'Séance prévue' },
]

function Choice({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`p-3 border font-mono text-[11px] tracking-widest transition-colors ${
        active
          ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--bg-3)]'
          : 'border-[var(--line)] text-[var(--ink-dim)]'
      }`}
    >
      {children}
    </button>
  )
}

function Label({ n, children }: { n: number; children: ReactNode }) {
  return (
    <div className="font-mono text-[10px] text-[var(--ink-dim)] tracking-widest mb-2">
      <span className="text-[var(--accent)]">0{n}</span> / {children}
    </div>
  )
}

export function CheckInCard({ initial, pauseDays, onSubmit, onSkip }: Props) {
  const [location, setLocation] = useState<Location>(initial.location)
  const [energy, setEnergy] = useState<Energy>(initial.energy)
  const [minutes, setMinutes] = useState<number | null>(initial.minutes)
  const energySub = ENERGIES.find(e => e.key === energy)?.sub

  return (
    <div className="card-accent relative anim-fade-up">
      <div className="absolute top-0 right-0 w-16 h-1.5 bg-[var(--accent)]"></div>
      <div className="absolute top-0 right-16 w-8 h-1.5 stripes"></div>
      <div className="p-5">
        <div className="font-mono text-[10px] text-[var(--accent)] tracking-widest">CHECK-IN</div>
        <h2 className="font-display text-3xl mt-1 leading-none">Avant de commencer</h2>
        {pauseDays != null && (
          <div className="font-mono text-[11px] text-[var(--warn)] mt-2">
            → {pauseDays} jours depuis la dernière séance
          </div>
        )}

        <div className="mt-5">
          <Label n={1}>LIEU</Label>
          <div className="grid grid-cols-2 gap-2">
            {LOCATIONS.map(o => (
              <Choice key={o.key} active={location === o.key} onClick={() => setLocation(o.key)}>
                {location === o.key ? '■ ' : '□ '}{o.label}
              </Choice>
            ))}
          </div>
        </div>

        <div className="mt-4">
          <Label n={2}>ÉNERGIE</Label>
          <div className="grid grid-cols-3 gap-2">
            {ENERGIES.map(o => (
              <Choice key={o.key} active={energy === o.key} onClick={() => setEnergy(o.key)}>
                {o.label}
              </Choice>
            ))}
          </div>
          <div className="font-mono text-[10px] text-[var(--ink-low)] mt-1">{energySub}</div>
        </div>

        <div className="mt-4">
          <Label n={3}>TEMPS DISPO</Label>
          <div className="grid grid-cols-4 gap-2">
            {TIME_OPTIONS.map(m => (
              <Choice key={m ?? 'free'} active={minutes === m} onClick={() => setMinutes(m)}>
                {m === null ? '∞' : `${m}'`}
              </Choice>
            ))}
          </div>
        </div>

        <button onClick={() => onSubmit({ location, energy, minutes })} className="btn btn-primary w-full mt-6 py-4">
          → GÉNÉRER LA SÉANCE
        </button>
        <button onClick={onSkip} className="btn btn-ghost w-full mt-2 text-[10px]">
          PASSER
        </button>
      </div>
    </div>
  )
}
