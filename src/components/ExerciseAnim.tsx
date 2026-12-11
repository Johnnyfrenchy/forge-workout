import { useEffect, useMemo, useState } from 'react'
import { patternFor, type Prop } from '../anim/patterns'
import { cycleMs, poseAt, SEG } from '../anim/skeleton'
import { attachPoint, fitBox, frame, type Box, type Frame } from '../anim/render'

interface Props {
  exerciseId: string
  size?: number
  /** Fige l'animation à cet instant du cycle (ms) */
  atMs?: number
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

/** Pictogramme animé du mouvement (silhouette lime, boucle). null si l'exo n'a pas d'animation. */
export function ExerciseAnim({ exerciseId, size = 88, atMs }: Props) {
  const pattern = useMemo(() => patternFor(exerciseId), [exerciseId])
  const [ms, setMs] = useState(0)
  const reduced = useMemo(prefersReducedMotion, [])
  const box = useMemo(() => {
    if (!pattern) return null
    const samples = [0, 0.25, 0.5, 0.75, 1].map(k => poseAt(pattern.from, pattern.to, pattern.down, pattern.up, k * pattern.down.ms))
    return fitBox(samples, pattern.props)
  }, [pattern])

  useEffect(() => {
    if (!pattern || reduced || atMs !== undefined) return
    let raf = 0
    let start = 0
    const tick = (now: number) => {
      if (!start) start = now
      setMs(now - start)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [pattern, reduced, atMs])

  if (!pattern || !box) return null

  // Mouvement réduit : pose figée à mi-amplitude.
  const t = atMs ?? (reduced ? pattern.down.ms / 2 : ms)
  const f = frame(poseAt(pattern.from, pattern.to, pattern.down, pattern.up, t))
  const ghost = frame(pattern.to)
  const loop = cycleMs(pattern.down, pattern.up)

  return (
    <svg
      viewBox={`${box.x.toFixed(1)} ${box.y.toFixed(1)} ${box.w.toFixed(1)} ${box.h.toFixed(1)}`}
      width={size}
      height={(size * 100) / 120}
      role="img"
      aria-label="Animation du mouvement"
      className="block flex-shrink-0"
      data-loop={loop}
    >
      {pattern.props.filter(p => p.k === 'ground' || p.k === 'bench' || p.k === 'bar').map((p, i) => <StaticProp key={i} p={p} box={box} />)}

      {/* Fantôme de fin d'amplitude */}
      <path d={ghost.near} fill="none" stroke="var(--accent)" strokeOpacity={0.12} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />

      <path d={f.far} fill="none" stroke="var(--accent-dim)" strokeOpacity={0.55} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
      <path d={f.near} fill="none" stroke="var(--accent)" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={f.head.x} cy={f.head.y} r={SEG.headR} fill="var(--accent)" />

      {pattern.props.map((p, i) => <Equipment key={i} p={p} f={f} />)}
    </svg>
  )
}

function StaticProp({ p, box }: { p: Prop; box: Box }) {
  if (p.k === 'ground') {
    const n = Math.ceil(box.w / 6)
    const ticks = Array.from({ length: n }, (_, i) => box.x + 4 + i * 6)
    return (
      <g stroke="var(--line-bright)" strokeWidth={1}>
        <line x1={box.x} y1={p.y} x2={box.x + box.w} y2={p.y} />
        {ticks.map(x => <line key={x} x1={x} y1={p.y} x2={x - 3} y2={p.y + 4} />)}
      </g>
    )
  }
  if (p.k === 'bench') {
    return (
      <g stroke="var(--ink-low)" strokeWidth={2} strokeLinecap="square">
        <line x1={p.x} y1={p.y} x2={p.x + p.w} y2={p.y} strokeWidth={3} />
        <line x1={p.x + 6} y1={p.y} x2={p.x + 6} y2={92} />
        <line x1={p.x + p.w - 6} y1={p.y} x2={p.x + p.w - 6} y2={92} />
      </g>
    )
  }
  if (p.k === 'bar') {
    return (
      <g stroke="var(--ink-low)" strokeWidth={2.5} strokeLinecap="square">
        <line x1={p.x - 22} y1={p.y} x2={p.x + 22} y2={p.y} />
        <line x1={p.x - 22} y1={p.y} x2={p.x - 22} y2={p.y - 8} strokeWidth={1.5} />
        <line x1={p.x + 22} y1={p.y} x2={p.x + 22} y2={p.y - 8} strokeWidth={1.5} />
      </g>
    )
  }
  return null
}

function Equipment({ p, f }: { p: Prop; f: Frame }) {
  if (p.k === 'plate') {
    const c = attachPoint(f, p.at)
    return (
      <g>
        <circle cx={c.x} cy={c.y} r={p.r} fill="var(--bg-2)" stroke="var(--ink)" strokeWidth={2} />
        <circle cx={c.x} cy={c.y} r={1.6} fill="var(--ink)" />
      </g>
    )
  }
  if (p.k === 'db') {
    const c = attachPoint(f, p.at)
    return <circle cx={c.x} cy={c.y} r={3.5} fill="var(--bg-2)" stroke="var(--ink)" strokeWidth={2} />
  }
  if (p.k === 'cable') {
    const c = attachPoint(f, p.at)
    return <line x1={p.from.x} y1={p.from.y} x2={c.x} y2={c.y} stroke="var(--ink-dim)" strokeWidth={1} strokeDasharray="2 2" />
  }
  return null
}
