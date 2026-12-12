import type { ExerciseEntry, Session } from '../data/constants'
import type { Activity } from '../data/sports'
import { activityWeekVolume } from './activities'

// Volume par muscle et par séance (synthèse « programme maison » + Pelland 2026) :
// 6-12 séries dures/muscle/sem ; un polyarticulaire compte 1 série pour le muscle
// principal et 0,5 pour les assistants (comptage fractionnaire).

/** Muscles assistants d'un polyarticulaire, par groupe principal. */
export const ASSISTS: Record<string, readonly string[]> = {
  Chest:      ['Triceps', 'Shoulders'],
  Shoulders:  ['Triceps'],
  Back:       ['Biceps'],
  Quads:      ['Glutes'],
  Hamstrings: ['Glutes'],
  Glutes:     ['Hamstrings'],
}

/** Cible hebdo de séries fractionnaires par muscle (haut de 6-12). */
export const WEEKLY_SETS_TARGET = 12

/** Plafond de séries fractionnaires par muscle et par séance (≈ 12/sem à 2 séances/muscle). */
export const MAX_SETS_PER_MUSCLE_SESSION = 6
const MIN_SETS = 2
/** Dépassement toléré sur un muscle assistant dans une séance */
const ASSIST_OVERFLOW = 2

/** Séries fractionnaires par muscle d'une liste d'exos (gainage exclu). */
export function fractionalVolume(exs: readonly ExerciseEntry[]): Record<string, number> {
  const v: Record<string, number> = {}
  for (const e of exs) {
    if (e.group === 'Core') continue
    v[e.group] = (v[e.group] ?? 0) + e.sets
    if (e.role === 'compound') for (const a of ASSISTS[e.group] ?? []) v[a] = (v[a] ?? 0) + e.sets * 0.5
  }
  return v
}

/**
 * Plafonne le volume d'une séance : chaque exo, dans l'ordre, ne prend que les séries
 * qui restent sous le plafond de son muscle (et de ses assistants pour un poly).
 * Un exo est gardé avec au moins 2 séries s'il reste ≥ 1 série, sinon retiré.
 */
export function capSessionVolume(
  exs: readonly ExerciseEntry[],
  cap = MAX_SETS_PER_MUSCLE_SESSION,
  alreadyThisWeek: Readonly<Record<string, number>> = {},
): ExerciseEntry[] {
  // Budget restant sur 7 jours glissants : une séance ne pousse pas un muscle au-delà de la cible hebdo
  const used: Record<string, number> = {}
  for (const [g, v] of Object.entries(alreadyThisWeek)) used[g] = Math.max(0, v - (WEEKLY_SETS_TARGET - cap))
  const inSession: Record<string, number> = {}
  const out: ExerciseEntry[] = []
  for (const e of exs) {
    if (e.group === 'Core') { out.push(e); continue }
    const remaining = cap - (used[e.group] ?? 0)
    if (remaining < 1) continue
    let sets = Math.max(MIN_SETS, Math.min(e.sets, Math.floor(remaining)))
    if (e.role === 'compound') {
      // Assistants déjà pleins (ex. ischios après SDT + leg curl) : un poly de plus ne les
      // pousse pas au-delà de plafond + 2 séries (crash-test 2026-12)
      // (séries de cette séance seulement : le budget hebdo d'un assistant ne bloque pas le poly)
      for (const a of ASSISTS[e.group] ?? []) sets = Math.min(sets, Math.floor((cap + ASSIST_OVERFLOW - (inSession[a] ?? 0)) / 0.5))
      if (sets < MIN_SETS) continue
    }
    used[e.group] = (used[e.group] ?? 0) + sets
    inSession[e.group] = (inSession[e.group] ?? 0) + sets
    if (e.role === 'compound') for (const a of ASSISTS[e.group] ?? []) {
      used[a] = (used[a] ?? 0) + sets * 0.5
      inSession[a] = (inSession[a] ?? 0) + sets * 0.5
    }
    out.push(sets === e.sets ? e : { ...e, sets })
  }
  return out
}


/**
 * Plafond par séance selon le nombre de fois où chaque muscle revient dans la semaine :
 * Full Body = fréquence, Upper/Lower = fréquence / 2, PPL = fréquence / 3. Borné à 4-6.
 */
export function sessionVolumeCap(split: string, sessionsPerWeek: number): number {
  const divisor = split === 'PPL' ? 3 : split === 'Upper/Lower' ? 2 : 1
  const hits = Math.max(1, sessionsPerWeek / divisor)
  return Math.max(4, Math.min(MAX_SETS_PER_MUSCLE_SESSION, Math.round(WEEKLY_SETS_TARGET / hits)))
}

/** Séries fractionnaires par muscle des séances terminées (+ sports à résistance) sur les 7 derniers jours. */
export function rollingWeekVolume(sessions: readonly Session[], now = Date.now(), activities: readonly Activity[] = []): Record<string, number> {
  const from = now - 7 * 24 * 60 * 60 * 1000 + 60 * 60 * 1000 // 7 j moins 1 h : même créneau la semaine d'avant exclu
  const total: Record<string, number> = { ...activityWeekVolume(activities, now) }
  for (const s of sessions) {
    if (!s.completed || new Date(s.date).getTime() < from) continue
    for (const [g, v] of Object.entries(fractionalVolume(s.exercises || []))) total[g] = (total[g] ?? 0) + v
  }
  return total
}
