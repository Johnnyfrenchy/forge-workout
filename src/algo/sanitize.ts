// Nettoyage défensif de l'historique avant l'algo (crash-test 2026-12) :
// données relues depuis localStorage / Firestore (vieux formats, champs absents),
// saisies absurdes (charge négative, RPE 42) et horloge fausse (séance datée dans le futur).
import type { Session, LoggedExercise, ExerciseEntry } from '../data/constants'

/** Au-delà, une charge loggée est une faute de frappe (record du monde au soulevé de terre ≈ 500 kg). */
export const MAX_SANE_KG = 500
/** Tolérance d'horloge : une séance datée plus loin dans le futur est ignorée par l'algo. */
const FUTURE_TOLERANCE_MS = 60 * 60 * 1000

const num = (v: unknown): number | null => {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v
  return typeof n === 'number' && Number.isFinite(n) ? n : null
}

function sanitizeLog(l: unknown): LoggedExercise | null {
  if (!l || typeof l !== 'object') return null
  const o = l as Record<string, unknown>
  if (typeof o.id !== 'string') return null
  const w = num(o.weight)
  const rpe = num(o.rpe)
  const reps = Array.isArray(o.reps)
    ? o.reps.map(num).filter((r): r is number => r !== null && r >= 0 && r <= 1000).map(Math.round)
    : []
  // Charges par série : gardées seulement si alignées sur les reps et toutes plausibles
  const ws = Array.isArray(o.weights) && Array.isArray(o.reps) && o.weights.length === o.reps.length && reps.length === o.reps.length
    ? o.weights.map(num)
    : null
  const weights = ws && ws.length > 0 && ws.every((x): x is number => x !== null && x > 0 && x <= MAX_SANE_KG) ? ws as number[] : null
  return {
    id: o.id,
    name: typeof o.name === 'string' ? o.name : o.id,
    group: typeof o.group === 'string' ? o.group : '',
    weight: w !== null && w > 0 && w <= MAX_SANE_KG ? w : null,
    reps,
    ...(weights ? { weights } : {}),
    rpe: rpe !== null && rpe >= 1 ? Math.min(10, rpe) : null,
    notes: typeof o.notes === 'string' ? o.notes : '',
    ...(typeof o.repsTarget === 'string' ? { repsTarget: o.repsTarget } : {}),
    ...(o.feel === 'easy' || o.feel === 'hard' ? { feel: o.feel } : {}),
  }
}

const isEntry = (e: unknown): e is ExerciseEntry =>
  !!e && typeof e === 'object' && typeof (e as ExerciseEntry).id === 'string' && typeof (e as ExerciseEntry).group === 'string'

/**
 * Séances exploitables par l'algo : date valide et pas dans le futur, tableaux présents,
 * logs aux valeurs plausibles (charge ≤ 0 ou > 500 kg → inconnue, RPE ramené à 1-10).
 * `muscleGroups` est complété par les groupes des exos.
 */
export function sanitizeSessions(sessions: readonly unknown[] | null | undefined, now = Date.now()): Session[] {
  if (!Array.isArray(sessions)) return []
  const out: Session[] = []
  for (const raw of sessions) {
    if (!raw || typeof raw !== 'object') continue
    const s = raw as Session
    const t = new Date(s.date as unknown as string).getTime()
    if (!Number.isFinite(t) || t > now + FUTURE_TOLERANCE_MS) continue
    const exercises = Array.isArray(s.exercises) ? s.exercises.filter(isEntry).map(e => ({ ...e, sets: Number.isFinite(e.sets) ? e.sets : 0 })) : []
    // Groupes travaillés = groupes déclarés ∪ groupes des exos (champ absent ou abîmé → repos 48 h quand même)
    const declared = Array.isArray(s.muscleGroups) ? s.muscleGroups.filter((g): g is string => typeof g === 'string') : []
    const muscleGroups = [...new Set([...declared, ...exercises.map(e => e.group)])]
    const loggedExercises = Array.isArray(s.loggedExercises)
      ? s.loggedExercises.map(sanitizeLog).filter((l): l is LoggedExercise => l !== null)
      : undefined
    out.push({ ...s, completed: s.completed === true, exercises, muscleGroups, ...(loggedExercises ? { loggedExercises } : { loggedExercises: undefined }) })
  }
  return out
}
