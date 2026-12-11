import type { Phase, Pose, Pt } from './skeleton'

// Décor fixe et matériel attaché aux articulations.
export type Prop =
  | { k: 'ground'; y: number }
  | { k: 'bench'; x: number; y: number; w: number }
  | { k: 'bar'; x: number; y: number }
  | { k: 'plate'; at: 'hand' | 'nape'; r: number }
  | { k: 'db'; at: 'hand' }
  | { k: 'cable'; at: 'hand'; from: Pt }

export interface Pattern {
  /** Pose de départ (position de repos) */
  from: Pose
  /** Pose de fin d'amplitude */
  to: Pose
  /** Transition départ → fin */
  down: Phase
  /** Retour fin → départ */
  up: Phase
  props: Prop[]
}

const G = 92 // sol

export const PATTERNS = {
  // Squat barre sur le dos : pied fixe, hanche descend sous le genou.
  squat: {
    from: { anchor: 'ankle', x: 56, y: G - 1, a: { torso: 4, uArm: 200, fArm: 20, thigh: 176, shin: 184, foot: 90 } },
    to:   { anchor: 'ankle', x: 56, y: G - 1, a: { torso: 38, uArm: 230, fArm: 60, thigh: 95, shin: 205, foot: 90 } },
    down: { ms: 1400, hold: 200 },
    up:   { ms: 1000, hold: 500 },
    props: [{ k: 'ground', y: G }, { k: 'plate', at: 'nape', r: 7 }],
  },
  // Hip hinge (RDL) : genoux quasi fixes, buste vers l'avant, barre le long des jambes.
  hinge: {
    from: { anchor: 'ankle', x: 58, y: G - 1, a: { torso: 0, uArm: 182, fArm: 182, thigh: 180, shin: 182, foot: 90 } },
    to:   { anchor: 'ankle', x: 58, y: G - 1, a: { torso: 78, uArm: 172, fArm: 172, thigh: 166, shin: 195, foot: 90 } },
    down: { ms: 1500, hold: 200 },
    up:   { ms: 1000, hold: 500 },
    props: [{ k: 'ground', y: G }, { k: 'plate', at: 'hand', r: 8 }],
  },
  // Développé couché : allongé sur banc, barre descend à la poitrine.
  benchPress: {
    from: { anchor: 'hip', x: 72, y: 66, a: { torso: 270, uArm: 0, fArm: 0, thigh: 110, shin: 175, foot: 90 } },
    to:   { anchor: 'hip', x: 72, y: 66, a: { torso: 270, uArm: 140, fArm: 2, thigh: 110, shin: 175, foot: 90 } },
    down: { ms: 1300, hold: 150 },
    up:   { ms: 900, hold: 500 },
    props: [{ k: 'ground', y: G }, { k: 'bench', x: 30, y: 70, w: 50 }, { k: 'plate', at: 'hand', r: 8 }],
  },
  // Traction : mains fixées à la barre, le corps monte.
  pullup: {
    from: { anchor: 'hand', x: 60, y: 10, a: { torso: 0, uArm: 0, fArm: 0, thigh: 165, shin: 235, foot: 160 } },
    to:   { anchor: 'hand', x: 60, y: 10, a: { torso: 10, uArm: 165, fArm: 10, thigh: 160, shin: 240, foot: 165 } },
    down: { ms: 1000, hold: 300 },
    up:   { ms: 1400, hold: 400 },
    props: [{ k: 'bar', x: 60, y: 10 }],
  },
  // Pompe : mains au sol, corps gainé qui pivote sur les pieds.
  pushup: {
    from: { anchor: 'hand', x: 38, y: G - 1, a: { torso: 290, uArm: 180, fArm: 180, thigh: 108, shin: 108, foot: 200 } },
    to:   { anchor: 'hand', x: 38, y: G - 1, a: { torso: 274, uArm: 110, fArm: 205, thigh: 95, shin: 95, foot: 185 } },
    down: { ms: 1200, hold: 150 },
    up:   { ms: 900, hold: 450 },
    props: [{ k: 'ground', y: G }],
  },
} satisfies Record<string, Pattern>

export type PatternKey = keyof typeof PATTERNS

// Exos animés (validation du style sur 5 patrons avant de couvrir la bibliothèque).
const BY_ID: Record<string, PatternKey> = {
  bb_squat: 'squat',
  front_sq: 'squat',
  rdl: 'hinge',
  bb_bench: 'benchPress',
  pullup: 'pullup',
  h_pushup: 'pushup',
}

export function patternFor(exerciseId: string): Pattern | null {
  const key = BY_ID[exerciseId]
  return key ? PATTERNS[key] : null
}

export const ANIMATED_IDS = Object.keys(BY_ID)
