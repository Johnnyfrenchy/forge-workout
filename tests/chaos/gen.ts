// Générateurs chaotiques : historiques, réglages, activités, check-ins, données corrompues.
import type { Rng } from './rng'
import type { Session, Settings, LoggedExercise, ExerciseEntry } from '../../src/data/constants'
import { ALL_EXERCISES } from '../../src/data/library'
import { GEAR_LIST } from '../../src/data/gear'
import type { Gear } from '../../src/data/gear'
import { SESSION_TYPES } from '../../src/data/sessionTypes'
import { SPORT_IDS } from '../../src/data/sports'
import type { Activity, Intensity } from '../../src/data/sports'
import { groupsForFocus } from '../../src/algo/sessionPicker'
import type { Energy } from '../../src/algo/checkIn'
import type { Lang } from '../../src/i18n'

export const DAY = 86400000
export const HOUR = 3600000
export const ALL_GROUPS = ['Chest', 'Back', 'Shoulders', 'Triceps', 'Biceps', 'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Core'] as const
export const LANGS: readonly Lang[] = ['fr', 'en', 'pt']
export const TIMEZONES = ['UTC', 'Europe/Paris', 'America/New_York', 'Pacific/Auckland', 'Asia/Kolkata', 'Pacific/Kiritimati', 'Pacific/Pago_Pago']

/** Instants « maintenant » pièges : changements d'heure, nouvel an ISO, minuit. */
export const NOW_CANDIDATES = [
  '2026-03-29T01:30:00Z', // passage à l'heure d'été (Europe)
  '2026-03-08T07:30:00Z', // passage à l'heure d'été (US)
  '2026-10-25T00:59:00Z', // retour à l'heure d'hiver (Europe)
  '2026-11-01T06:30:00Z', // retour à l'heure d'hiver (US)
  '2026-12-31T23:59:59Z',
  '2027-01-01T00:00:01Z', // 2026-W53
  '2026-12-12T01:42:00Z',
  '2026-06-15T12:00:00Z',
  '2028-02-29T23:30:00Z', // bissextile
].map(d => new Date(d).getTime())

const SESSION_KEYS = Object.keys(SESSION_TYPES)

export function randomWeight(rng: Rng): number | null {
  const r = rng.next()
  if (r < 0.15) return null
  if (r < 0.2) return 0
  if (r < 0.23) return -rng.int(1, 100)
  if (r < 0.26) return rng.pick([1e6, 99999, 0.01, 2.6, 1e-9])
  return Math.round(rng.float(2, 200) * 2) / 2
}

export function randomReps(rng: Rng, sets: number): number[] {
  const r = rng.next()
  if (r < 0.05) return []
  if (r < 0.1) return Array.from({ length: sets }, () => rng.pick([0, -2, 500, 1, 99]))
  const base = rng.int(1, 25)
  return Array.from({ length: sets }, () => Math.max(0, base + rng.int(-3, 3)))
}

export function randomRpe(rng: Rng): number | null {
  const r = rng.next()
  if (r < 0.2) return null
  if (r < 0.25) return rng.pick([0, -3, 15, 42, 10, 1, 9.99])
  return Math.round(rng.float(5, 10) * 2) / 2
}

export function randomLog(rng: Rng, id: string, group: string, sets: number): LoggedExercise {
  return {
    id, name: id, group, weight: randomWeight(rng), reps: randomReps(rng, sets), rpe: randomRpe(rng), notes: '',
    ...(rng.bool(0.5) ? { repsTarget: rng.pick(['3-6', '5-6', '8-12', '8-25', '6-15', '10-20', 'abc', '']) } : {}),
    ...(rng.bool(0.25) ? { feel: rng.pick(['easy', 'hard'] as const) } : {}),
  }
}

/** Entrée d'exo minimale mais typée, pour un historique fabriqué. */
function entry(def: typeof ALL_EXERCISES[0], rng: Rng): ExerciseEntry {
  return {
    ...def, sets: rng.int(1, 6), repsTarget: rng.pick(['5-6', '6-8', '8-12', '10-15', '8-25', '30-45']),
    repUnit: 'reps', restSeconds: rng.pick([45, 90, 120, 180]), rpeTarget: rng.pick([6, 7.5, 8, 8.5]),
    suggestedWeight: randomWeight(rng), lastSession: null, notes: '',
  }
}

/**
 * Historique aléatoire : dates à trous (même jour, 6 mois de pause, futur), lieux alternés,
 * exos de la bibliothèque complète (y compris inaccessibles au contexte courant).
 */
export function randomHistory(rng: Rng, now: number): Session[] {
  const n = rng.pick([0, 0, 1, 2, 3, 5, 8, 12, 13, 20, 40, 80])
  const out: Session[] = []
  let t = now - rng.float(0, 3) * DAY
  for (let i = 0; i < n; i++) {
    const gapKind = rng.next()
    const gap = gapKind < 0.15 ? rng.float(0, 6) * HOUR      // même jour
      : gapKind < 0.2 ? rng.float(60, 200) * DAY               // grosse pause
      : gapKind < 0.25 ? rng.float(14, 35) * DAY               // pause moyenne
      : rng.float(0.8, 4) * DAY
    t -= gap
    const key = rng.pick(SESSION_KEYS)
    const type = SESSION_TYPES[key]
    const groups = [...groupsForFocus(type.focus), 'Core']
    const defs = rng.shuffle(ALL_EXERCISES.filter(e => groups.includes(e.group))).slice(0, rng.int(1, 8))
    const exercises = defs.map(d => entry(d, rng))
    const date = rng.bool(0.03) ? now + rng.float(1, 400) * DAY : t // séance « dans le futur » (horloge fausse)
    out.push({
      id: rng.bool(0.05) ? 'dup' : `h${i}_${rng.int(0, 1e9)}`,
      date: new Date(date).toISOString(),
      type: type.name,
      sessionKey: key,
      split: type.split,
      focus: rng.bool(0.1) ? undefined : type.focus,
      style: rng.bool(0.1) ? undefined : type.style,
      muscleGroups: [...new Set(exercises.map(e => e.group))],
      exercises,
      completed: rng.bool(0.92),
      location: rng.pick(['gym', 'home', undefined] as const),
      loggedExercises: rng.bool(0.1) ? undefined : exercises
        .filter(() => rng.bool(0.85)) // exos passés
        .map(e => randomLog(rng, e.id, e.group, e.sets)),
    })
  }
  // Le store renvoie du plus récent au plus ancien… mais pas toujours (Firestore / anciens exports)
  return rng.bool(0.8) ? out : rng.shuffle(out)
}

/** Corruption « réaliste » d'un JSON relu depuis localStorage / Firestore (vieux formats, champs absents). */
export function corrupt(rng: Rng, sessions: Session[]): Session[] {
  return sessions.map(s => {
    if (!rng.bool(0.25)) return s
    const c: Record<string, unknown> = { ...s }
    const kind = rng.int(0, 13)
    switch (kind) {
      case 0: c.date = rng.pick(['', 'garbage', '2026-13-45', undefined, null]); break
      case 1: delete c.muscleGroups; break
      case 2: c.muscleGroups = null; break
      case 3: delete c.exercises; break
      case 4: c.exercises = null; break
      case 5: c.loggedExercises = null; break
      case 6: c.loggedExercises = (s.loggedExercises ?? []).map(l => ({ ...l, reps: rng.pick([null, undefined, [null, 5], ['8', 8]]) })); break
      case 7: c.loggedExercises = (s.loggedExercises ?? []).map(l => ({ ...l, weight: rng.pick(['80', 'abc', undefined, NaN]) })); break
      case 8: c.loggedExercises = (s.loggedExercises ?? []).map(l => ({ ...l, rpe: rng.pick(['8', undefined, NaN, 'facile']) })); break
      case 9: c.style = 'weird'; c.focus = 'zzz'; break
      case 10: c.split = rng.pick(['', 'Bro Split', undefined]); break
      case 11: c.exercises = [...(s.exercises ?? []), { id: 'exo_supprime', name: 'Old', group: 'Forearms', sets: 3 }]; break
      case 12: c.muscleGroups = ['Forearms', 'Neck']; break
      case 13: c.loggedExercises = [{ id: 'ghost' }]; break
    }
    return c as unknown as Session
  })
}

export function randomSettings(rng: Rng, now: number): Settings {
  const s: Settings = {
    weeklyTarget: rng.pick([0, 1, 1.5, 2, 3, 3.5, 4, 4.5, 5, 6, 7, 14, -1]),
    adaptiveDeload: rng.bool(0.8),
    strictRest: rng.bool(0.8),
    createdAt: new Date(now - rng.float(-5, 400) * DAY).toISOString(),
    location: rng.pick(['gym', 'home', undefined] as const),
    homeGear: rng.pick([[], [...GEAR_LIST], rng.subset(GEAR_LIST), ['band'], ['dumbbell'], ['pullup_bar'], undefined] as (Gear[] | undefined)[]),
    machineOnly: rng.bool(0.15),
    homeMaxDumbbellKg: rng.pick([undefined, undefined, 0, 2, 8, 22.5, 50, -4]),
    excludedGroups: rng.pick([undefined, [], rng.subset(ALL_GROUPS, 0.2), rng.subset(ALL_GROUPS, 0.7), [...ALL_GROUPS]]),
    language: rng.pick(LANGS),
  }
  return s
}

export function randomActivities(rng: Rng, now: number): Activity[] {
  const n = rng.pick([0, 0, 0, 1, 2, 5, 15])
  return Array.from({ length: n }, (_, i) => ({
    id: `a${i}`,
    date: new Date(now - rng.float(-2, 10) * DAY).toISOString(), // parfois dans le futur
    sport: rng.pick(SPORT_IDS),
    minutes: rng.pick([0, 5, 30, 60, 90, 240, 600, -10]),
    intensity: rng.pick(['easy', 'moderate', 'hard'] as Intensity[]),
  }))
}

export function randomCheckIn(rng: Rng): { energy: Energy; minutes: number | null } | undefined {
  if (rng.bool(0.3)) return undefined
  return {
    energy: rng.pick(['low', 'ok', 'high'] as Energy[]),
    minutes: rng.pick([null, 30, 45, 60, 10, 5, 0, 1]),
  }
}
