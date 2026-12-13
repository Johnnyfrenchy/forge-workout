// Historique : records, 1RM estimé et édition d'une séance passée (logique pure, testée).
import type { Session, LoggedExercise } from '../data/constants'
import { sanitizeSessions, MAX_SANE_KG } from './sanitize'

/** Au-delà, l'estimation du 1RM n'est plus fiable (formules calibrées sur 1-12 reps). */
export const E1RM_MAX_REPS = 12

/** 1RM estimé (Epley) ; null sans charge ou hors 1-12 reps. 1 rep = la charge elle-même. */
export function e1rm(kg: number | null | undefined, reps: number | null | undefined): number | null {
  if (kg == null || reps == null || !(kg > 0) || !(reps >= 1) || reps > E1RM_MAX_REPS) return null
  const r = Math.round(reps)
  const v = r === 1 ? kg : kg * (1 + r / 30)
  return Math.round(v * 10) / 10
}

/** Charge de chaque série, alignée sur `reps` (charge de travail si pas de détail par série). */
export function setWeights(l: LoggedExercise): (number | null)[] {
  const reps = l.reps || []
  if (Array.isArray(l.weights) && l.weights.length === reps.length) return l.weights.map(w => (w > 0 ? w : null))
  return reps.map(() => (l.weight != null && l.weight > 0 ? l.weight : null))
}

/** Tonnage d'un exo (kg × reps, série par série). */
export function logVolume(l: LoggedExercise): number {
  const ws = setWeights(l)
  return (l.reps || []).reduce((sum, r, i) => sum + r * (ws[i] ?? 0), 0)
}

export function sessionVolume(s: Session): number {
  return (s.loggedExercises || []).reduce((sum, l) => sum + logVolume(l), 0)
}

export type RepUnit = 'reps' | 'sec'

/** Unité de l'exo dans cette séance (gainage chronométré → secondes). */
export function logUnit(s: Session, exId: string): RepUnit {
  return s.exercises?.find(e => e.id === exId)?.repUnit === 'sec' ? 'sec' : 'reps'
}

export interface BestSet {
  kg: number | null
  reps: number
  date: string
  sessionId: string
}

export interface ExerciseRecord {
  id: string
  name: string
  group: string
  unit: RepUnit
  /** Meilleur 1RM estimé et la série qui l'a donné */
  bestE1rm: (BestSet & { value: number }) | null
  /** Charge la plus lourde soulevée (avec ses reps) */
  maxWeight: BestSet | null
  /** Plus de reps (ou secondes) sur une série sans charge */
  maxReps: BestSet | null
  /** Meilleur 1RM estimé de chaque séance, du plus ancien au plus récent */
  trend: { date: string; value: number }[]
  lastDate: string
  sessions: number
}

const byDateAsc = (a: Session, b: Session) => new Date(a.date).getTime() - new Date(b.date).getTime()

interface Scan {
  records: ExerciseRecord[]
  /** séance → exos où un record a été battu (pas la 1re fois qu'on fait l'exo) */
  prs: Map<string, Set<string>>
}

function scan(sessions: readonly Session[], now = Date.now()): Scan {
  const done = sanitizeSessions(sessions, now).filter(s => s.completed).sort(byDateAsc)
  const map = new Map<string, ExerciseRecord>()
  const prs = new Map<string, Set<string>>()
  for (const s of done) {
    for (const l of s.loggedExercises || []) {
      const ws = setWeights(l)
      const unit = logUnit(s, l.id)
      let rec = map.get(l.id)
      const first = !rec
      if (!rec) {
        rec = { id: l.id, name: l.name, group: l.group, unit, bestE1rm: null, maxWeight: null, maxReps: null, trend: [], lastDate: s.date, sessions: 0 }
        map.set(l.id, rec)
      }
      rec.name = l.name || rec.name
      rec.group = l.group || rec.group
      rec.unit = unit
      rec.lastDate = s.date
      rec.sessions++
      let beat = false
      let sessBest: number | null = null
      ;(l.reps || []).forEach((reps, i) => {
        if (!(reps > 0)) return
        const kg = ws[i]
        const at = { date: s.date, sessionId: s.id }
        if (kg != null && kg <= MAX_SANE_KG) {
          const v = unit === 'reps' ? e1rm(kg, reps) : null
          if (v != null) {
            sessBest = Math.max(sessBest ?? 0, v)
            if (!rec.bestE1rm || v > rec.bestE1rm.value) {
              if (rec.bestE1rm) beat = true
              rec.bestE1rm = { value: v, kg, reps, ...at }
            }
          }
          if (!rec.maxWeight || kg > (rec.maxWeight.kg ?? 0) || (kg === rec.maxWeight.kg && reps > rec.maxWeight.reps)) {
            rec.maxWeight = { kg, reps, ...at }
          }
        } else {
          if (!rec.maxReps || reps > rec.maxReps.reps) {
            // Sans charge, un record de reps ne compte que si l'exo n'a jamais été chargé
            if (rec.maxReps && !rec.bestE1rm) beat = true
            rec.maxReps = { kg: null, reps, ...at }
          }
        }
      })
      if (sessBest != null) rec.trend.push({ date: s.date, value: sessBest })
      if (beat && !first) {
        const set = prs.get(s.id) ?? new Set<string>()
        set.add(l.id)
        prs.set(s.id, set)
      }
    }
  }
  const records = [...map.values()].sort((a, b) => new Date(b.lastDate).getTime() - new Date(a.lastDate).getTime())
  return { records, prs }
}

/** Records par exo, du plus récemment travaillé au plus ancien. */
export function computeRecords(sessions: readonly Session[], now = Date.now()): ExerciseRecord[] {
  return scan(sessions, now).records
}

/** Exos où un record a été battu, par séance. */
export function sessionPRs(sessions: readonly Session[], now = Date.now()): Map<string, Set<string>> {
  return scan(sessions, now).prs
}

// ── Édition d'une séance passée ─────────────────────────────────────────────

export interface EditSet {
  weight: number | null
  reps: number
}

export interface EditExercise {
  id: string
  sets: EditSet[]
  rpe: number | null
}

export interface SessionEdit {
  /** ISO ; absent = date inchangée */
  date?: string
  note: string
  exercises: EditExercise[]
}

const round = (n: number, step: number) => Math.round(n / step) * step

/** Reconstruit un log à partir des séries saisies (charge de travail = max, charges par série si toutes connues). */
export function rebuildLog(orig: LoggedExercise, edit: EditExercise): LoggedExercise | null {
  const sets = edit.sets
    .filter(s => Number.isFinite(s.reps) && s.reps >= 0 && s.reps <= 1000)
    .map(s => ({
      reps: Math.round(s.reps),
      weight: s.weight != null && Number.isFinite(s.weight) && s.weight > 0 ? Math.min(MAX_SANE_KG, round(s.weight, 0.25)) : null,
    }))
  if (sets.length === 0) return null
  const known = sets.map(s => s.weight).filter((w): w is number => w != null)
  const all = known.length === sets.length
  const rpe = edit.rpe != null && Number.isFinite(edit.rpe) ? Math.min(10, Math.max(1, round(edit.rpe, 0.5))) : null
  const { weights: _old, ...rest } = orig
  void _old
  return {
    ...rest,
    reps: sets.map(s => s.reps),
    weight: known.length ? Math.max(...known) : null,
    ...(all ? { weights: sets.map(s => s.weight as number) } : {}),
    rpe,
  }
}

/** Applique une édition ; les exos absents de l'édition (ou vidés) sont retirés. */
export function applySessionEdit(session: Session, edit: SessionEdit, now = new Date()): Session {
  const byId = new Map((session.loggedExercises || []).map(l => [l.id, l]))
  const logs: LoggedExercise[] = []
  for (const e of edit.exercises) {
    const orig = byId.get(e.id)
    if (!orig) continue
    const l = rebuildLog(orig, e)
    if (l) logs.push(l)
  }
  const date = edit.date && !isNaN(new Date(edit.date).getTime()) ? edit.date : session.date
  const note = edit.note.trim()
  const { sessionNote: _n, ...rest } = session
  void _n
  return {
    ...rest,
    date,
    loggedExercises: logs,
    ...(note ? { sessionNote: note } : {}),
    editedAt: now.toISOString(),
  }
}
