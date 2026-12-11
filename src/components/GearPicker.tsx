import { GEAR_LIST } from '../data/gear'
import type { Gear } from '../data/gear'
import { useT } from '../i18n'

interface Props {
  gear: Gear[]
  maxDumbbellKg?: number
  onChange: (patch: { homeGear?: Gear[]; homeMaxDumbbellKg?: number }) => void
}

/** Grille de matériel maison + charge max des haltères (optionnelle). */
export function GearPicker({ gear, maxDumbbellKg, onChange }: Props) {
  const t = useT()
  const hasDumbbells = gear.includes('dumbbell')
  return (
    <div>
      <div className="grid grid-cols-2 gap-1.5">
        {GEAR_LIST.map(g => {
          const owned = gear.includes(g.id)
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => onChange({ homeGear: owned ? gear.filter(x => x !== g.id) : [...gear, g.id] })}
              className={`p-2 border text-left font-mono text-[10px] transition-colors ${owned ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-[var(--line)] text-[var(--ink-dim)]'}`}
            >
              {owned ? '✓ ' : '+ '}{t(`gear.${g.id}` as const).toUpperCase()}
            </button>
          )
        })}
      </div>
      <div className="font-mono text-[10px] text-[var(--ink-low)] mt-2">{t('gear.bodyweightIncluded')}</div>
      {hasDumbbells && (
        <label className="flex items-center justify-between gap-3 mt-3 pt-3 border-t border-[var(--line)]">
          <div className="flex-1">
            <div className="text-sm">{t('gear.maxDb')}</div>
            <div className="font-mono text-[10px] text-[var(--ink-dim)] mt-0.5">{t('gear.maxDbHint')}</div>
          </div>
          <div className="flex items-center gap-1">
            <input
              type="number"
              inputMode="decimal"
              min={1}
              step={0.5}
              value={maxDumbbellKg ?? ''}
              placeholder="—"
              onChange={e => {
                const v = parseFloat(e.target.value)
                onChange({ homeMaxDumbbellKg: Number.isFinite(v) && v > 0 ? v : undefined })
              }}
              className="w-16 px-2 py-1.5 text-sm text-right"
            />
            <span className="font-mono text-[10px] text-[var(--ink-dim)]">KG</span>
          </div>
        </label>
      )}
    </div>
  )
}
