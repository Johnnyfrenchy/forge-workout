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

export const SPLIT_GROUPS = {
  UPPER: ['Chest', 'Back', 'Shoulders', 'Triceps', 'Biceps'],
  LOWER: ['Quads', 'Hamstrings', 'Glutes', 'Calves'],
  PUSH:  ['Chest', 'Shoulders', 'Triceps'],
  PULL:  ['Back', 'Biceps'],
  LEGS:  ['Quads', 'Hamstrings', 'Glutes', 'Calves'],
  FULL:  ['Chest', 'Back', 'Quads', 'Hamstrings', 'Shoulders'],
} as const

// ---- Types ----------------------------------------------------------------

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
}

/** Ressenti signalé sur une variante d'échelle : fait monter / descendre d'un cran */
export type Feel = 'easy' | 'hard'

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
  /** Signal « trop facile / trop dur » sur une variante d'échelle */
  feel?: Feel
}

export interface LoggedExercise {
  id: string
  name: string
  group: string
  /** Charge de travail = max des séries */
  weight: number | null
  reps: number[]
  /** Charge de chaque série, alignée sur `reps` (absent sur les anciens logs ou sans charge) */
  weights?: number[]
  rpe: number | null
  notes: string
  /** Fourchette visée ce jour-là (échelles : décide montée / descente) */
  repsTarget?: string
  /** Signal « trop facile / trop dur » (échelles de variantes) */
  feel?: Feel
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
  /** Dernière modification depuis l'historique */
  editedAt?: string
  loggedExercises?: LoggedExercise[]
  sentiment?: string
  sessionNote?: string
  restOK?: boolean
  location?: Location
  /** Fin du repos en cours (ms epoch) et sa durée totale (s) : le chrono survit au changement d'onglet */
  restEndsAt?: number
  restTotal?: number
  /** Exercice affiché en séance (survit au changement d'onglet) */
  currentExIdx?: number
  /** Réponses du check-in avant séance (énergie, minutes dispo) */
  checkIn?: { energy: Energy; minutes: number | null }
  note?: string | null
  /** Séance de repos proposée (type === 'rest') : libellé affiché */
  name?: string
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
  sound?: { enabled?: boolean } // sonnerie de fin de repos (défaut : activée) ; anciens champs ignorés
}

export interface AppData {
  sessions: Session[]
  settings: Settings | null
  currentSession: Session | null
  /** Séances hors muscu (course, vélo, escalade…) */
  activities?: Activity[]
}
