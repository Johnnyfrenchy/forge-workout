import type { SoundSettings } from '../audio/cues'
import type { Gear, Location } from './gear'
import type { Lang } from '../i18n'
import type { LastCheckIn, Energy } from '../algo/checkIn'
import type { Activity } from './sports'

export const STORAGE_KEY = 'forge_workout_v1'

export const SPLITS = {
  UPPER_LOWER: 'Upper/Lower',
  PPL: 'PPL',
  FULL_BODY: 'Full Body',
  MAINTENANCE: 'Maintenance',
} as const

export const MUSCLE_GROUPS = {
  CHEST: 'Chest',
  BACK: 'Back',
  SHOULDERS: 'Shoulders',
  TRICEPS: 'Triceps',
  BICEPS: 'Biceps',
  QUADS: 'Quads',
  HAMSTRINGS: 'Hamstrings',
  GLUTES: 'Glutes',
  CALVES: 'Calves',
  CORE: 'Core',
} as const

export const SPLIT_GROUPS = {
  UPPER: ['Chest', 'Back', 'Shoulders', 'Triceps', 'Biceps'],
  LOWER: ['Quads', 'Hamstrings', 'Glutes', 'Calves'],
  PUSH:  ['Chest', 'Shoulders', 'Triceps'],
  PULL:  ['Back', 'Biceps'],
  LEGS:  ['Quads', 'Hamstrings', 'Glutes', 'Calves'],
  FULL:  ['Chest', 'Back', 'Quads', 'Hamstrings', 'Shoulders'],
} as const

// ---- Types ----------------------------------------------------------------

export type SplitValue = typeof SPLITS[keyof typeof SPLITS]
export type MuscleGroup = typeof MUSCLE_GROUPS[keyof typeof MUSCLE_GROUPS]

export type Equipment = 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bodyweight' | 'kettlebell' | 'band'

export interface Exercise {
  id: string
  name: string
  group: string
  role: 'compound' | 'isolation'
  /** 'core' = gainage/abdos : jamais de paramètres heavy, ni de slot primary */
  tier: 'primary' | 'secondary' | 'accessory' | 'core'
  equipment: Equipment
  /** Matériel requis à la maison (sinon déduit de `equipment`, cf. gear.ts) */
  needs?: Gear[]
  /** Exo réservé au mode Maison */
  homeOnly?: boolean
  /** Fourchette de reps à la maison si l'exo est sans charge (défaut : HOME_UNLOADED_REPS) */
  homeReps?: string
  /** Consigne d'exécution affichée avec l'exo */
  cue?: string
  /** Variante plus dure (id) : remplace l'exo quand le haut du range est atteint */
  harder?: string
}

export interface ActualSet {
  weight: number | null
  reps: number | null
  rpe: number | null
  done: boolean
}

export interface ExerciseEntry extends Exercise {
  style?: 'heavy' | 'hyper'
  sets: number
  repsTarget: string
  repUnit: 'reps' | 'sec'
  restSeconds: number
  rpeTarget: number
  suggestedWeight: number | null
  progressionNote?: string
  lastSession: { weight: number | null; reps: number[]; rpe: number | null } | null
  notes: string
  logged?: boolean
  skipped?: boolean
  swapped?: boolean
  actualSets?: ActualSet[]
  recoveryAdjusted?: boolean
  deloadAdjusted?: boolean
  onboardingAdjusted?: boolean
}

export interface LoggedExercise {
  id: string
  name: string
  group: string
  weight: number | null
  reps: number[]
  rpe: number | null
  notes: string
}

export interface Session {
  id: string
  date: string
  type: string
  sessionKey?: string
  split: string
  focus?: string
  style?: string
  muscleGroups: string[]
  plannedVolume?: number
  exercises: ExerciseEntry[]
  completed: boolean
  completedAt?: string
  loggedExercises?: LoggedExercise[]
  sentiment?: string
  sessionNote?: string
  restOK?: boolean
  location?: Location
  /** Réponses du check-in avant séance (énergie, minutes dispo) */
  checkIn?: { energy: Energy; minutes: number | null }
  note?: string | null
  _docId?: string
}

export interface Settings {
  name?: string
  weeklyTarget: number
  adaptiveDeload: boolean
  strictRest: boolean
  machineOnly?: boolean
  location?: Location        // 'gym' par défaut
  homeGear?: Gear[]          // matériel dispo à la maison
  homeMaxDumbbellKg?: number // charge max d'un haltère à la maison (optionnel)
  createdAt: string
  excludedGroups?: string[]  // Bug modéré #3
  language?: Lang            // absent → langue du navigateur
  lastCheckIn?: LastCheckIn  // dernière réponse au check-in avant séance
  sound?: Partial<SoundSettings> // bips repos / métronome (défauts : DEFAULT_SOUND)
}

export interface AppData {
  sessions: Session[]
  settings: Settings | null
  currentSession: Session | null
  /** Séances hors muscu (course, vélo, escalade…) */
  activities?: Activity[]
}
