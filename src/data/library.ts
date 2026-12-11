import { EXERCISES } from './exercises'
import { HOME_EXERCISES } from './homeExercises'
import type { Exercise } from './constants'
import { isAvailable } from './gear'
import type { EquipmentContext } from './gear'

/** Bibliothèque complète : salle + exos spécifiques maison. */
export const ALL_EXERCISES: Exercise[] = [...EXERCISES, ...HOME_EXERCISES]

/** Exos programmables dans ce contexte (salle, ou maison avec le matériel coché). */
export function availableExercises(ctx: EquipmentContext): Exercise[] {
  return ALL_EXERCISES.filter(e => isAvailable(e, ctx))
}
