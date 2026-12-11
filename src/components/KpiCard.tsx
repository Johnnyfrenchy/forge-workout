import { useEffect, useState } from 'react'

const NUM_RE = /^(-?\d+(?:\.(\d+))?)(.*)$/

/** Compte de 0 à la valeur au montage (nombres uniquement, suffixe conservé). */
function useCountUp(value: string | number, duration = 600): string {
  const str = String(value)
  const [display, setDisplay] = useState(str)

  useEffect(() => {
    const m = NUM_RE.exec(str)
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (!m || reduced) { setDisplay(str); return }
    const target = parseFloat(m[1])
    const decimals = m[2]?.length ?? 0
    const suffix = m[3]
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplay((target * eased).toFixed(decimals) + suffix)
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [str, duration])

  return display
}

export function KpiCard({ label, value, unit }: { label: string; value: string | number; unit?: string }) {
  const display = useCountUp(value)
  return (
    <div className="card p-3">
      <div className="font-mono text-[9px] text-[var(--ink-dim)] tracking-widest">{label}</div>
      <div className="font-display text-xl mt-1 leading-none tabular-nums">
        {display}
        {unit && <span className="font-mono text-[9px] text-[var(--ink-dim)] ml-1">{unit}</span>}
      </div>
    </div>
  )
}
