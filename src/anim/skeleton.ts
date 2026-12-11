// Squelette 2D (vue de profil) piloté par angles absolus.
// Convention : angle en degrés, 0 = vers le haut, 90 = vers la droite,
// 180 = vers le bas (y SVG vers le bas). Vecteur unitaire = (sin a, -cos a).

export const SEG = {
  torso: 28,
  neck: 7,
  headR: 5,
  uArm: 15,
  fArm: 14,
  thigh: 19,
  shin: 19,
  foot: 6,
} as const

export interface Angles {
  torso: number
  uArm: number
  fArm: number
  thigh: number
  shin: number
  foot: number
  /** Membres côté opposé (défaut = côté proche) */
  uArm2?: number
  fArm2?: number
  thigh2?: number
  shin2?: number
  foot2?: number
}

export type AnchorJoint = 'hip' | 'ankle' | 'hand'

export interface Pose {
  a: Angles
  /** Articulation fixée au point (x, y) */
  anchor: AnchorJoint
  x: number
  y: number
}

export interface Pt { x: number; y: number }

export interface Joints {
  hip: Pt; shoulder: Pt; head: Pt
  elbow: Pt; hand: Pt; knee: Pt; ankle: Pt; toe: Pt
  elbow2: Pt; hand2: Pt; knee2: Pt; ankle2: Pt; toe2: Pt
}

const rad = (d: number) => (d * Math.PI) / 180
const vec = (deg: number, len: number): Pt => ({ x: Math.sin(rad(deg)) * len, y: -Math.cos(rad(deg)) * len })
const add = (p: Pt, v: Pt): Pt => ({ x: p.x + v.x, y: p.y + v.y })
const sub = (p: Pt, v: Pt): Pt => ({ x: p.x - v.x, y: p.y - v.y })

export function solve(p: Pose): Joints {
  const a = p.a
  const torsoV = vec(a.torso, SEG.torso)
  const uArmV = vec(a.uArm, SEG.uArm)
  const fArmV = vec(a.fArm, SEG.fArm)
  const thighV = vec(a.thigh, SEG.thigh)
  const shinV = vec(a.shin, SEG.shin)

  let hip: Pt
  const at = { x: p.x, y: p.y }
  if (p.anchor === 'hip') hip = at
  else if (p.anchor === 'ankle') hip = sub(sub(at, shinV), thighV)
  else hip = sub(sub(sub(at, fArmV), uArmV), torsoV)

  const shoulder = add(hip, torsoV)
  const head = add(shoulder, vec(a.torso, SEG.neck))
  const elbow = add(shoulder, uArmV)
  const hand = add(elbow, fArmV)
  const knee = add(hip, thighV)
  const ankle = add(knee, shinV)
  const toe = add(ankle, vec(a.foot, SEG.foot))

  const elbow2 = add(shoulder, vec(a.uArm2 ?? a.uArm, SEG.uArm))
  const hand2 = add(elbow2, vec(a.fArm2 ?? a.fArm, SEG.fArm))
  const knee2 = add(hip, vec(a.thigh2 ?? a.thigh, SEG.thigh))
  const ankle2 = add(knee2, vec(a.shin2 ?? a.shin, SEG.shin))
  const toe2 = add(ankle2, vec(a.foot2 ?? a.foot, SEG.foot))

  return { hip, shoulder, head, elbow, hand, knee, ankle, toe, elbow2, hand2, knee2, ankle2, toe2 }
}

const lerp = (x: number, y: number, t: number) => x + (y - x) * t
const ANGLE_KEYS: (keyof Angles)[] = ['torso', 'uArm', 'fArm', 'thigh', 'shin', 'foot', 'uArm2', 'fArm2', 'thigh2', 'shin2', 'foot2']

/** Interpole deux poses de même ancre (angles + point d'ancrage). */
export function mix(p: Pose, q: Pose, t: number): Pose {
  const a = {} as Angles
  for (const k of ANGLE_KEYS) {
    const va = p.a[k]
    const vb = q.a[k]
    if (va === undefined && vb === undefined) continue
    const fa = va ?? (k.endsWith('2') ? p.a[k.slice(0, -1) as keyof Angles] : undefined) ?? 0
    const fb = vb ?? (k.endsWith('2') ? q.a[k.slice(0, -1) as keyof Angles] : undefined) ?? 0
    a[k] = lerp(fa, fb, t)
  }
  return { a, anchor: p.anchor, x: lerp(p.x, q.x, t), y: lerp(p.y, q.y, t) }
}

/** Easing sinusoïdal in-out, calculé en JS (pas de var() CSS : cassé sur iOS WebKit). */
export const ease = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t)

export interface Phase {
  /** Durée de la transition vers cette pose (ms) */
  ms: number
  /** Pause sur la pose (ms) */
  hold?: number
}

/** Pose à l'instant `ms` d'un cycle A → B → A avec temps excentrique/concentrique. */
export function poseAt(from: Pose, to: Pose, down: Phase, up: Phase, ms: number): Pose {
  const total = down.ms + (down.hold ?? 0) + up.ms + (up.hold ?? 0)
  let t = ms % total
  if (t < down.ms) return mix(from, to, ease(t / down.ms))
  t -= down.ms
  if (t < (down.hold ?? 0)) return to
  t -= down.hold ?? 0
  if (t < up.ms) return mix(to, from, ease(t / up.ms))
  return from
}

export function cycleMs(down: Phase, up: Phase): number {
  return down.ms + (down.hold ?? 0) + up.ms + (up.hold ?? 0)
}
