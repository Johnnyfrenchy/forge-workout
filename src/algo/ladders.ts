import { ALL_EXERCISES } from '../data/library'
import { isAvailable, HOME_REPS_OVERRIDES } from '../data/gear'
import type { EquipmentContext } from '../data/gear'
import { LADDERS, ladderOf, LADDER_REPS } from '../data/ladders'
import type { Ladder } from '../data/ladders'
import type { Exercise, Feel, LoggedExercise, Session } from '../data/constants'
import { topOfRange } from './rest'

/** Mouvement d'échelle appliqué à cette séance (pour la note affichée). */
export interface LadderMove {
  dir: 1 | -1
  reason: 'feel' | 'auto'
  /** Nom du cran précédent */
  from: string
}

const def = (id: string): Exercise | undefined => ALL_EXERCISES.find(e => e.id === id)

/**
 * Cran utilisable dans ce contexte. Salle : tout le matériel d'échelle est là
 * (barre, élastiques, banc) → les variantes poids du corps servent à redescendre.
 */
export function stepUsable(ex: Exercise, ctx: EquipmentContext): boolean {
  return ctx.location === 'home' ? isAvailable(ex, ctx) : true
}

/** Fourchette visée d'un cran sans charge. */
export function ladderReps(ex: Exercise): string {
  return ex.homeReps ?? HOME_REPS_OVERRIDES[ex.id] ?? LADDER_REPS
}

const lowOf = (range: string): number => Number(range.split('-')[0])
const avg = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length

interface StepLog { id: string; log: LoggedExercise }

/** Logs des crans de l'échelle, du plus récent au plus ancien (lieu d'abord, sinon tous lieux). */
function ladderLogs(ladder: Ladder, sessions: Session[], ctx: EquipmentContext): StepLog[] {
  const loc = ctx.location ?? 'gym'
  const collect = (sameLoc: boolean): StepLog[] => {
    const out: StepLog[] = []
    const sorted = sessions
      .filter(s => s.completed && (!sameLoc || (s.location ?? 'gym') === loc))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    for (const s of sorted) {
      for (const l of s.loggedExercises ?? []) {
        if (ladder.steps.includes(l.id) && l.reps?.length) out.push({ id: l.id, log: l })
      }
    }
    return out
  }
  const here = collect(true)
  return here.length > 0 ? here : collect(false)
}

/**
 * Décision sur le dernier log d'un cran : +1, -1 ou 0.
 * - signal utilisateur (trop facile / trop dur) : prioritaire ;
 * - exo salle lesté (charge > 0) : la progression se fait en kg, pas de changement auto ;
 * - haut de la fourchette à toutes les séries, RPE ≤ 8 → +1 ;
 * - moyenne sous le bas de la fourchette deux séances de suite sur ce cran → -1
 *   (une seule mauvaise séance peut venir de la forme du jour).
 */
export function ladderDecision(logs: StepLog[]): -1 | 0 | 1 {
  const last = logs[0]
  if (!last) return 0
  const { log } = last
  if (log.feel === 'easy') return 1
  if (log.feel === 'hard') return -1
  const ex = def(last.id)
  // Exo salle lesté (tractions lestées) : la progression se fait en kg
  if (!ex?.homeOnly && log.weight != null && log.weight > 0) return 0
  // Log antérieur aux échelles sans fourchette enregistrée : on ne la devine que pour
  // les variantes poids du corps (fourchette fixe) ; un exo salle (5-6 ou 8-12) reste en place.
  if (!log.repsTarget && !ex?.homeOnly) return 0
  const range = log.repsTarget ?? (ex ? ladderReps(ex) : LADDER_REPS)
  const high = topOfRange(range)
  if (log.reps.every(r => r >= high) && (log.rpe ?? 7) <= 8) return 1
  const low = lowOf(range)
  const prev = logs[1]
  if (prev && prev.id === last.id && avg(log.reps) < low && avg(prev.log.reps) < (lowOf(prev.log.repsTarget ?? range))) return -1
  return 0
}

/**
 * Cran à programmer pour une échelle.
 * `anchor` = membre de l'échelle retenu par le pool (salle : l'exo de la bibliothèque salle).
 */
export function currentStep(
  ladder: Ladder,
  anchor: Exercise,
  sessions: Session[],
  ctx: EquipmentContext,
): { ex: Exercise; move: LadderMove | null } {
  const steps = ladder.steps.map(def)
  const usable = (i: number) => { const e = steps[i]; return !!e && stepUsable(e, ctx) }
  const idx = ladder.steps.map((_, i) => i).filter(usable)
  if (idx.length === 0) return { ex: anchor, move: null }
  const at = (i: number) => steps[i] as Exercise
  const atOrBelow = (i: number) => [...idx].reverse().find(j => j <= i)
  const atOrAbove = (i: number) => idx.find(j => j >= i)

  const logs = ladderLogs(ladder, sessions, ctx)
  if (logs.length === 0) {
    if (ctx.location !== 'home') return { ex: anchor, move: null }
    return { ex: at(atOrAbove(ladder.entry) ?? idx[idx.length - 1]), move: null }
  }

  const cur = ladder.steps.indexOf(logs[0].id)
  const dir = ladderDecision(logs)
  let target: number
  if (dir > 0) target = atOrAbove(cur + 1) ?? atOrBelow(cur) ?? idx[0]
  else if (dir < 0) target = atOrBelow(cur - 1) ?? idx[0]
  else target = atOrBelow(cur) ?? idx[0]

  const move: LadderMove | null = dir !== 0 && target !== cur
    ? { dir, reason: logs[0].log.feel ? 'feel' : 'auto', from: at(cur)?.name ?? logs[0].log.name }
    : null
  return { ex: at(target), move }
}

/**
 * Remplace, dans le pool, les membres de chaque échelle par le cran courant
 * (à la place du premier membre rencontré, pour garder l'ordre de priorité).
 */
export function resolveLadders(
  pool: Exercise[],
  sessions: Session[],
  ctx: EquipmentContext,
): { pool: Exercise[]; moves: Map<string, LadderMove> } {
  const moves = new Map<string, LadderMove>()
  const chosen = new Map<string, Exercise>()
  for (const l of LADDERS) {
    const members = pool.filter(e => l.steps.includes(e.id))
    if (members.length === 0) continue
    const anchor = members.reduce((a, b) => (l.steps.indexOf(b.id) > l.steps.indexOf(a.id) ? b : a))
    const { ex, move } = currentStep(l, anchor, sessions, ctx)
    chosen.set(l.id, ex)
    if (move) moves.set(ex.id, move)
  }
  const out: Exercise[] = []
  const emitted = new Set<string>()
  for (const e of pool) {
    const l = ladderOf(e.id)
    if (!l || !chosen.has(l.id)) { out.push(e); continue }
    if (emitted.has(l.id)) continue
    emitted.add(l.id)
    out.push(chosen.get(l.id) as Exercise)
  }
  return { pool: out, moves }
}

/** Crans voisins utilisables (pour le signal « trop facile / trop dur » en séance). */
export function ladderNeighbors(id: string, ctx: EquipmentContext): { easier: Exercise | null; harder: Exercise | null; pos: number; total: number } | null {
  const l = ladderOf(id)
  if (!l) return null
  const usable = l.steps.map(def).filter((e): e is Exercise => !!e && (e.id === id || stepUsable(e, ctx)))
  const i = usable.findIndex(e => e.id === id)
  if (i < 0) return null
  return { easier: usable[i - 1] ?? null, harder: usable[i + 1] ?? null, pos: i + 1, total: usable.length }
}

export type { Feel }
