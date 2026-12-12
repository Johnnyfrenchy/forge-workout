import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useT } from '../i18n'

interface Props {
  title: string
  body?: string
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void
  onCancel: () => void
  danger?: boolean
}

export function ConfirmModal({
  title, body,
  confirmLabel,
  cancelLabel,
  onConfirm, onCancel,
  danger = true,
}: Props) {
  const t = useT()
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])

  // Portail vers <body> : un parent animé (transform) ferait sinon
  // de « fixed » un positionnement relatif à la carte (modale trop basse sur iOS).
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
      <div
        className="w-full max-w-md card-accent anim-scan"
        style={{ maxHeight: '80vh', overflowY: 'auto' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="p-5">
          <div className={`font-mono text-[10px] tracking-widest mb-2 ${danger ? 'text-[var(--danger)]' : 'text-[var(--accent)]'}`}>
            {t('common.confirmation')}
          </div>
          <div className="font-display text-xl leading-tight">{title}</div>
          {body && <div className="text-xs text-[var(--ink-dim)] mt-3 leading-relaxed">{body}</div>}
          <div className="mt-5 flex gap-2">
            <button onClick={onCancel} className="btn btn-ghost flex-1">{cancelLabel ?? t('common.cancel')}</button>
            <button
              onClick={onConfirm}
              className={`btn flex-1 ${danger ? 'btn-danger' : 'btn-primary'}`}
              style={danger ? { background: 'var(--danger)', color: '#000', borderColor: 'var(--danger)' } : {}}
            >
              {confirmLabel ?? t('common.confirm')}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
