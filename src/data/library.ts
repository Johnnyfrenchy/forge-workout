import { EXERCISES } from './exercises'
import { HOME_EXERCISES } from './homeExercises'
import type { Exercise } from './constants'

/** Bibliothèque complète : salle + exos spécifiques maison. */
export const ALL_EXERCISES: Exercise[] = [...EXERCISES, ...HOME_EXERCISES]
