import type { Pattern, Prop } from './patterns'
import type { Pt } from './skeleton'
import { poseAt, SEG } from './skeleton'
import { attachPoint, frame, type Box, type Frame } from './render'

// ── Placement de la flèche de direction ─────────────────────────────────────
// La flèche suit l'articulation `track` avec un décalage FIXE pour tout le
// cycle (elle ne change pas de côté quand le mouvement s'inverse). Ce
// décalage est choisi une fois par patron : parmi plusieurs directions et
// distances, celui qui reste le plus loin du corps, du matériel et du décor
// sur tout le cycle, sans sortir du cadre.

const ARROW_R = 5 // rayon occupé par la flèche
const ANGLES = 16
const DISTS = [9, 11, 13, 16]

type Seg2 = [Pt, Pt]

function distSeg(p: Pt, [a, b]: Seg2): number {
  const dx = b.x - a.x, dy = b.y - a.y
  const l2 = dx * dx + dy * dy
  const t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) : 0
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy)
}

/** Corps + matériel d'une image, en segments et disques. */
function obstacles(f: Frame, props: Prop[]): { segs: Seg2[]; discs: { c: Pt; r: number }[] } {
  const j = f.j
  const chain = (...pts: Pt[]) => pts.slice(1).map((p, i) => [pts[i], p] as Seg2)
  const segs: Seg2[] = [
    ...chain(j.head, j.shoulder, j.hip),
    ...chain(j.sh1, j.elbow, j.hand), ...chain(j.sh2, j.elbow2, j.hand2),
    ...chain(j.hp1, j.knee, j.ankle, j.toe), ...chain(j.hp2, j.knee2, j.ankle2, j.toe2),
  ]
  const discs: { c: Pt; r: number }[] = [{ c: j.head, r: SEG.headR }]
  for (const p of props) {
    if (p.k === 'ground') segs.push([{ x: -1e3, y: p.y }, { x: 1e3, y: p.y }])
    else if (p.k === 'bench') {
      segs.push([{ x: p.x, y: p.y }, { x: p.x + p.w, y: p.y }])
      if (p.back) segs.push([{ x: p.x, y: p.y }, p.back])
    } else if (p.k === 'bar') segs.push([{ x: p.x - 14, y: p.y }, { x: p.x + 14, y: p.y }])
    else if (p.k === 'box') {
      const a = { x: p.x, y: p.y }, b = { x: p.x + p.w, y: p.y }, c = { x: p.x + p.w, y: p.y + p.h }, d = { x: p.x, y: p.y + p.h }
      segs.push([a, b], [b, c], [c, d], [d, a])
    } else if (p.k === 'cable') segs.push([p.from, attachPoint(f, p.at)])
    else if (p.k === 'link') segs.push([attachPoint(f, p.a), attachPoint(f, p.b)])
    else if (p.k === 'plate') discs.push({ c: attachPoint(f, p.at), r: p.r })
    else if (p.k === 'db') {
      discs.push({ c: attachPoint(f, p.at), r: 5 })
      if (f.front && p.at === 'hand') discs.push({ c: j.hand2, r: 5 })
    } else if (p.k === 'kb') { const c = attachPoint(f, p.at); discs.push({ c: { x: c.x, y: c.y + 4 }, r: 8 }) }
    else if (p.k === 'wheel') { const c = attachPoint(f, p.at); discs.push({ c: { x: c.x, y: c.y + 2 }, r: 5 }) }
    else if (p.k === 'handle') discs.push({ c: attachPoint(f, p.at), r: 2 })
  }
  return { segs, discs }
}

function clearance(p: Pt, o: ReturnType<typeof obstacles>, sw: number): number {
  let d = Infinity
  for (const s of o.segs) d = Math.min(d, distSeg(p, s) - sw / 2)
  for (const c of o.discs) d = Math.min(d, Math.hypot(p.x - c.c.x, p.y - c.c.y) - c.r)
  return d - ARROW_R
}

/** Décalage fixe de la flèche par rapport à l'articulation suivie. */
export function arrowOffset(pattern: Pattern, box: Box, sw: number): Pt {
  const key = pattern.track ?? 'hand'
  const total = pattern.down.ms
  // Images des deux trajets (aller et retour), là où la flèche est visible.
  const times: number[] = []
  for (let k = 1; k < 8; k++) times.push((k / 8) * total)
  const backStart = total + (pattern.down.hold ?? 0)
  for (let k = 1; k < 8; k++) times.push(backStart + (k / 8) * pattern.up.ms)
  const frames = times.map(t => frame(poseAt(pattern.from, pattern.to, pattern.down, pattern.up, t)))
  const obs = frames.map(f => obstacles(f, pattern.props))
  const m = ARROW_R + 1

  let best: Pt = { x: 0, y: -DISTS[0] }
  let bestScore = -Infinity
  for (const dist of DISTS) {
    for (let i = 0; i < ANGLES; i++) {
      const a = (i / ANGLES) * Math.PI * 2
      const off = { x: Math.cos(a) * dist, y: Math.sin(a) * dist }
      let worst = Infinity
      for (let k = 0; k < frames.length; k++) {
        const j = frames[k].j[key]
        const p = { x: j.x + off.x, y: j.y + off.y }
        const out = Math.max(box.x + m - p.x, p.x - (box.x + box.w - m), box.y + m - p.y, p.y - (box.y + box.h - m), 0)
        worst = Math.min(worst, Math.min(clearance(p, obs[k], sw), 4) - out * 3)
      }
      // Assez dégagé (≥ 1,5) : on préfère la flèche la plus proche du point suivi.
      const score = Math.min(worst, 1.5) - dist * 0.05
      if (score > bestScore) { bestScore = score; best = off }
    }
  }
  return best
}
