import { ExerciseAnim } from '../components/ExerciseAnim'
import { ANIMATED_IDS, patternFor } from '../anim/patterns'
import { ALL_EXERCISES } from '../data/library'

// Page de validation du style des animations : ouvrir l'app avec ?anim
export function AnimShowcase() {
  const smallSize = Number(new URLSearchParams(window.location.search).get("s")) || 64
  return (
    <div className="min-h-screen bg-grid p-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="font-mono text-[10px] tracking-widest text-[var(--ink-dim)] mb-1">FORGE · PREVIEW</div>
      <div className="font-display text-2xl mb-4">ANIMATIONS EXOS</div>
      <div className="space-y-3">
        {ANIMATED_IDS.map(id => {
          const ex = ALL_EXERCISES.find(e => e.id === id)
          const p = patternFor(id)
          return (
            <div key={id} data-ex={id} className="card p-3">
              <div className="flex items-center gap-3">
                <div className="border border-[var(--line)] bg-[var(--bg)]"><ExerciseAnim exerciseId={id} size={132} /></div>
                <div className="min-w-0">
                  <div className="font-display text-sm">{ex?.name ?? id}</div>
                  <div className="font-mono text-[10px] text-[var(--ink-dim)] mt-0.5">{ex?.group} · {ex?.equipment}</div>
                </div>
              </div>
              {p && (
                <div className="flex gap-2 mt-2 opacity-70">
                  <ExerciseAnim exerciseId={id} size={smallSize} atMs={0} />
                  <ExerciseAnim exerciseId={id} size={smallSize} atMs={p.down.ms} />
                  <ExerciseAnim exerciseId={id} size={smallSize} atMs={p.down.ms * 0.5} arrow />
                  <ExerciseAnim exerciseId={id} size={smallSize} atMs={p.down.ms + (p.down.hold ?? 0) + p.up.ms * 0.5} arrow />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
