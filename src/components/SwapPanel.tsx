import { useState } from 'react'
import { SPLITS } from '../data/constants'
import { SESSION_TYPES } from '../data/sessionTypes'
import { useT } from '../i18n'

interface Props {
  currentSplit: string
  currentKey?: string
  onForceSplit: (split: string) => void
  onForceSession: (key: string) => void
  onReset: () => void
}

export function SwapPanel({ currentSplit, currentKey, onForceSplit, onForceSession, onReset }: Props) {
  const t = useT()
  const [open, setOpen] = useState(false)

  const availableSessions = Object.entries(SESSION_TYPES)
    .filter(([k, v]) => v.split === currentSplit && k !== currentKey)

  return (
    <div className="mt-3">
      <button onClick={() => setOpen(!open)} className="btn btn-ghost w-full text-[11px]">
        {t(open ? 'swap.close' : 'swap.open')}
      </button>

      {open && (
        <div className="card p-4 mt-2 anim-fade-up">
          {availableSessions.length > 0 && (
            <>
              <div className="font-mono text-[10px] text-[var(--ink-dim)] tracking-widest mb-2">
                {t('swap.otherSession', { split: currentSplit.toUpperCase() })}
              </div>
              <div className="grid grid-cols-2 gap-2 mb-4">
                {availableSessions.map(([k, v]) => (
                  <button
                    key={k}
                    onClick={() => { onForceSession(k); setOpen(false) }}
                    className="p-3 card text-left hover:border-[var(--ink-dim)]"
                  >
                    <div className="font-display text-sm">{v.name}</div>
                    <div className="font-mono text-[9px] text-[var(--ink-dim)] mt-0.5 tracking-widest">{v.style.toUpperCase()}</div>
                  </button>
                ))}
              </div>
            </>
          )}

          <div className="font-mono text-[10px] text-[var(--ink-dim)] tracking-widest mb-2">{t('swap.forceSplit')}</div>
          <div className="grid grid-cols-3 gap-2 mb-4">
            {[SPLITS.UPPER_LOWER, SPLITS.PPL, SPLITS.FULL_BODY]
              .filter(s => s !== currentSplit)
              .map(s => (
                <button
                  key={s}
                  onClick={() => { onForceSplit(s); setOpen(false) }}
                  className="p-2 card text-center hover:border-[var(--ink-dim)]"
                >
                  <div className="font-mono text-[10px]">{s.toUpperCase()}</div>
                </button>
              ))}
          </div>

          <button onClick={() => { onReset(); setOpen(false) }} className="btn btn-ghost w-full text-[10px] btn-danger">
            {t('swap.reset')}
          </button>
          <div className="font-mono text-[9px] text-[var(--ink-dim)] mt-2 text-center">
            {t('swap.resetHint')}
          </div>
        </div>
      )}
    </div>
  )
}
