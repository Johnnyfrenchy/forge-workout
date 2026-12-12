import { useEffect, useMemo, useState } from 'react'
import { patternFor, type Pattern, type Prop } from '../anim/patterns'
import { cycleMs, poseAt, SEG } from '../anim/skeleton'
import { attachPoint, fitBox, focusPath, frame, type Box, type Frame } from '../anim/render'
import { arrowOffset } from '../anim/arrow'
import type { Pt } from '../anim/skeleton'
import { useT } from '../i18n'

interface Props {
  exerciseId: string
  size?: number
  /** Fige l'animation à cet instant du cycle (ms) */
  atMs?: number
  /** Affiche la flèche même figée (page de preview ?anim) */
  arrow?: boolean
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

const LINE = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const

/** Pictogramme animé du mouvement (silhouette lime, boucle). null si l'exo n'a pas d'animation. */
export function ExerciseAnim({ exerciseId, size = 88, atMs, arrow }: Props) {
  const tr = useT()
  const pattern = useMemo(() => patternFor(exerciseId), [exerciseId])
  const [ms, setMs] = useState(0)
  const reduced = useMemo(prefersReducedMotion, [])
  const box = useMemo(() => {
    if (!pattern) return null
    const samples = [0, 0.25, 0.5, 0.75, 1].map(k => poseAt(pattern.from, pattern.to, pattern.down, pattern.up, k * pattern.down.ms))
    return fitBox(samples, pattern.props)
  }, [pattern])
  const offset = useMemo(() => (pattern && box ? arrowOffset(pattern, box, Math.max(box.w / 34, 3)) : null), [pattern, box])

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
  const at = (x: number) => frame(poseAt(pattern.from, pattern.to, pattern.down, pattern.up, x))
  const f = at(t)
  const ghost = frame(pattern.to)
  const focus = pattern.focus ? focusPath(f, pattern.focus) : ''
  const sw = Math.max(box.w / 34, 3) // trait proportionnel au cadre

  return (
    <svg
      viewBox={`${box.x.toFixed(1)} ${box.y.toFixed(1)} ${box.w.toFixed(1)} ${box.h.toFixed(1)}`}
      width={size}
      height={(size * 5) / 6}
      role="img"
      aria-label={tr('anim.aria')}
      className="block flex-shrink-0"
      data-loop={cycleMs(pattern.down, pattern.up)}
    >
      {pattern.props.map((p, i) => <StaticProp key={i} p={p} box={box} />)}

      {/* Fantôme de fin d'amplitude */}
      <path d={ghost.near + ghost.far} {...LINE} stroke="var(--accent)" strokeOpacity={0.1} strokeWidth={sw * 0.8} />

      {/* Muscle ciblé : halo épais sous le segment qui travaille */}
      {focus && <path d={focus} {...LINE} stroke="var(--accent)" strokeOpacity={0.28} strokeWidth={sw * 2.6} />}

      {f.far && <path d={f.far} {...LINE} stroke="var(--accent-dim)" strokeOpacity={0.7} strokeWidth={sw * 0.9} />}
      {pattern.props.map((p, i) => <Equipment key={i} p={p} f={f} sw={sw} layer="back" />)}
      <path d={f.near} {...LINE} stroke="var(--accent)" strokeWidth={sw} />
      <circle cx={f.j.head.x} cy={f.j.head.y} r={SEG.headR} fill="var(--accent)" />
      <Joints f={f} r={sw * 0.32} />
      {pattern.props.map((p, i) => <Equipment key={i} p={p} f={f} sw={sw} layer="front" />)}

      {((!reduced && atMs === undefined) || arrow) && offset && <Arrow pattern={pattern} f={f} next={at(t + 80)} offset={offset} />}
    </svg>
  )
}

/** Articulations marquées : petits points sombres sur le trait. */
function Joints({ f, r }: { f: Frame; r: number }) {
  const j = f.j
  const pts = f.front
    ? [j.sh1, j.sh2, j.elbow, j.elbow2, j.hp1, j.hp2, j.knee, j.knee2]
    : [j.shoulder, j.elbow, j.hip, j.knee]
  return <g fill="var(--bg)">{pts.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={r} />)}</g>
}

/** Flèche de direction, décalée de façon fixe à côté du point suivi (voir anim/arrow.ts). */
function Arrow({ pattern, f, next, offset }: { pattern: Pattern; f: Frame; next: Frame; offset: Pt }) {
  const key = pattern.track ?? 'hand'
  const a = f.j[key]
  const b = next.j[key]
  const dx = b.x - a.x
  const dy = b.y - a.y
  const v = Math.hypot(dx, dy)
  if (v < 0.25) return null
  const ux = dx / v, uy = dy / v
  const cx = a.x + offset.x
  const cy = a.y + offset.y
  const L = 4.5
  const tip = { x: cx + ux * L, y: cy + uy * L }
  const tail = { x: cx - ux * L, y: cy - uy * L }
  const h1 = { x: tip.x - ux * 3 + uy * 2.6, y: tip.y - uy * 3 - ux * 2.6 }
  const h2 = { x: tip.x - ux * 3 - uy * 2.6, y: tip.y - uy * 3 + ux * 2.6 }
  const o = Math.min(1, v / 1.2) * 0.85
  return (
    <path
      d={`M${tail.x} ${tail.y}L${tip.x} ${tip.y}M${h1.x} ${h1.y}L${tip.x} ${tip.y}L${h2.x} ${h2.y}`}
      {...LINE} stroke="var(--ink)" strokeOpacity={o} strokeWidth={1.4}
    />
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
    const legs = p.legs ?? 92
    return (
      <g stroke="var(--ink-low)" strokeLinecap="round">
        {legs > p.y && <line x1={p.x + 5} y1={p.y} x2={p.x + 5} y2={legs} strokeWidth={2} />}
        {legs > p.y && <line x1={p.x + p.w - 5} y1={p.y} x2={p.x + p.w - 5} y2={legs} strokeWidth={2} />}
        {p.back && <line x1={p.x} y1={p.y} x2={p.back.x} y2={p.back.y} strokeWidth={4} stroke="var(--ink-dim)" />}
        <line x1={p.x} y1={p.y} x2={p.x + p.w} y2={p.y} strokeWidth={4} stroke="var(--ink-dim)" />
      </g>
    )
  }
  if (p.k === 'bar') {
    return (
      <g stroke="var(--ink-dim)" strokeLinecap="round">
        <line x1={p.x - 14} y1={p.y} x2={p.x + 14} y2={p.y} strokeWidth={2.5} />
        <line x1={p.x - 14} y1={p.y} x2={p.x - 14} y2={p.y - 6} strokeWidth={1.5} />
        <line x1={p.x + 14} y1={p.y} x2={p.x + 14} y2={p.y - 6} strokeWidth={1.5} />
      </g>
    )
  }
  if (p.k === 'box') {
    return <rect x={p.x} y={p.y} width={p.w} height={p.h} fill="var(--bg-3)" stroke="var(--ink-low)" strokeWidth={1.5} />
  }
  if (p.k === 'cable') {
    return <circle cx={p.from.x} cy={p.from.y} r={2.2} fill="none" stroke="var(--ink-dim)" strokeWidth={1.2} />
  }
  return null
}

function Equipment({ p, f, sw, layer }: { p: Prop; f: Frame; sw: number; layer: 'back' | 'front' }) {
  if (p.k === 'cable' && layer === 'back') {
    const c = attachPoint(f, p.at)
    return (
      <line
        x1={p.from.x} y1={p.from.y} x2={c.x} y2={c.y}
        stroke={p.band ? 'var(--warn)' : 'var(--ink-dim)'} strokeOpacity={p.band ? 0.8 : 1}
        strokeWidth={p.band ? 1.6 : 1} strokeDasharray={p.band ? undefined : '2 1.5'}
      />
    )
  }
  if (p.k === 'link' && layer === 'back') {
    const a = attachPoint(f, p.a)
    const b = attachPoint(f, p.b)
    return <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--warn)" strokeOpacity={0.8} strokeWidth={1.6} />
  }
  if (layer === 'back') return null
  if (p.k === 'plate') {
    const c = attachPoint(f, p.at)
    return (
      <g>
        <circle cx={c.x} cy={c.y} r={p.r} fill="var(--bg-2)" stroke="var(--ink)" strokeWidth={2} />
        <circle cx={c.x} cy={c.y} r={p.r * 0.45} fill="none" stroke="var(--ink-low)" strokeWidth={1} />
        <circle cx={c.x} cy={c.y} r={1.4} fill="var(--ink)" />
      </g>
    )
  }
  if (p.k === 'db') {
    const pts = [attachPoint(f, p.at)]
    if (f.front && p.at === 'hand') pts.push(f.j.hand2)
    return (
      <g>
        {pts.map((c, i) => (
          <g key={i}>
            <rect x={c.x - 3.6} y={c.y - 3.6} width={7.2} height={7.2} rx={1.5} fill="var(--bg-2)" stroke="var(--ink)" strokeWidth={1.8} />
            <circle cx={c.x} cy={c.y} r={1} fill="var(--ink)" />
          </g>
        ))}
      </g>
    )
  }
  if (p.k === 'kb') {
    const c = attachPoint(f, p.at)
    return (
      <g fill="var(--bg-2)" stroke="var(--ink)" strokeWidth={1.8}>
        <circle cx={c.x} cy={c.y + 5.5} r={4.5} />
        <path d={`M${c.x - 2.5} ${c.y + 1.5}Q${c.x} ${c.y - 2.5} ${c.x + 2.5} ${c.y + 1.5}`} fill="none" />
      </g>
    )
  }
  if (p.k === 'wheel') {
    const c = attachPoint(f, p.at)
    return <circle cx={c.x} cy={c.y + 2} r={4.5} fill="var(--bg-2)" stroke="var(--ink)" strokeWidth={1.8} />
  }
  if (p.k === 'handle') {
    const c = attachPoint(f, p.at)
    return <circle cx={c.x} cy={c.y} r={sw * 0.55} fill="var(--ink)" />
  }
  return null
}
