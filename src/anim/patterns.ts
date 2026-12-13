import type { Angles, AnchorJoint, Joints, Phase, Pose, Pt } from './skeleton'

// Points d'attache du matériel sur le corps.
export type Attach = 'hand' | 'hand2' | 'nape' | 'chest' | 'hip' | 'knee' | 'knee2' | 'ankle'

// Décor fixe et matériel.
export type Prop =
  | { k: 'ground'; y: number }
  | { k: 'bench'; x: number; y: number; w: number; back?: Pt; legs?: number }
  | { k: 'bar'; x: number; y: number }
  | { k: 'box'; x: number; y: number; w: number; h: number }
  | { k: 'plate'; at: Attach; r: number }
  | { k: 'db'; at: Attach }
  | { k: 'kb'; at: Attach }
  | { k: 'wheel'; at: Attach }
  | { k: 'handle'; at: Attach }
  | { k: 'cable'; at: Attach; from: Pt; band?: boolean }
  | { k: 'link'; a: Attach; b: Attach }

/** Segment surligné = muscle ciblé ('upper'/'lower' = haut/bas du tronc) */
export type Seg = 'torso' | 'upper' | 'lower' | 'uArm' | 'fArm' | 'thigh' | 'shin' | 'thigh2'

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
  focus?: Seg[]
  /** Articulation suivie par la flèche de direction (défaut : main) */
  track?: keyof Joints
}

const G = 92 // sol
const GROUND: Prop = { k: 'ground', y: G }
const STD = { down: { ms: 1300, hold: 200 }, up: { ms: 900, hold: 500 } }
const SLOW = { down: { ms: 2600, hold: 200 }, up: { ms: 900, hold: 400 } }
const HOLD = { down: { ms: 1600, hold: 300 }, up: { ms: 1600, hold: 300 } }

interface Opts {
  props?: Prop[]
  focus?: Seg[]
  track?: keyof Joints
  front?: boolean
  tempo?: { down: Phase; up: Phase }
}

/** Fabrique un patron : même ancre pour les deux poses. */
function mv(anchor: AnchorJoint, x: number, y: number, a: Angles, b: Angles, o: Opts = {}): Pattern {
  const t = o.tempo ?? STD
  return {
    from: { anchor, x, y, a, front: o.front },
    to: { anchor, x, y, a: b, front: o.front },
    down: t.down,
    up: t.up,
    props: o.props ?? [GROUND],
    focus: o.focus,
    track: o.track,
  }
}

/** Variante d'un patron avec un autre matériel / tempo. */
function withProps(p: Pattern, props: Prop[], extra: Partial<Pattern> = {}): Pattern {
  return { ...p, ...extra, props }
}

// Postures de base
const STAND = { torso: 0, uArm: 180, fArm: 180, thigh: 180, shin: 180, foot: 90 }
const LEGS_SEATED = { thigh: 90, shin: 180, foot: 90 }

// ─── Bas du corps ──────────────────────────────────────────────
const squat = mv('ankle', 56, G - 1,
  { torso: 4, uArm: 200, fArm: 20, thigh: 176, shin: 184, foot: 90 },
  { torso: 38, uArm: 230, fArm: 60, thigh: 95, shin: 205, foot: 90 },
  { props: [GROUND, { k: 'plate', at: 'nape', r: 7 }], focus: ['thigh'], track: 'hip' })

const frontSquat = mv('ankle', 56, G - 1,
  { torso: 2, uArm: 110, fArm: 320, thigh: 178, shin: 182, foot: 90 },
  { torso: 22, uArm: 125, fArm: 335, thigh: 92, shin: 210, foot: 90 },
  { props: [GROUND, { k: 'plate', at: 'chest', r: 7 }], focus: ['thigh'], track: 'hip' })

const goblet = mv('ankle', 56, G - 1,
  { torso: 2, uArm: 165, fArm: 15, thigh: 178, shin: 182, foot: 90 },
  { torso: 25, uArm: 175, fArm: 30, thigh: 92, shin: 208, foot: 90 },
  { props: [GROUND, { k: 'db', at: 'hand' }], focus: ['thigh'], track: 'hip' })

const airSquat = mv('ankle', 56, G - 1,
  { torso: 2, uArm: 90, fArm: 90, thigh: 178, shin: 182, foot: 90 },
  { torso: 32, uArm: 85, fArm: 85, thigh: 95, shin: 205, foot: 90 },
  { focus: ['thigh'], track: 'hip', tempo: { down: { ms: 3000, hold: 300 }, up: { ms: 1200, hold: 400 } } })

const legPress = mv('hip', 40, 74,
  { torso: 321, uArm: 150, fArm: 110, thigh: 18, shin: 120, foot: 30 },
  { torso: 321, uArm: 150, fArm: 110, thigh: 60, shin: 60, foot: 330 },
  { props: [GROUND, { k: 'bench', x: 34, y: 77, w: 18, back: { x: 14, y: 52 }, legs: G }, { k: 'handle', at: 'ankle' }], focus: ['thigh'], track: 'ankle' })

const lunge = mv('ankle', 70, G - 1,
  { ...STAND, thigh: 172, shin: 186, thigh2: 200, shin2: 205, foot2: 110 },
  { ...STAND, torso: 4, thigh: 98, shin: 188, thigh2: 190, shin2: 262, foot2: 160 },
  { focus: ['thigh'], track: 'hip' })

const bulgarian = mv('ankle', 72, G - 1,
  { ...STAND, torso: 6, thigh: 170, shin: 190, thigh2: 205, shin2: 290, foot2: 250 },
  { ...STAND, torso: 14, thigh: 100, shin: 195, thigh2: 180, shin2: 270, foot2: 250 },
  { props: [GROUND, { k: 'bench', x: 14, y: 76, w: 22 }], focus: ['thigh'], track: 'hip' })

const stepUp = mv('ankle', 64, 75,
  { ...STAND, torso: 12, thigh: 105, shin: 182, thigh2: 190, shin2: 180 },
  { ...STAND, thigh: 180, shin: 180, thigh2: 165, shin2: 215 },
  { props: [GROUND, { k: 'box', x: 54, y: 76, w: 28, h: G - 76 }], focus: ['thigh'], track: 'hip' })

// Charnière de hanche : hanches qui reculent, dos plat, genoux à peine fléchis,
// bras verticaux (charge au niveau des genoux en bas).
const hinge = mv('ankle', 58, G - 1,
  { ...STAND, uArm: 178, fArm: 178, shin: 182 },
  { ...STAND, torso: 62, uArm: 180, fArm: 180, thigh: 145, shin: 188 },
  { props: [GROUND, { k: 'plate', at: 'hand', r: 8 }], focus: ['thigh'], track: 'shoulder' })

const slRdl = mv('ankle', 58, G - 1,
  { ...STAND, thigh: 180, shin: 182, thigh2: 186, shin2: 192, foot2: 110 },
  { ...STAND, torso: 82, thigh: 170, shin: 188, thigh2: 262, shin2: 262, foot2: 172 },
  { focus: ['thigh'], track: 'shoulder' })

const kbSwing = mv('ankle', 58, G - 1,
  { ...STAND, torso: 60, uArm: 200, fArm: 200, thigh: 160, shin: 195 },
  { ...STAND, torso: 0, uArm: 92, fArm: 92, thigh: 180, shin: 182 },
  { props: [GROUND, { k: 'kb', at: 'hand' }], focus: ['thigh'], tempo: { down: { ms: 650, hold: 100 }, up: { ms: 650, hold: 50 } } })

const legExt = mv('hip', 40, 70,
  { torso: 350, uArm: 170, fArm: 120, thigh: 90, shin: 180, foot: 90 },
  { torso: 350, uArm: 170, fArm: 120, thigh: 90, shin: 92, foot: 0 },
  { props: [GROUND, { k: 'bench', x: 32, y: 72, w: 22, back: { x: 30, y: 44 } }, { k: 'handle', at: 'ankle' }], focus: ['thigh'], track: 'ankle' })

const lyingCurl = mv('hip', 54, 66,
  { torso: 270, uArm: 220, fArm: 270, thigh: 90, shin: 90, foot: 180 },
  { torso: 270, uArm: 220, fArm: 270, thigh: 90, shin: 345, foot: 270 },
  { props: [GROUND, { k: 'bench', x: 20, y: 69, w: 50 }, { k: 'handle', at: 'ankle' }], focus: ['thigh'], track: 'ankle' })

const seatedCurl = mv('hip', 40, 70,
  { torso: 350, uArm: 170, fArm: 120, thigh: 90, shin: 110, foot: 20 },
  { torso: 350, uArm: 170, fArm: 120, thigh: 90, shin: 200, foot: 110 },
  { props: [GROUND, { k: 'bench', x: 32, y: 72, w: 22, back: { x: 30, y: 44 } }, { k: 'handle', at: 'ankle' }], focus: ['thigh'], track: 'ankle' })

const nordic = mv('knee', 56, G - 2,
  { torso: 0, uArm: 175, fArm: 170, thigh: 180, shin: 270, foot: 200 },
  { torso: 60, uArm: 120, fArm: 125, thigh: 240, shin: 270, foot: 200 },
  { focus: ['thigh'], track: 'head', tempo: SLOW })

const sliderCurl = mv('shoulder', 32, G - 3,
  { torso: 250, uArm: 95, fArm: 95, thigh: 50, shin: 150, foot: 60 },
  { torso: 262, uArm: 95, fArm: 95, thigh: 95, shin: 100, foot: 30 },
  { focus: ['thigh'], track: 'ankle' })

const hipThrust = mv('shoulder', 32, 71,
  { torso: 300, uArm: 90, fArm: 90, thigh: 55, shin: 170, foot: 90 },
  { torso: 268, uArm: 90, fArm: 90, thigh: 92, shin: 178, foot: 90 },
  { props: [GROUND, { k: 'bench', x: 12, y: 73, w: 22 }, { k: 'plate', at: 'hip', r: 7 }], focus: ['thigh'], track: 'hip' })

const glBridge = mv('shoulder', 32, G - 3,
  { torso: 270, uArm: 95, fArm: 95, thigh: 50, shin: 160, foot: 90, thigh2: 60, shin2: 60, foot2: 60 },
  { torso: 250, uArm: 95, fArm: 95, thigh: 72, shin: 170, foot: 90, thigh2: 70, shin2: 70, foot2: 70 },
  { focus: ['thigh'], track: 'hip' })

const kickback = mv('hip', 56, 52,
  { ...STAND, torso: 20, uArm: 140, fArm: 100, thigh: 182, shin: 186, thigh2: 178, shin2: 182 },
  { ...STAND, torso: 22, uArm: 140, fArm: 100, thigh: 225, shin: 240, thigh2: 178, shin2: 182 },
  { props: [GROUND, { k: 'cable', at: 'ankle', from: { x: 72, y: G - 3 } }], focus: ['thigh'], track: 'ankle' })

const abduction = mv('hip', 60, 64,
  { torso: 0, uArm: 175, fArm: 160, thigh: 178, shin: 180, foot: 180, legL: 0.5 },
  { torso: 0, uArm: 175, fArm: 160, thigh: 215, shin: 200, foot: 180, legL: 0.5 },
  { front: true, props: [GROUND, { k: 'box', x: 48, y: 64, w: 24, h: 6 }], focus: ['thigh'], track: 'knee' })

const bandWalk = mv('hip', 60, 54,
  { torso: 0, uArm: 175, fArm: 175, thigh: 186, shin: 180, foot: 180, thigh2: 174, shin2: 180, foot2: 180 },
  { torso: 0, uArm: 175, fArm: 175, thigh: 205, shin: 196, foot: 180, thigh2: 174, shin2: 180, foot2: 180 },
  { front: true, props: [GROUND, { k: 'link', a: 'knee', b: 'knee2' }], focus: ['thigh'], track: 'ankle' })

const calf = mv('toe', 62, G - 1,
  { ...STAND, foot: 90 },
  { ...STAND, foot: 125 },
  { props: [GROUND], focus: ['shin'], track: 'ankle' })

const slCalf = mv('toe', 62, G - 1,
  { ...STAND, foot: 90, thigh2: 180, shin2: 250 },
  { ...STAND, foot: 125, thigh2: 180, shin2: 250 },
  { focus: ['shin'], track: 'ankle' })

const seatedCalf = mv('hip', 44, G - 20,
  { torso: 355, uArm: 170, fArm: 110, thigh: 90, shin: 180, foot: 90 },
  { torso: 355, uArm: 170, fArm: 110, thigh: 80, shin: 180, foot: 125 },
  { props: [GROUND, { k: 'box', x: 32, y: G - 18, w: 18, h: 18 }, { k: 'handle', at: 'knee' }], focus: ['shin'], track: 'knee' })

// ─── Poussée ───────────────────────────────────────────────────
const BENCH: Prop = { k: 'bench', x: 30, y: 70, w: 50 }
const benchPress = mv('hip', 72, 66,
  { torso: 270, uArm: 0, fArm: 0, thigh: 110, shin: 175, foot: 90 },
  { torso: 270, uArm: 140, fArm: 2, thigh: 110, shin: 175, foot: 90 },
  { props: [GROUND, BENCH, { k: 'plate', at: 'hand', r: 8 }], focus: ['upper', 'uArm'], tempo: { down: { ms: 1300, hold: 150 }, up: { ms: 900, hold: 500 } } })

const floorPress = mv('hip', 72, G - 3,
  { torso: 270, uArm: 0, fArm: 0, thigh: 55, shin: 155, foot: 90 },
  { torso: 270, uArm: 110, fArm: 0, thigh: 55, shin: 155, foot: 90 },
  { props: [GROUND, { k: 'db', at: 'hand' }], focus: ['upper', 'uArm'] })

const inclinePress = mv('hip', 66, 68,
  { torso: 305, uArm: 0, fArm: 2, thigh: 100, shin: 170, foot: 90 },
  { torso: 305, uArm: 150, fArm: 10, thigh: 100, shin: 170, foot: 90 },
  { props: [GROUND, { k: 'bench', x: 50, y: 70, w: 26, back: { x: 32, y: 44 } }, { k: 'db', at: 'hand' }], focus: ['upper', 'uArm'] })

const machinePress = mv('hip', 40, 70,
  { torso: 355, uArm: 215, fArm: 85, ...LEGS_SEATED },
  { torso: 355, uArm: 90, fArm: 88, ...LEGS_SEATED },
  { props: [GROUND, { k: 'bench', x: 32, y: 72, w: 22, back: { x: 30, y: 40 } }, { k: 'handle', at: 'hand' }], focus: ['upper', 'uArm'] })

const dip = mv('hand', 60, 44,
  { torso: 8, uArm: 180, fArm: 180, thigh: 172, shin: 230, foot: 150 },
  { torso: 25, uArm: 268, fArm: 172, thigh: 175, shin: 235, foot: 150 },
  { props: [{ k: 'bar', x: 60, y: 44 }], focus: ['upper', 'uArm'], track: 'shoulder' })

const benchDip = mv('hand', 34, 68,
  { torso: 5, uArm: 180, fArm: 178, thigh: 90, shin: 120, foot: 20 },
  { torso: 12, uArm: 255, fArm: 170, thigh: 105, shin: 115, foot: 20 },
  { props: [GROUND, { k: 'bench', x: 14, y: 70, w: 22 }], focus: ['uArm'], track: 'shoulder' })

const pushup = mv('hand', 38, G - 1,
  { torso: 290, uArm: 180, fArm: 180, thigh: 108, shin: 108, foot: 200 },
  { torso: 274, uArm: 110, fArm: 205, thigh: 95, shin: 95, foot: 185 },
  { focus: ['upper', 'uArm'], track: 'shoulder' })

// Mains au sol, genou au sol dans les deux poses (angles résolus pour que le
// genou touche le sol : corps droit épaule-hanche-genou).
const kneePushup = mv('hand', 40, G - 1,
  { torso: 308, uArm: 180, fArm: 180, thigh: 128, shin: 60, foot: 60 },
  { torso: 292, uArm: 110, fArm: 205, thigh: 112, shin: 60, foot: 60 },
  { focus: ['upper', 'uArm'], track: 'shoulder' })

const declinePushup = mv('hand', 34, G - 1,
  { torso: 270, uArm: 180, fArm: 180, thigh: 90, shin: 90, foot: 180 },
  { torso: 258, uArm: 115, fArm: 205, thigh: 80, shin: 80, foot: 170 },
  { props: [GROUND, { k: 'box', x: 84, y: 76, w: 16, h: G - 76 }], focus: ['upper', 'uArm'], track: 'shoulder' })

const pikePushup = mv('hand', 40, G - 1,
  { torso: 212, uArm: 205, fArm: 205, thigh: 150, shin: 150, foot: 90 },
  { torso: 200, uArm: 60, fArm: 200, thigh: 146, shin: 150, foot: 90 },
  { focus: ['uArm'], track: 'head' })

const ohp = mv('ankle', 56, G - 1,
  { ...STAND, uArm: 155, fArm: 5 },
  { ...STAND, uArm: 2, fArm: 0 },
  { props: [GROUND, { k: 'plate', at: 'hand', r: 7 }], focus: ['uArm'] })

const seatedOhp = mv('hip', 44, 70,
  { torso: 0, uArm: 160, fArm: 5, ...LEGS_SEATED },
  { torso: 0, uArm: 2, fArm: 0, ...LEGS_SEATED },
  { props: [GROUND, { k: 'bench', x: 34, y: 72, w: 20, back: { x: 34, y: 44 } }, { k: 'db', at: 'hand' }], focus: ['uArm'] })

const fly = mv('ankle', 60, G - 1,
  { ...STAND, uArm: 265, fArm: 255, thigh: 182, shin: 180, foot: 270 },
  { ...STAND, uArm: 150, fArm: 140, armL: 0.75, thigh: 182, shin: 180, foot: 270 },
  { front: true, props: [GROUND, { k: 'cable', at: 'hand', from: { x: 22, y: 22 } }, { k: 'cable', at: 'hand2', from: { x: 98, y: 22 } }], focus: ['upper'] })

const lyingFly = mv('ankle', 60, G - 1,
  { ...STAND, uArm: 268, fArm: 262, thigh: 182, shin: 180, foot: 270 },
  { ...STAND, uArm: 150, fArm: 140, armL: 0.6, thigh: 182, shin: 180, foot: 270 },
  { front: true, props: [GROUND, { k: 'db', at: 'hand' }], focus: ['upper'] })

const latRaise = mv('ankle', 60, G - 1,
  { ...STAND, uArm: 192, fArm: 188, thigh: 182, shin: 180, foot: 270 },
  { ...STAND, uArm: 268, fArm: 262, thigh: 182, shin: 180, foot: 270 },
  { front: true, props: [GROUND, { k: 'db', at: 'hand' }], focus: ['uArm'] })

const rearDelt = mv('ankle', 58, G - 1,
  { ...STAND, torso: 72, uArm: 180, fArm: 180, thigh: 165, shin: 192 },
  { ...STAND, torso: 72, uArm: 175, fArm: 165, armL: 0.35, thigh: 165, shin: 192 },
  { props: [GROUND, { k: 'db', at: 'hand' }], focus: ['upper'] })

const facePull = mv('ankle', 52, G - 1,
  { ...STAND, uArm: 80, fArm: 80 },
  { ...STAND, uArm: 258, fArm: 45 },
  { props: [GROUND, { k: 'cable', at: 'hand', from: { x: 96, y: 36 } }, { k: 'handle', at: 'hand' }], focus: ['upper'] })

const bandApart = mv('ankle', 60, G - 1,
  { ...STAND, uArm: 140, fArm: 140, armL: 0.35, thigh: 182, shin: 180, foot: 270 },
  { ...STAND, uArm: 268, fArm: 270, thigh: 182, shin: 180, foot: 270 },
  { front: true, props: [GROUND, { k: 'link', a: 'hand', b: 'hand2' }], focus: ['upper'] })

// ─── Tirage ────────────────────────────────────────────────────
const pullup = mv('hand', 60, 10,
  { torso: 0, uArm: 0, fArm: 0, thigh: 165, shin: 235, foot: 160 },
  { torso: 10, uArm: 165, fArm: 10, thigh: 160, shin: 240, foot: 165 },
  { props: [{ k: 'bar', x: 60, y: 10 }], focus: ['upper', 'uArm'], track: 'head', tempo: { down: { ms: 1000, hold: 300 }, up: { ms: 1400, hold: 400 } } })

const negPullup: Pattern = { ...pullup, from: pullup.to, to: pullup.from, down: { ms: 3000, hold: 200 }, up: { ms: 900, hold: 400 } }

const latPull = mv('hip', 44, 70,
  { torso: 352, uArm: 15, fArm: 8, ...LEGS_SEATED },
  { torso: 340, uArm: 175, fArm: 20, ...LEGS_SEATED },
  { props: [GROUND, { k: 'box', x: 34, y: 72, w: 20, h: G - 72 }, { k: 'cable', at: 'hand', from: { x: 52, y: 6 } }, { k: 'handle', at: 'hand' }], focus: ['upper', 'uArm'] })

const bbRow = mv('ankle', 62, G - 1,
  { ...STAND, torso: 68, uArm: 180, fArm: 180, thigh: 160, shin: 195 },
  { ...STAND, torso: 68, uArm: 245, fArm: 170, thigh: 160, shin: 195 },
  { props: [GROUND, { k: 'plate', at: 'hand', r: 7 }], focus: ['upper'] })

const cableRow = mv('hip', 34, G - 4,
  { torso: 20, uArm: 80, fArm: 85, thigh: 82, shin: 100, foot: 0 },
  { torso: 355, uArm: 235, fArm: 95, thigh: 82, shin: 100, foot: 0 },
  { props: [GROUND, { k: 'cable', at: 'hand', from: { x: 100, y: 72 } }, { k: 'handle', at: 'hand' }], focus: ['upper'] })

const dbRow = mv('ankle', 74, G - 1,
  { ...STAND, torso: 78, uArm: 180, fArm: 180, uArm2: 175, fArm2: 175, thigh: 165, shin: 190, thigh2: 200, shin2: 200 },
  { ...STAND, torso: 78, uArm: 250, fArm: 175, uArm2: 175, fArm2: 175, thigh: 165, shin: 190, thigh2: 200, shin2: 200 },
  { props: [GROUND, { k: 'db', at: 'hand' }], focus: ['upper'] })

// Talons plantés (ancre cheville), corps droit qui pivote autour des pieds ;
// les angles des bras sont résolus pour que les mains restent sur le bord
// de la table (hang bras tendus -> poitrine sous la table).
const invRow = mv('ankle', 101.5, G - 3,
  { torso: 277, uArm: 0, fArm: 0, thigh: 97, shin: 97, foot: 270 },
  { torso: 288, uArm: 42, fArm: 293, thigh: 108, shin: 108, foot: 270 },
  { props: [GROUND, { k: 'box', x: 20, y: 51, w: 34, h: 3 }], focus: ['upper'], track: 'shoulder' })

const pullover = mv('ankle', 52, G - 1,
  { ...STAND, torso: 20, uArm: 40, fArm: 40, thigh: 172, shin: 186 },
  { ...STAND, torso: 20, uArm: 165, fArm: 165, thigh: 172, shin: 186 },
  { props: [GROUND, { k: 'cable', at: 'hand', from: { x: 96, y: 10 } }, { k: 'handle', at: 'hand' }], focus: ['upper'] })

const dbPullover = mv('hip', 72, 66,
  { torso: 270, uArm: 10, fArm: 10, thigh: 110, shin: 175, foot: 90 },
  { torso: 270, uArm: 275, fArm: 278, thigh: 110, shin: 175, foot: 90 },
  { props: [GROUND, BENCH, { k: 'db', at: 'hand' }], focus: ['upper'] })

const superman = mv('hip', 56, G - 3,
  { torso: 270, uArm: 270, fArm: 270, thigh: 90, shin: 90, foot: 180 },
  { torso: 282, uArm: 285, fArm: 285, thigh: 80, shin: 80, foot: 170 },
  { focus: ['lower'], track: 'hand', tempo: HOLD })

// ─── Bras ──────────────────────────────────────────────────────
const curl = mv('ankle', 56, G - 1,
  { ...STAND, uArm: 178, fArm: 172 },
  { ...STAND, uArm: 172, fArm: 25 },
  { props: [GROUND, { k: 'plate', at: 'hand', r: 6 }], focus: ['uArm'] })

const inclineCurl = mv('hip', 60, 70,
  { torso: 330, uArm: 185, fArm: 185, ...LEGS_SEATED },
  { torso: 330, uArm: 185, fArm: 35, ...LEGS_SEATED },
  { props: [GROUND, { k: 'bench', x: 52, y: 72, w: 20, back: { x: 38, y: 46 } }, { k: 'db', at: 'hand' }], focus: ['uArm'] })

const concCurl = mv('hip', 40, 70,
  { torso: 40, uArm: 160, fArm: 170, thigh: 90, shin: 175, foot: 90 },
  { torso: 40, uArm: 160, fArm: 20, thigh: 90, shin: 175, foot: 90 },
  { props: [GROUND, { k: 'box', x: 26, y: 72, w: 18, h: G - 72 }, { k: 'db', at: 'hand' }], focus: ['uArm'] })

const pushdown = mv('ankle', 52, G - 1,
  { ...STAND, torso: 8, uArm: 172, fArm: 80 },
  { ...STAND, torso: 8, uArm: 172, fArm: 178 },
  { props: [GROUND, { k: 'cable', at: 'hand', from: { x: 72, y: 8 } }, { k: 'handle', at: 'hand' }], focus: ['uArm'] })

const skull = mv('hip', 72, 66,
  { torso: 270, uArm: 340, fArm: 340, thigh: 110, shin: 175, foot: 90 },
  { torso: 270, uArm: 340, fArm: 235, thigh: 110, shin: 175, foot: 90 },
  { props: [GROUND, BENCH, { k: 'plate', at: 'hand', r: 6 }], focus: ['uArm'] })

const overheadExt = mv('ankle', 56, G - 1,
  { ...STAND, uArm: 5, fArm: 2 },
  { ...STAND, uArm: 5, fArm: 195 },
  { props: [GROUND, { k: 'db', at: 'hand' }], focus: ['uArm'] })

const kick = mv('ankle', 62, G - 1,
  { ...STAND, torso: 70, uArm: 250, fArm: 180, thigh: 162, shin: 195 },
  { ...STAND, torso: 70, uArm: 250, fArm: 250, thigh: 162, shin: 195 },
  { props: [GROUND, { k: 'db', at: 'hand' }], focus: ['uArm'] })

// ─── Core ──────────────────────────────────────────────────────
const plank = mv('toe', 92, G - 1,
  { torso: 279, uArm: 180, fArm: 270, thigh: 99, shin: 99, foot: 170 },
  { torso: 277, uArm: 180, fArm: 270, thigh: 97, shin: 97, foot: 170 },
  { focus: ['lower'], track: 'hip', tempo: HOLD })

// Avant-bras/main au sol : corps incliné pour que la main touche le sol.
const sidePlank = mv('ankle', 92, G - 3,
  { torso: 293, uArm: 180, fArm: 180, armL: 0.95, uArm2: 0, fArm2: 0, thigh: 113, shin: 113, foot: 90, thigh2: 113, shin2: 113, foot2: 90 },
  { torso: 289, uArm: 180, fArm: 180, armL: 0.95, uArm2: 0, fArm2: 0, thigh: 109, shin: 109, foot: 90, thigh2: 109, shin2: 109, foot2: 90 },
  { front: true, focus: ['lower'], track: 'hip', tempo: HOLD })

const hangLeg = mv('hand', 60, 10,
  { torso: 0, uArm: 0, fArm: 0, thigh: 182, shin: 182, foot: 100 },
  { torso: 352, uArm: 0, fArm: 0, thigh: 92, shin: 92, foot: 10 },
  { props: [{ k: 'bar', x: 60, y: 10 }], focus: ['lower'], track: 'ankle' })

const abWheel = mv('knee', 40, G - 2,
  { torso: 40, uArm: 175, fArm: 175, thigh: 165, shin: 270, foot: 180 },
  { torso: 80, uArm: 95, fArm: 95, thigh: 118, shin: 270, foot: 180 },
  { props: [GROUND, { k: 'wheel', at: 'hand' }], focus: ['lower'], track: 'hand' })

const cableCrunch = mv('knee', 46, G - 2,
  { torso: 10, uArm: 20, fArm: 200, thigh: 180, shin: 270, foot: 200 },
  { torso: 115, uArm: 125, fArm: 305, thigh: 160, shin: 270, foot: 200 },
  { props: [GROUND, { k: 'cable', at: 'hand', from: { x: 66, y: 4 } }], focus: ['lower'], track: 'head' })

const deadBug = mv('hip', 66, G - 3,
  { torso: 270, uArm: 0, fArm: 0, thigh: 0, shin: 90, foot: 0, thigh2: 0, shin2: 90, foot2: 0 },
  { torso: 270, uArm: 275, fArm: 275, thigh: 0, shin: 90, foot: 0, uArm2: 0, fArm2: 0, thigh2: 80, shin2: 82, foot2: 0 },
  { focus: ['lower'] })

const pallof = mv('ankle', 52, G - 1,
  { ...STAND, uArm: 165, fArm: 40 },
  { ...STAND, uArm: 90, fArm: 90 },
  { props: [GROUND, { k: 'handle', at: 'hand' }], focus: ['lower'] })

const russianTwist = mv('hip', 60, G - 13,
  { torso: 340, uArm: 225, fArm: 215, uArm2: 200, fArm2: 235, armL: 0.7, thigh: 295, shin: 195, foot: 250, thigh2: 65, shin2: 165, foot2: 110, legL: 0.65 },
  { torso: 20, uArm: 160, fArm: 125, uArm2: 135, fArm2: 145, armL: 0.7, thigh: 295, shin: 195, foot: 250, thigh2: 65, shin2: 165, foot2: 110, legL: 0.65 },
  { front: true, props: [GROUND], focus: ['lower'], tempo: { down: { ms: 800, hold: 150 }, up: { ms: 800, hold: 150 } } })

// Mains au sol sous les épaules, genoux sous les hanches, tout touche le sol
// (jambes allongées un peu pour que les genoux atteignent le sol).
const BD = { legL: 1.2 }
const birdDog = mv('knee', 67.6, 89.7,
  { torso: 280, uArm: 180, fArm: 180, thigh: 180, shin: 90, foot: 180, uArm2: 180, fArm2: 180, thigh2: 180, shin2: 90, foot2: 180, ...BD },
  { torso: 280, uArm: 272, fArm: 272, thigh: 180, shin: 90, foot: 180, uArm2: 180, fArm2: 180, thigh2: 88, shin2: 88, foot2: 180, ...BD },
  { focus: ['lower'], tempo: HOLD })

const hollow = mv('hip', 60, G - 3,
  { torso: 262, uArm: 282, fArm: 282, thigh: 78, shin: 78, foot: 70 },
  { torso: 258, uArm: 280, fArm: 280, thigh: 74, shin: 74, foot: 66 },
  { focus: ['lower'], track: 'ankle', tempo: HOLD })

const lyingLeg = mv('hip', 54, G - 3,
  { torso: 270, uArm: 92, fArm: 92, thigh: 82, shin: 82, foot: 0 },
  { torso: 270, uArm: 92, fArm: 92, thigh: 5, shin: 5, foot: 270 },
  { focus: ['lower'], track: 'ankle' })

// Bande/câble depuis le sol sous les pieds (élastiques maison)
// Variantes d'échelles (src/data/ladders.ts)
const inclinePushup = mv('hand', 36, 70,
  { torso: 304, uArm: 180, fArm: 180, thigh: 138, shin: 138, foot: 212 },
  { torso: 292, uArm: 112, fArm: 205, thigh: 126, shin: 126, foot: 204 },
  { props: [GROUND, { k: 'box', x: 22, y: 70, w: 26, h: G - 70 }], focus: ['upper', 'uArm'], track: 'shoulder' })

const elevPike = mv('hand', 40, G - 1,
  { torso: 196, uArm: 196, fArm: 196, thigh: 139, shin: 139, foot: 30 },
  { torso: 186, uArm: 50, fArm: 196, thigh: 108, shin: 108, foot: 30 },
  { props: [GROUND, { k: 'box', x: 70, y: 64, w: 22, h: G - 64 }], focus: ['uArm'], track: 'head' })

// Pieds à plat, genoux fléchis (tibias verticaux), corps droit épaules-genoux ;
// bras résolus pour que les mains restent sur la table.
const invRowBent = mv('ankle', 81.7, G - 3,
  { torso: 256.5, uArm: 0, fArm: 0, thigh: 76.5, shin: 180, foot: 270 },
  { torso: 275, uArm: 62, fArm: 300, thigh: 95, shin: 180, foot: 270 },
  { props: [GROUND, { k: 'box', x: 20, y: 51, w: 34, h: 3 }], focus: ['upper'], track: 'shoulder' })

const boxPistol = mv('ankle', 62, G - 1,
  { torso: 4, uArm: 90, fArm: 90, thigh: 178, shin: 182, foot: 90, thigh2: 140, shin2: 120, foot2: 60 },
  { torso: 34, uArm: 80, fArm: 80, thigh: 98, shin: 204, foot: 90, thigh2: 92, shin2: 95, foot2: 20 },
  { props: [GROUND, { k: 'box', x: 28, y: 72, w: 20, h: G - 72 }], focus: ['thigh'], track: 'hip' })

const gluteBridge = mv('shoulder', 32, G - 3,
  { torso: 270, uArm: 95, fArm: 95, thigh: 50, shin: 160, foot: 90 },
  { torso: 250, uArm: 95, fArm: 95, thigh: 72, shin: 170, foot: 90 },
  { focus: ['thigh'], track: 'hip' })

const slThrust = mv('shoulder', 32, 71,
  { torso: 300, uArm: 90, fArm: 90, thigh: 55, shin: 170, foot: 90, thigh2: 40, shin2: 70, foot2: 70 },
  { torso: 268, uArm: 90, fArm: 90, thigh: 92, shin: 178, foot: 90, thigh2: 85, shin2: 85, foot2: 85 },
  { props: [GROUND, { k: 'bench', x: 12, y: 73, w: 22 }], focus: ['thigh'], track: 'hip' })

const bandFrom = (p: Pattern, at: Attach = 'hand'): Pattern => {
  const foot = p.from.anchor === 'ankle' ? { x: p.from.x + 3, y: G - 1 } : { x: p.from.x, y: G - 1 }
  return withProps(p, [GROUND, { k: 'cable', at, from: foot, band: true }, { k: 'handle', at }])
}
const cableFrom = (p: Pattern, from: Pt): Pattern =>
  withProps(p, [GROUND, { k: 'cable', at: 'hand', from }, { k: 'handle', at: 'hand' }])

export const PATTERNS = {
  squat, frontSquat, goblet, airSquat, legPress, lunge, bulgarian, stepUp,
  hinge, slRdl, kbSwing, legExt, lyingCurl, seatedCurl, nordic, sliderCurl,
  hipThrust, glBridge, kickback, abduction, bandWalk, calf, slCalf, seatedCalf,
  benchPress, floorPress, inclinePress, machinePress, dip, benchDip,
  pushup, kneePushup, declinePushup, pikePushup, ohp, seatedOhp,
  fly, lyingFly, latRaise, rearDelt, facePull, bandApart,
  inclinePushup, elevPike, invRowBent, boxPistol, gluteBridge, slThrust,
  pullup, negPullup, latPull, bbRow, cableRow, dbRow, invRow, pullover, dbPullover, superman,
  curl, inclineCurl, concCurl, pushdown, skull, overheadExt, kick,
  plank, sidePlank, hangLeg, abWheel, cableCrunch, deadBug, pallof, russianTwist, birdDog, hollow, lyingLeg,
} satisfies Record<string, Pattern>

const dbHand: Prop[] = [GROUND, { k: 'db', at: 'hand' }]

// Exo → patron (avec variantes de matériel)
const BY_ID: Record<string, Pattern> = {
  // Pectoraux
  bb_bench: benchPress,
  close_bench: benchPress,
  db_bench: withProps(benchPress, [GROUND, BENCH, { k: 'db', at: 'hand' }]),
  chest_press_m: machinePress,
  incl_db: inclinePress,
  dip,
  cable_fly: fly,
  pec_deck: withProps(fly, [GROUND, { k: 'box', x: 50, y: 62, w: 20, h: 4 }, { k: 'handle', at: 'hand' }, { k: 'handle', at: 'hand2' }]),
  h_incline_pushup: inclinePushup,
  h_knee_pushup: kneePushup,
  h_pushup: pushup,
  h_decl_pushup: declinePushup,
  h_band_pushup: withProps(pushup, [GROUND, { k: 'cable', at: 'chest', from: { x: 38, y: G - 1 }, band: true }]),
  h_archer: pushup,
  h_db_floor: floorPress,
  h_db_fly: lyingFly,
  h_band_fly: withProps(fly, [GROUND, { k: 'cable', at: 'hand', from: { x: 22, y: 40 }, band: true }, { k: 'cable', at: 'hand2', from: { x: 98, y: 40 }, band: true }]),

  // Dos
  pullup,
  h_chinup: pullup,
  h_neg_pullup: negPullup,
  h_band_pullup: withProps(pullup, [{ k: 'bar', x: 60, y: 10 }, { k: 'cable', at: 'knee', from: { x: 60, y: 10 }, band: true }]),
  bb_row: bbRow,
  tbar_row: bbRow,
  lat_pull: latPull,
  h_band_pull: withProps(latPull, [GROUND, { k: 'box', x: 34, y: 72, w: 20, h: G - 72 }, { k: 'cable', at: 'hand', from: { x: 52, y: 6 }, band: true }]),
  cable_row: cableRow,
  // Élastique passé sous la plante des pieds
  h_band_row: withProps(cableRow, [GROUND, { k: 'cable', at: 'hand', from: { x: 74, y: 86 }, band: true }]),
  h_db_row: dbRow,
  h_inv_row: invRow,
  h_inv_row_bent: invRowBent,
  face_pull: facePull,
  h_band_face: withProps(facePull, [GROUND, { k: 'cable', at: 'hand', from: { x: 96, y: 36 }, band: true }]),
  pullover,
  h_db_pullover: dbPullover,
  h_band_apart: bandApart,
  h_superman: superman,

  // Épaules
  ohp,
  db_ohp: seatedOhp,
  h_db_ohp_stand: withProps(ohp, dbHand),
  h_band_ohp: bandFrom(ohp),
  lat_raise: latRaise,
  cable_lat: withProps(latRaise, [GROUND, { k: 'cable', at: 'hand', from: { x: 72, y: G - 2 } }, { k: 'handle', at: 'hand' }]),
  h_band_lat: withProps(latRaise, [GROUND, { k: 'cable', at: 'hand', from: { x: 58, y: G - 1 }, band: true }, { k: 'cable', at: 'hand2', from: { x: 62, y: G - 1 }, band: true }]),
  rear_delt: rearDelt,
  h_pike_pushup: pikePushup,
  h_elev_pike: elevPike,

  // Triceps
  skull,
  tri_push: pushdown,
  h_band_push: withProps(pushdown, [GROUND, { k: 'cable', at: 'hand', from: { x: 72, y: 8 }, band: true }]),
  overhead_ext: overheadExt,
  h_diamond: pushup,
  h_bench_dip: benchDip,
  h_db_kick: kick,

  // Biceps
  bb_curl: curl,
  incl_curl: inclineCurl,
  hammer: withProps(curl, dbHand),
  cable_curl: cableFrom(curl, { x: 80, y: G - 2 }),
  h_db_curl: withProps(curl, dbHand),
  h_band_curl: bandFrom(curl),
  h_conc_curl: concCurl,

  // Quadriceps
  bb_squat: squat,
  front_sq: frontSquat,
  hack_sq: squat,
  leg_press: legPress,
  lunge: withProps(lunge, dbHand),
  leg_ext: legExt,
  h_goblet: goblet,
  h_kb_goblet: withProps(goblet, [GROUND, { k: 'kb', at: 'hand' }]),
  h_bw_split: lunge,
  h_step_up: stepUp,
  h_bw_bulgarian: bulgarian,
  h_box_pistol: boxPistol,
  h_tempo_squat: airSquat,

  // Ischios
  rdl: hinge,
  sl_rdl: withProps(slRdl, dbHand),
  leg_curl: lyingCurl,
  seat_curl: seatedCurl,
  h_db_rdl: withProps(hinge, dbHand),
  h_band_rdl: bandFrom(hinge),
  h_kb_swing: kbSwing,
  h_sl_rdl_bw: slRdl,
  h_nordic: nordic,
  h_slider_curl: sliderCurl,

  // Fessiers
  hip_thrust: hipThrust,
  bulg_sq: withProps(bulgarian, [GROUND, { k: 'bench', x: 14, y: 76, w: 22 }, { k: 'db', at: 'hand' }]),
  cable_kick: kickback,
  abd_mach: abduction,
  h_db_thrust: withProps(hipThrust, [GROUND, { k: 'bench', x: 12, y: 73, w: 22 }, { k: 'db', at: 'hip' }]),
  h_glute_bridge: gluteBridge,
  h_sl_bridge: glBridge,
  h_sl_thrust: slThrust,
  h_band_walk: bandWalk,

  // Mollets
  stand_calf: withProps(calf, [GROUND, { k: 'plate', at: 'nape', r: 5 }]),
  seat_calf: seatedCalf,
  h_sl_calf: slCalf,
  h_db_calf: withProps(calf, dbHand),

  // Core
  plank,
  side_plank: sidePlank,
  hang_leg: hangLeg,
  ab_wheel: abWheel,
  cable_crunch: cableCrunch,
  dead_bug: deadBug,
  pallof,
  russian_t: russianTwist,
  bird_dog: birdDog,
  h_hollow: hollow,
  h_lying_leg: lyingLeg,
}

export function patternFor(exerciseId: string): Pattern | null {
  return BY_ID[exerciseId] ?? null
}

export const ANIMATED_IDS = Object.keys(BY_ID)
