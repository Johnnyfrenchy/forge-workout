import { useEffect, useState } from 'react'
import { useApp } from '../hooks/useApp'
import { computeFrequency } from '../algo/frequency'

// Diagnostic temporaire : build affichée + état « Réduire les animations ».
const MOTION_REDUCED = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function StatusBar() {
  const { sessions, isFirebase, tab } = useApp()
  const [animCount, setAnimCount] = useState<number | null>(null)
  useEffect(() => {
    const t = window.setTimeout(() => {
      setAnimCount(typeof document.getAnimations === 'function' ? document.getAnimations().length : -1)
    }, 120)
    return () => window.clearTimeout(t)
  }, [tab])
  const freq = computeFrequency(sessions, 14)
  return (
    <div className="font-mono text-[10px] text-[var(--ink-dim)] flex items-center gap-3 flex-wrap justify-end">
      <span className="flex items-center gap-1">
        <span className={`w-1.5 h-1.5 ${isFirebase ? 'bg-[var(--accent)]' : 'bg-[var(--warn)]'}`}></span>
        {isFirebase ? 'SYNC' : 'LOCAL'}
      </span>
      <span>FREQ {freq.toFixed(1)}/WK</span>
      <span>SESS {sessions.filter(s => s.completed).length}</span>
      <span className={MOTION_REDUCED ? 'text-[var(--warn)]' : 'text-[var(--ink-low)]'}>
        B·{__BUILD_ID__} A{animCount ?? '?'}{MOTION_REDUCED ? ' · MOTION OFF' : ''}
      </span>
    </div>
  )
}
