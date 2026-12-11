import { solve, type Joints, type Pose, type Pt } from './skeleton'
import type { Attach, Prop, Seg } from './patterns'

// Géométrie SVG pure (testable, partagée par le composant).
export interface Frame {
  j: Joints
  front: boolean
  /** Tronc + membres côté proche (ou les deux de face) */
  near: string
  /** Membres côté opposé de profil (estompés) ; vide de face */
  far: string
}

const P = (p: Pt) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`
const seg = (a: Pt, b: Pt) => `M${P(a)}L${P(b)}`
const mid = (a: Pt, b: Pt, t: number): Pt => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })

export function frame(pose: Pose): Frame {
  const j = solve(pose)
  const front = !!pose.front
  const arm1 = `M${P(j.sh1)}L${P(j.elbow)}L${P(j.hand)}`
  const leg1 = `M${P(j.hp1)}L${P(j.knee)}L${P(j.ankle)}L${P(j.toe)}`
  const arm2 = `M${P(j.sh2)}L${P(j.elbow2)}L${P(j.hand2)}`
  const leg2 = `M${P(j.hp2)}L${P(j.knee2)}L${P(j.ankle2)}L${P(j.toe2)}`
  const torso = `M${P(j.head)}L${P(j.shoulder)}L${P(j.hip)}`
  if (front) {
    return {
      j, front,
      near: torso + seg(j.sh1, j.sh2) + seg(j.hp1, j.hp2) + arm1 + arm2 + leg1 + leg2,
      far: '',
    }
  }
  return { j, front, near: torso + arm1 + leg1, far: arm2 + leg2 }
}

/** Chemin des segments sollicités (surlignage du muscle ciblé). */
export function focusPath(f: Frame, segs: Seg[]): string {
  const j = f.j
  let d = ''
  for (const s of segs) {
    if (s === 'torso') d += seg(j.shoulder, j.hip)
    if (s === 'upper') d += seg(j.shoulder, mid(j.shoulder, j.hip, 0.45))
    if (s === 'lower') d += seg(mid(j.shoulder, j.hip, 0.4), j.hip)
    if (s === 'uArm') d += seg(j.sh1, j.elbow) + (f.front ? seg(j.sh2, j.elbow2) : '')
    if (s === 'fArm') d += seg(j.elbow, j.hand) + (f.front ? seg(j.elbow2, j.hand2) : '')
    if (s === 'thigh') d += seg(j.hp1, j.knee) + (f.front ? seg(j.hp2, j.knee2) : '')
    if (s === 'shin') d += seg(j.knee, j.ankle) + (f.front ? seg(j.knee2, j.ankle2) : '')
    if (s === 'thigh2') d += seg(j.hp2, j.knee2)
  }
  return d
}

export function attachPoint(f: Frame, at: Attach): Pt {
  const j = f.j
  if (at === 'hand') return j.hand
  if (at === 'hand2') return j.hand2
  if (at === 'hip') return j.hip
  if (at === 'knee') return j.knee
  if (at === 'knee2') return j.knee2
  if (at === 'ankle') return j.ankle
  // Décalage perpendiculaire au tronc : arrière (nuque) ou avant (poitrine)
  const dx = j.shoulder.x - j.hip.x
  const dy = j.shoulder.y - j.hip.y
  const n = Math.hypot(dx, dy) || 1
  const ux = dx / n, uy = dy / n
  // normale « dos » = rotation -90° du vecteur tronc
  const bx = uy, by = -ux
  if (at === 'nape') return { x: j.shoulder.x + bx * 4, y: j.shoulder.y + by * 4 }
  return { x: j.shoulder.x - bx * 6 - ux * 3, y: j.shoulder.y - by * 6 - uy * 3 }
}

export type Track = keyof Joints

export interface Box { x: number; y: number; w: number; h: number }

/** Cadre auto : englobe tout le cycle + décor, avec marge, au ratio 6:5. */
export function fitBox(poses: Pose[], props: Prop[], ratio = 1.2, pad = 5): Box {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  const take = (x: number, y: number, r = 0) => {
    x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r)
    x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r)
  }
  for (const pose of poses) {
    const f = frame(pose)
    for (const p of Object.values(f.j)) take(p.x, p.y, 2)
    take(f.j.head.x, f.j.head.y, 6)
    for (const pr of props) {
      if (pr.k === 'plate') { const c = attachPoint(f, pr.at); take(c.x, c.y, pr.r + 1) }
      if (pr.k === 'db' || pr.k === 'kb' || pr.k === 'wheel') { const c = attachPoint(f, pr.at); take(c.x, c.y, 5) }
    }
  }
  for (const pr of props) {
    if (pr.k === 'ground') take(x0, pr.y + 4)
    if (pr.k === 'bench') { take(pr.x, pr.y); take(pr.x + pr.w, pr.y); if (pr.back) take(pr.back.x, pr.back.y) }
    if (pr.k === 'bar') { take(pr.x - 14, pr.y - 6); take(pr.x + 14, pr.y) }
    if (pr.k === 'box') { take(pr.x, pr.y); take(pr.x + pr.w, pr.y + pr.h) }
    if (pr.k === 'cable') take(pr.from.x, pr.from.y, 3)
  }
  x0 -= pad; y0 -= pad; x1 += pad; y1 += pad
  let w = x1 - x0, h = y1 - y0
  if (w / h < ratio) { const nw = h * ratio; x0 -= (nw - w) / 2; w = nw }
  else { const nh = w / ratio; y0 -= (nh - h) / 2; h = nh }
  return { x: x0, y: y0, w, h }
}
