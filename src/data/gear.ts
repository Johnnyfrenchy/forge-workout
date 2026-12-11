import type { Exercise } from './constants'

// ── Matériel disponible à la maison ─────────────────────────────────────────
export type Gear =
  | 'dumbbell'
  | 'barbell'
  | 'rack'
  | 'bench'
  | 'pullup_bar'
  | 'dip_bars'
  | 'band'
  | 'kettlebell'
  | 'ab_wheel'

export const GEAR_LIST: { id: Gear; label: string }[] = [
  { id: 'dumbbell',   label: 'Haltères' },
  { id: 'kettlebell', label: 'Kettlebell' },
  { id: 'barbell',    label: 'Barre + disques' },
  { id: 'rack',       label: 'Rack / supports squat' },
  { id: 'bench',      label: 'Banc' },
  { id: 'pullup_bar', label: 'Barre de traction' },
  { id: 'dip_bars',   label: 'Barres à dips' },
  { id: 'band',       label: 'Élastiques' },
  { id: 'ab_wheel',   label: 'Roue abdos' },
]

export type Location = 'gym' | 'home'

// Matériel requis par les exos de la bibliothèque salle quand il diffère
// du défaut déduit de `equipment`.
const GEAR_OVERRIDES: Record<string, Gear[]> = {
  bb_bench:    ['barbell', 'bench', 'rack'],
  close_bench: ['barbell', 'bench', 'rack'],
  bb_squat:    ['barbell', 'rack'],
  front_sq:    ['barbell', 'rack'],
  hip_thrust:  ['barbell', 'bench'],
  db_bench:    ['dumbbell', 'bench'],
  incl_db:     ['dumbbell', 'bench'],
  db_ohp:      ['dumbbell', 'bench'],
  incl_curl:   ['dumbbell', 'bench'],
  bulg_sq:     ['dumbbell', 'bench'],
  pullup:      ['pullup_bar'],
  hang_leg:    ['pullup_bar'],
  dip:         ['dip_bars'],
  ab_wheel:    ['ab_wheel'],
}

/** Matériel requis pour faire l'exo à la maison, ou null si impossible (machine/poulie). */
export function requiredGear(ex: Exercise): Gear[] | null {
  if (ex.needs) return ex.needs
  const override = GEAR_OVERRIDES[ex.id]
  if (override) return override
  switch (ex.equipment) {
    case 'machine':
    case 'cable':      return null
    case 'barbell':    return ['barbell']
    case 'dumbbell':   return ['dumbbell']
    case 'kettlebell': return ['kettlebell']
    case 'band':       return ['band']
    case 'bodyweight': return []
  }
}

export interface EquipmentContext {
  location?: Location
  homeGear?: Gear[]
  machineOnly?: boolean
  /** Charge max d'un haltère à la maison (kg) — au-delà, progression en reps */
  maxDumbbellKg?: number
}

/** L'exo est-il programmable dans ce contexte (salle ou maison + matériel) ? */
// Exos salle remplacés à la maison par une échelle dédiée (négatives → chin-up)
const GYM_ONLY = ['pullup']

export function isAvailable(ex: Exercise, ctx: EquipmentContext): boolean {
  if (ctx.location !== 'home') return !ex.homeOnly
  if (GYM_ONLY.includes(ex.id)) return false
  const needs = requiredGear(ex)
  if (!needs) return false
  const owned = ctx.homeGear ?? []
  return needs.every(g => owned.includes(g))
}

/** Fourchettes maison pour les exos salle au poids du corps (sans lest à la maison). */
export const HOME_REPS_OVERRIDES: Record<string, string> = {
  dip:    '6-15',
}

/** Exo sans charge externe : progression en reps, pas en kg. */
export function isUnloaded(ex: Exercise): boolean {
  return ex.equipment === 'bodyweight' || ex.equipment === 'band'
}
