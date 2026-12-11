import type { ExerciseEntry } from '../data/constants'
import { useT } from '../i18n'

export function ExercisePreviewCard({ ex, idx }: { ex: ExerciseEntry; idx: number }) {
  const t = useT()
  return (
    <div className="card p-3 flex items-center gap-3 hover:border-[var(--ink-dim)] transition-colors anim-row" style={{ animationDelay: `${idx * 70}ms` }}>
      <div className="font-display text-2xl text-[var(--ink-low)] w-8">{String(idx + 1).padStart(2, '0')}</div>
      <div className="flex-1 min-w-0">
        <div className="font-display text-sm truncate">{ex.name}</div>
        <div className="font-mono text-[10px] text-[var(--ink-dim)] mt-0.5">
          {t('ex.preview', { sets: ex.sets, reps: ex.repsTarget, rpe: ex.rpeTarget, rest: `${Math.floor(ex.restSeconds / 60)}′${ex.restSeconds % 60 ? String(ex.restSeconds % 60).padStart(2, '0') : ''}` })}
        </div>
        {ex.cue && <div className="font-mono text-[10px] text-[var(--accent)] mt-0.5">↳ {ex.cue}</div>}
      </div>
      <div className="text-right">
        {ex.suggestedWeight ? (
          <div className="font-display text-base">{ex.suggestedWeight}<span className="text-[10px] font-mono text-[var(--ink-dim)]">KG</span></div>
        ) : (
          <div className="font-mono text-[10px] text-[var(--ink-low)]">{t('ex.new')}</div>
        )}
        <div className="font-mono text-[9px] text-[var(--ink-dim)] tracking-widest">{ex.tier.slice(0, 3).toUpperCase()}</div>
      </div>
    </div>
  )
}
