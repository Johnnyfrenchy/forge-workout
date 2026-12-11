import { solve, type Pose, type Pt } from './skeleton'
import type { Prop } from './patterns'

// Géométrie SVG pure (testable, partagée par le composant).
export interface Frame {
  near: string  // chemin des membres côté proche + tronc
  far: string   // membres côté opposé (estompés)
  head: Pt
  shoulder: Pt
  /** Haut du dos, derrière la nuque (barre de squat) */
  nape: Pt
  hand: Pt
}

const P = (p: Pt) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`

export function frame(pose: Pose): Frame {
  const j = solve(pose)
  const near =
    `M${P(j.head)}L${P(j.shoulder)}L${P(j.hip)}` +
    `M${P(j.shoulder)}L${P(j.elbow)}L${P(j.hand)}` +
    `M${P(j.hip)}L${P(j.knee)}L${P(j.ankle)}L${P(j.toe)}`
  const far =
    `M${P(j.shoulder)}L${P(j.elbow2)}L${P(j.hand2)}` +
    `M${P(j.hip)}L${P(j.knee2)}L${P(j.ankle2)}L${P(j.toe2)}`
  const back = ((pose.a.torso - 90) * Math.PI) / 180
  const nape = { x: j.shoulder.x + Math.sin(back) * 4, y: j.shoulder.y - Math.cos(back) * 4 }
  return { near, far, head: j.head, shoulder: j.shoulder, nape, hand: j.hand }
}

export function attachPoint(f: Frame, at: 'hand' | 'nape'): Pt {
  return at === 'hand' ? f.hand : f.nape
}

export function isStatic(p: Prop): boolean {
  return p.k === 'ground' || p.k === 'bench' || p.k === 'bar'
}

export interface Box { x: number; y: number; w: number; h: number }

/** Cadre auto : englobe tout le cycle + décor, avec marge, au ratio 6:5. */
export function fitBox(poses: Pose[], props: Prop[], ratio = 1.2, pad = 6): Box {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  const take = (x: number, y: number, r = 0) => {
    x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r)
    x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r)
  }
  for (const pose of poses) {
    const j = solve(pose)
    for (const p of Object.values(j)) take(p.x, p.y, 2)
    take(j.head.x, j.head.y, 6)
    for (const pr of props) {
      if (pr.k === 'plate') { const c = pr.at === 'hand' ? j.hand : j.shoulder; take(c.x, c.y, pr.r + 5) }
      if (pr.k === 'db') take(j.hand.x, j.hand.y, 5)
    }
  }
  for (const pr of props) {
    if (pr.k === 'ground') take(x0, pr.y + 4)
    if (pr.k === 'bench') { take(pr.x, pr.y); take(pr.x + pr.w, pr.y) }
    if (pr.k === 'bar') { take(pr.x - 22, pr.y - 8); take(pr.x + 22, pr.y) }
  }
  x0 -= pad; y0 -= pad; x1 += pad; y1 += pad
  let w = x1 - x0, h = y1 - y0
  if (w / h < ratio) { const nw = h * ratio; x0 -= (nw - w) / 2; w = nw }
  else { const nh = w / ratio; y0 -= (nh - h) / 2; h = nh }
  return { x: x0, y: y0, w, h }
}
