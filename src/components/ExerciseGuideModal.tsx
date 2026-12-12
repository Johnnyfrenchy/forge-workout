import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { ExerciseAnim } from './ExerciseAnim'
import { useT, exerciseGuide, exerciseCue } from '../i18n'

interface Props {
  exerciseId: string
  name: string
  cue?: string
  onClose: () => void
}

/** Fiche exercice : animation en grand + muscles, exécution, points clés, erreurs. */
export function ExerciseGuideModal({ exerciseId, name, cue, onClose }: Props) {
  const t = useT()
  const guide = exerciseGuide(exerciseId)

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  const sections = guide
    ? ([['guide.setup', guide.setup], ['guide.how', guide.how], ['guide.tips', guide.tips], ['guide.avoid', guide.avoid]] as const)
    : []

  // Portail vers <body> : un parent animé (transform) ferait sinon
  // de « fixed » un positionnement relatif à la carte (modale trop basse sur iOS).
  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 anim-backdrop"
      style={{
        background: 'rgba(0,0,0,0.85)',
        paddingBottom: 'calc(env(safe-area-inset-bottom) + 16px)',
        paddingTop: 'calc(env(safe-area-inset-top) + 16px)',
      }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={name}
        className="w-full max-w-md card-accent anim-scan flex flex-col"
        style={{ maxHeight: '100%', minHeight: 0 }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start gap-3 p-4 pb-3 border-b border-[var(--line)]">
          <div className="flex-1 min-w-0">
            <div className="font-display text-xl leading-tight">{name}</div>
            {guide && <div className="font-mono text-[10px] text-[var(--accent)] mt-1 tracking-wide">{guide.muscles.toUpperCase()}</div>}
          </div>
          <button onClick={onClose} aria-label={t('guide.close')} className="font-mono text-sm text-[var(--ink-dim)] px-2 py-1 -mr-2 -mt-1">✕</button>
        </div>

        <div className="overflow-y-auto min-h-0">
          <div className="flex justify-center border-b border-[var(--line)] bg-[var(--bg)] py-2">
            <ExerciseAnim exerciseId={exerciseId} size={264} />
          </div>

          <div className="p-4 space-y-4">
            {cue && <div className="font-mono text-[11px] text-[var(--accent)]">→ {exerciseCue(exerciseId, cue)}</div>}
            {sections.map(([key, text]) => (
              <div key={key}>
                <div className={`font-mono text-[9px] tracking-widest mb-1 ${key === 'guide.avoid' ? 'text-[var(--danger)]' : 'text-[var(--ink-low)]'}`}>
                  {t(key)}
                </div>
                <div className="text-xs text-[var(--ink)] leading-relaxed">{text}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 pt-0">
          <button onClick={onClose} className="btn btn-ghost w-full">{t('guide.close')}</button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
