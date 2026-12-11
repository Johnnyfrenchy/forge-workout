import { useState, useEffect } from 'react'
import { ALL_EXERCISES as EXERCISES } from '../data/library'
import { isAvailable } from '../data/gear'
import { useApp } from '../hooks/useApp'
import type { ExerciseEntry, Exercise } from '../data/constants'

const EQUIP_LABEL: Record<string, string> = {
  barbell:    'BARRE',
  dumbbell:   'DB',
  machine:    'MACHINE',
  cable:      'CABLE',
  bodyweight: 'CORPS',
  kettlebell: 'KB',
  band:       'ÉLAST.',
}

interface Props {
  currentExercise: ExerciseEntry | null
  onSelect: (ex: Exercise) => void
  onCancel: () => void
}

export function SwapExerciseModal({ currentExercise, onSelect, onCancel }: Props) {
  const { settings } = useApp()
  const home = settings?.location === 'home'
  const machineOnly = !home && (settings?.machineOnly ?? false)
  const ctx = { location: settings?.location, homeGear: settings?.homeGear }

  const [filterGroup, setFilterGroup] = useState(currentExercise?.group || 'all')
  const [search, setSearch] = useState('')

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])

  const allGroups = ['all', ...new Set(EXERCISES.map(e => e.group))]

  const filtered = EXERCISES
    .filter(e => {
      if (e.id === currentExercise?.id) return false
      if (!isAvailable(e, ctx)) return false
      if (filterGroup !== 'all' && e.group !== filterGroup) return false
      if (search && !e.name.toLowerCase().includes(search.toLowerCase())) return false
      return true
    })
    .sort((a, b) => {
      // When machineOnly: non-barbell first, same group/tier at the very top
      if (!machineOnly) return 0
      const aIsBarbell = a.equipment === 'barbell'
      const bIsBarbell = b.equipment === 'barbell'
      if (aIsBarbell !== bIsBarbell) return aIsBarbell ? 1 : -1
      return 0
    })

  const isSuggested = (ex: Exercise) =>
    machineOnly &&
    ex.equipment !== 'barbell' &&
    ex.group === currentExercise?.group &&
    ex.tier === currentExercise?.tier

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      style={{
        background: 'rgba(0,0,0,0.85)',
        paddingBottom: 'calc(env(safe-area-inset-bottom) + 80px)',
        paddingTop: 'calc(env(safe-area-inset-top) + 16px)',
      }}
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md card-accent anim-fade-up flex flex-col"
        style={{ maxHeight: '100%' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="p-4 border-b border-[var(--line)]">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="font-mono text-[10px] text-[var(--info)] tracking-widest">REMPLACER</div>
              {home && (
                <div className="font-mono text-[9px] px-1.5 py-0.5 border border-[var(--accent)] text-[var(--accent)]">
                  MAISON
                </div>
              )}
              {machineOnly && (
                <div className="font-mono text-[9px] px-1.5 py-0.5 border border-[var(--accent)] text-[var(--accent)]">
                  MACHINE & DB
                </div>
              )}
            </div>
            <button onClick={onCancel} className="font-mono text-xs text-[var(--ink-dim)]">✕</button>
          </div>
          <div className="font-display text-lg leading-tight">{currentExercise?.name}</div>
          <div className="font-mono text-[10px] text-[var(--ink-dim)] mt-1">→ par :</div>

          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Chercher un exo..."
            className="w-full mt-3 px-3 py-2 text-sm"
          />

          <div className="flex gap-1 mt-2 overflow-x-auto pb-1" style={{ WebkitOverflowScrolling: 'touch' } as any}>
            {allGroups.map(g => (
              <button
                key={g}
                onClick={() => setFilterGroup(g)}
                className={`font-mono text-[10px] px-2 py-1 whitespace-nowrap border ${filterGroup === g ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-[var(--line)] text-[var(--ink-dim)]'}`}
              >
                {g === 'all' ? 'TOUS' : g.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {filtered.length === 0 && (
            <div className="text-center py-8 font-mono text-xs text-[var(--ink-dim)]">Aucun exo trouvé</div>
          )}
          <div className="space-y-1">
            {filtered.map(ex => {
              const suggested = isSuggested(ex)
              const isBarbell = ex.equipment === 'barbell'
              return (
                <button
                  key={ex.id}
                  onClick={() => onSelect(ex)}
                  className={`w-full p-3 card text-left transition-colors ${
                    suggested
                      ? 'border-[var(--accent)] bg-[#0f1a00]'
                      : 'hover:border-[var(--ink-dim)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className={`font-display text-sm truncate ${isBarbell && machineOnly ? 'text-[var(--ink-dim)]' : ''}`}>
                        {ex.name}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className={`font-mono text-[9px] px-1 py-px border ${
                          ex.equipment === 'barbell'
                            ? 'border-[var(--ink-low)] text-[var(--ink-low)]'
                            : 'border-[var(--accent)] text-[var(--accent)]'
                        }`}>
                          {EQUIP_LABEL[ex.equipment]}
                        </span>
                        <span className="font-mono text-[10px] text-[var(--ink-dim)]">
                          {ex.group.toUpperCase()} · {ex.tier.toUpperCase()}
                        </span>
                      </div>
                    </div>
                    {suggested ? (
                      <div className="font-mono text-[9px] text-[var(--accent)] whitespace-nowrap">★ REC.</div>
                    ) : (
                      <div className="font-mono text-[10px] text-[var(--ink-dim)]">→</div>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
