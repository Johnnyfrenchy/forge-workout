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
  /** Raccourci de perspective (membre qui pointe vers le spectateur), 1 = plein */
  armL?: number
  legL?: number
}

export type AnchorJoint = 'hip' | 'ankle' | 'hand' | 'knee' | 'shoulder' | 'toe'

export interface Pose {
  a: Angles
  /** Articulation fixée au point (x, y) */
  anchor: AnchorJoint
  x: number
  y: number
  /** Vue de face : membres symétriques de part et d'autre du tronc */
  front?: boolean
}

export interface Pt { x: number; y: number }

export interface Joints {
  hip: Pt; shoulder: Pt; head: Pt
  /** Attaches des membres (= hip/shoulder de profil, décalées de face) */
  sh1: Pt; sh2: Pt; hp1: Pt; hp2: Pt
  elbow: Pt; hand: Pt; knee: Pt; ankle: Pt; toe: Pt
  elbow2: Pt; hand2: Pt; knee2: Pt; ankle2: Pt; toe2: Pt
}

const rad = (d: number) => (d * Math.PI) / 180
const vec = (deg: number, len: number): Pt => ({ x: Math.sin(rad(deg)) * len, y: -Math.cos(rad(deg)) * len })
const add = (p: Pt, v: Pt): Pt => ({ x: p.x + v.x, y: p.y + v.y })
const sub = (p: Pt, v: Pt): Pt => ({ x: p.x - v.x, y: p.y - v.y })

export const SHOULDER_W = 6.5
export const HIP_W = 4

export function solve(p: Pose): Joints {
  const a = p.a
  const aL = a.armL ?? 1
  const lL = a.legL ?? 1
  const front = !!p.front
  // De face, le côté opposé est le miroir du côté proche par rapport à l'axe du tronc.
  const m = (v: number | undefined, base: number) => v ?? (front ? 2 * a.torso - base : base)
  const torsoV = vec(a.torso, SEG.torso)
  const uArmV = vec(a.uArm, SEG.uArm * aL)
  const fArmV = vec(a.fArm, SEG.fArm * aL)
  const thighV = vec(a.thigh, SEG.thigh * lL)
  const shinV = vec(a.shin, SEG.shin * lL)
  const sOff = front ? vec(a.torso - 90, SHOULDER_W) : { x: 0, y: 0 }
  const hOff = front ? vec(a.torso - 90, HIP_W) : { x: 0, y: 0 }

  let hip: Pt
  const at = { x: p.x, y: p.y }
  if (p.anchor === 'hip') hip = at
  else if (p.anchor === 'knee') hip = sub(sub(at, thighV), hOff)
  else if (p.anchor === 'ankle') hip = sub(sub(sub(at, shinV), thighV), hOff)
  else if (p.anchor === 'toe') hip = sub(sub(sub(sub(at, vec(a.foot, SEG.foot)), shinV), thighV), hOff)
  else if (p.anchor === 'shoulder') hip = sub(at, torsoV)
  else hip = sub(sub(sub(sub(at, fArmV), uArmV), sOff), torsoV)

  const shoulder = add(hip, torsoV)
  const head = add(shoulder, vec(a.torso, SEG.neck))
  const sh1 = add(shoulder, sOff)
  const sh2 = sub(shoulder, sOff)
  const hp1 = add(hip, hOff)
  const hp2 = sub(hip, hOff)
  const elbow = add(sh1, uArmV)
  const hand = add(elbow, fArmV)
  const knee = add(hp1, thighV)
  const ankle = add(knee, shinV)
  const toe = add(ankle, vec(a.foot, SEG.foot))

  const elbow2 = add(sh2, vec(m(a.uArm2, a.uArm), SEG.uArm * aL))
  const hand2 = add(elbow2, vec(m(a.fArm2, a.fArm), SEG.fArm * aL))
  const knee2 = add(hp2, vec(m(a.thigh2, a.thigh), SEG.thigh * lL))
  const ankle2 = add(knee2, vec(m(a.shin2, a.shin), SEG.shin * lL))
  const toe2 = add(ankle2, vec(m(a.foot2, a.foot), SEG.foot))

  return { hip, shoulder, head, sh1, sh2, hp1, hp2, elbow, hand, knee, ankle, toe, elbow2, hand2, knee2, ankle2, toe2 }
}

const lerp = (x: number, y: number, t: number) => x + (y - x) * t
/** Interpolation d'angle par le plus court chemin (évite les membres qui font le tour). */
const lerpAngle = (x: number, y: number, t: number) => x + ((((y - x) % 360) + 540) % 360 - 180) * t
const ANGLE_KEYS: (keyof Angles)[] = ['torso', 'uArm', 'fArm', 'thigh', 'shin', 'foot', 'uArm2', 'fArm2', 'thigh2', 'shin2', 'foot2', 'armL', 'legL']

function fallback(p: Pose, k: keyof Angles): number {
  if (k === 'armL' || k === 'legL') return 1
  const base = p.a[k.slice(0, -1) as keyof Angles] ?? 0
  return p.front ? 2 * p.a.torso - base : base
}

/** Interpole deux poses de même ancre (angles + point d'ancrage). */
export function mix(p: Pose, q: Pose, t: number): Pose {
  const a = {} as Angles
  for (const k of ANGLE_KEYS) {
    const va = p.a[k]
    const vb = q.a[k]
    if (va === undefined && vb === undefined) continue
    const fa = va ?? fallback(p, k)
    const fb = vb ?? fallback(q, k)
    a[k] = k === 'armL' || k === 'legL' ? lerp(fa, fb, t) : lerpAngle(fa, fb, t)
  }
  return { a, anchor: p.anchor, front: p.front, x: lerp(p.x, q.x, t), y: lerp(p.y, q.y, t) }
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
