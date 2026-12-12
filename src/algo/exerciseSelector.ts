import { ALL_EXERCISES as EXERCISES } from '../data/library'
import { isAvailable, isUnloaded, HOME_REPS_OVERRIDES } from '../data/gear'
import type { EquipmentContext, Location } from '../data/gear'
import { computeProgression } from './progression'
import { restSecondsFor, topOfRange } from './rest'
import { capSessionVolume, rollingWeekVolume } from './volume'
import { groupsForFocus } from './sessionPicker'
import type { Session, ExerciseEntry, LoggedExercise } from '../data/constants'
import type { Activity } from '../data/sports'
import { t } from '../i18n'
import { ladderOf } from '../data/ladders'
import { ladderReps, resolveLadders } from './ladders'
import type { LadderMove } from './ladders'
import { applyVariant } from './fullBodyVariants'
import type { FullVariant } from './fullBodyVariants'

const TIMED_ISOS = ['plank', 'side_plank', 'dead_bug', 'bird_dog', 'pallof', 'h_hollow']

const MAIN_GROUPS_BY_FOCUS: Record<string, string[]> = {
  upper: ['Chest', 'Back', 'Shoulders'],
  lower: ['Quads', 'Hamstrings', 'Glutes'],
  push:  ['Chest', 'Shoulders'],
  pull:  ['Back'],
  legs:  ['Quads', 'Hamstrings', 'Glutes'],
  full:  ['Chest', 'Back', 'Quads'],
}

// Tirage vertical / horizontal : la maison garantit les deux à chaque séance dos
const VERTICAL_PULLS = ['pullup', 'h_band_pullup', 'lat_pull', 'pullover', 'h_chinup', 'h_neg_pullup', 'h_band_pull', 'h_db_pullover']
export function isVerticalPull(id: string): boolean {
  return VERTICAL_PULLS.includes(id)
}

/** Haut du range atteint à toutes les séries avec RPE ≤ 8 (≥ 2 reps en réserve). */
export function toppedRange(lastLog: LoggedExercise | null, repsTarget: string): boolean {
  if (!lastLog || !lastLog.reps || lastLog.reps.length === 0) return false
  const high = topOfRange(repsTarget)
  return lastLog.reps.every(r => r >= high) && (lastLog.rpe ?? 7) <= 8
}

/** Fourchette maison d'un exo sans charge. */
export function homeRepsFor(ex: typeof EXERCISES[0]): string {
  // Cran d'échelle : 8-20 puis cran suivant (au-delà de ~20 reps, on change de variante)
  if (ladderOf(ex.id)) return ladderReps(ex)
  return ex.homeReps ?? HOME_REPS_OVERRIDES[ex.id] ?? HOME_UNLOADED_REPS
}

// Maison, sans charge : la progression se fait en reps jusqu'à ~25, puis variante plus dure
export const HOME_UNLOADED_REPS = '8-25'
// Haut du range quand les haltères sont à leur charge max
export const HOME_CAPPED_HIGH = 20

export function pickRotating(
  pool: typeof EXERCISES,
  group: string,
  sessions: Session[],
  tier: string,
): typeof EXERCISES[0] | null {
  if (pool.length === 0) return null
  if (pool.length === 1) return pool[0]
  // 5 séances les plus récentes : le stockage renvoie les séances du plus récent au plus ancien,
  // donc on trie explicitement au lieu de se fier à l'ordre du tableau.
  const recentSessions = sessions
    .filter(s => s.completed)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5)
  const recentIds = new Set<string>()
  for (const s of recentSessions) {
    for (const ex of (s.exercises || [])) {
      const def = EXERCISES.find(e => e.id === ex.id)
      if (def && def.group === group && def.tier === tier) recentIds.add(ex.id)
    }
  }
  const unused = pool.filter(e => !recentIds.has(e.id))
  return unused.length > 0 ? unused[0] : pool[0]
}

/**
 * Dernier log d'un exo. Avec `location`, ne regarde que les séances de ce lieu :
 * les haltères de la maison et ceux de la salle n'ont pas les mêmes charges,
 * l'historique de l'un ne doit pas fausser la progression de l'autre.
 * Séances sans `location` (historique antérieur au mode Maison) = salle.
 */
export function findLastExerciseLog(sessions: Session[], exerciseId: string, location?: Location): LoggedExercise | null {
  const completed = sessions
    .filter(s => s.completed && (!location || (s.location ?? 'gym') === location))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  for (const s of completed) {
    const ex = (s.loggedExercises || []).find(e => e.id === exerciseId)
    if (ex) return ex
  }
  return null
}

export function buildExerciseEntry(
  exerciseDef: typeof EXERCISES[0],
  style: 'heavy' | 'hyper',
  sessions: Session[],
  focus: string,
  home = false,
  maxDumbbellKg?: number,
): ExerciseEntry {
  // Maison : un exo sans charge externe ne peut pas être travaillé en 5-6 reps
  // → paramètres hyper même les jours Heavy.
  // Variante poids du corps (échelle) programmée en salle : mêmes paramètres qu'à la maison.
  const bwParams = (home || exerciseDef.homeOnly === true) && isUnloaded(exerciseDef)
  if (bwParams && style === 'heavy') style = 'hyper'
  // Historique propre au lieu (haltères maison ≠ salle, dips lestés en salle / PDC à la maison).
  // Gainage et variantes poids du corps : même exécution partout, historique partagé.
  const shared = exerciseDef.group === 'Core' || exerciseDef.homeOnly === true
  const lastLog = findLastExerciseLog(sessions, exerciseDef.id, shared ? undefined : (home ? 'home' : 'gym'))

  let sets: number, repsTarget: string, restSeconds: number, rpeTarget: number, repUnit: 'reps' | 'sec'

  if (exerciseDef.group === 'Core') {
    // Tier core : jamais de paramètres heavy (audit 2026-12) — 2-3 séries,
    // 30-45 s ou 10-15 reps, repos 45 s.
    if (TIMED_ISOS.includes(exerciseDef.id)) {
      sets = 3
      repsTarget = exerciseDef.id === 'plank' ? '30-45' : '20-40'
      restSeconds = 45
      rpeTarget = 8
      repUnit = 'sec'
    } else {
      sets = 3; repsTarget = '10-15'; restSeconds = 45; rpeTarget = 8; repUnit = 'reps'
    }
  } else if (style === 'heavy') {
    if (exerciseDef.tier === 'primary') {
      sets = 4; repsTarget = '5-6'; restSeconds = 180; rpeTarget = 8.5
    } else {
      sets = 4; repsTarget = '6-8'; restSeconds = 150; rpeTarget = 8
    }
    repUnit = 'reps'
  } else {
    if (exerciseDef.tier === 'secondary') {
      sets = 3; repsTarget = '8-12'; restSeconds = 90; rpeTarget = 8
    } else {
      sets = 3
      repsTarget = (focus === 'lower' || focus === 'legs') ? '10-15' : '10-12'
      // Repos par type de mouvement (ex-60 s fixe, trop court sur poly/jambes)
      restSeconds = restSecondsFor({ group: exerciseDef.group, role: exerciseDef.role, repsTarget })
      rpeTarget = 7.5
    }
    repUnit = 'reps'
  }

  if (bwParams && exerciseDef.group !== 'Core') {
    repsTarget = homeRepsFor(exerciseDef)
    // Fourchette maison basse (négatives 3-6) : repos d'un poly lourd, pas celui du 10-12 d'origine
    if (topOfRange(repsTarget) <= 6) restSeconds = Math.max(restSeconds, restSecondsFor({ group: exerciseDef.group, role: exerciseDef.role, repsTarget }))
  }

  const progression = computeProgression(lastLog, repsTarget, sets, exerciseDef.equipment)
  if (progression.repsTarget) repsTarget = progression.repsTarget
  if (isUnloaded(exerciseDef) && lastLog && !lastLog.weight) {
    // Poids du corps / élastique : on progresse en reps puis en difficulté, pas en kg
    progression.suggestedWeight = null
    progression.note = toppedRange(lastLog, repsTarget)
      ? t('prog.unloadedTopped')
      : t('prog.unloadedMore')
  }

  // Maison : plafond de charge des haltères → au plafond, on progresse en reps (jusqu'à 20)
  if (home && maxDumbbellKg && maxDumbbellKg > 0 && exerciseDef.equipment === 'dumbbell') {
    if (lastLog?.weight != null && lastLog.weight >= maxDumbbellKg) {
      repsTarget = `${repsTarget.split('-')[0]}-${HOME_CAPPED_HIGH}`
      progression.suggestedWeight = maxDumbbellKg
      progression.note = toppedRange(lastLog, repsTarget)
        ? t('prog.dbMaxTopped', { kg: maxDumbbellKg, reps: HOME_CAPPED_HIGH })
        : t('prog.dbMaxMore', { kg: maxDumbbellKg })
    } else if (progression.suggestedWeight != null && progression.suggestedWeight > maxDumbbellKg) {
      progression.suggestedWeight = maxDumbbellKg
    }
  }

  return {
    id: exerciseDef.id,
    name: exerciseDef.name,
    group: exerciseDef.group,
    role: exerciseDef.role,
    tier: exerciseDef.tier,
    equipment: exerciseDef.equipment,
    style,
    sets,
    repsTarget,
    repUnit,
    restSeconds,
    rpeTarget,
    suggestedWeight: progression.suggestedWeight,
    progressionNote: progression.note,
    lastSession: lastLog ? {
      weight: lastLog.weight,
      reps: lastLog.reps,
      rpe: lastLog.rpe,
    } : null,
    notes: '',
    ...(exerciseDef.cue ? { cue: exerciseDef.cue } : {}),
  }
}

export function buildExercises(
  focus: string,
  style: 'heavy' | 'hyper',
  sessions: Session[],
  excludedGroups: string[] = [],
  ctx: EquipmentContext = {},
  volumeCap?: number,
  activities: readonly Activity[] = [],
  variant?: FullVariant,
): ExerciseEntry[] {
  const home = ctx.location === 'home'
  const machineOnly = !home && (ctx.machineOnly ?? false)
  // Échelles de variantes : chaque échelle n'apparaît dans le pool que par son cran courant
  // (montée au haut de la fourchette, descente si échec, ou signal trop facile / trop dur).
  const { pool: available, moves } = resolveLadders(EXERCISES.filter(e => isAvailable(e, ctx)), sessions, ctx)
  const groups = groupsForFocus(focus).filter(g => !excludedGroups.includes(g))
  const mainGroups = (MAIN_GROUPS_BY_FOCUS[focus] || []).filter(g => !excludedGroups.includes(g))
  const result: ExerciseEntry[] = []

  for (const group of groups) {
    let pool = available.filter(e => e.group === group)
    if (home) {
      // Maison : privilégier les exos chargés (haltères, KB, barre) avant le poids du corps
      pool = [...pool.filter(e => !isUnloaded(e)), ...pool.filter(e => isUnloaded(e))]
    }
    if (machineOnly) {
      const safe = pool.filter(e => e.equipment !== 'barbell')
      if (safe.length > 0) pool = safe
    }
    if (home) pool = applyVariant(pool, group, variant, focus)
    if (pool.length === 0) continue

    const byTier = (t: string) => pool.filter(e => e.tier === t)

    if (home && group === 'Back') {
      // Maison : un tirage vertical (prioritaire) + un tirage horizontal
      const comp = pool.filter(e => e.role === 'compound')
      const vPool = applyVariant(comp.filter(e => isVerticalPull(e.id)), 'Back-v', variant, focus)
      const hPool = applyVariant(comp.filter(e => !isVerticalPull(e.id)), 'Back-h', variant, focus)
      const v = (pickRotating(vPool, group, sessions, 'primary') ?? pickRotating(vPool, group, sessions, 'secondary'))
      const h = (pickRotating(hPool, group, sessions, 'primary') ?? pickRotating(hPool, group, sessions, 'secondary'))
      // Alternance : si la dernière séance dos a commencé par un tirage vertical, l'horizontal passe devant
      // (la rampe ne garde parfois qu'un exo dos : les deux patrons tournent d'une séance à l'autre).
      const lastBack = sessions.filter(s => s.completed)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .map(s => (s.exercises || []).find(e => e.group === 'Back'))
        .find(Boolean)
      const order = variant ? (variant === 'A' ? [v, h] : [h, v])
        : lastBack && isVerticalPull(lastBack.id) ? [h, v] : [v, h]
      for (const ex of order) if (ex) result.push(buildExerciseEntry(ex, style, sessions, focus, home, ctx.maxDumbbellKg))
      if (!v && !h) {
        const any = (pickRotating(pool, group, sessions, 'accessory'))
        if (any) result.push(buildExerciseEntry(any, style, sessions, focus, home, ctx.maxDumbbellKg))
      }
    } else if (style === 'heavy' || home) {
      // Maison : toujours un polyarticulaire en premier (garantit squat, hinge, poussées H/V)
      const first = pickRotating(byTier('primary'), group, sessions, 'primary')
                 ?? pickRotating(byTier('secondary'), group, sessions, 'secondary')
                 ?? pickRotating(byTier('accessory'), group, sessions, 'accessory')
      const firstPick = first
      if (firstPick) result.push(buildExerciseEntry(firstPick, style, sessions, focus, home, ctx.maxDumbbellKg))

      if (mainGroups.includes(group)) {
        const candidates = [
          ...byTier('secondary').filter(e => e.id !== first?.id && e.id !== firstPick?.id),
          ...byTier('accessory').filter(e => e.id !== first?.id && e.id !== firstPick?.id),
        ]
        if (candidates.length > 0) {
          const second = (pickRotating(candidates, group, sessions, 'secondary'))
          if (second) result.push(buildExerciseEntry(second, style, sessions, focus, home, ctx.maxDumbbellKg))
        }
      }
    } else {
      const secondary = pickRotating(byTier('secondary'), group, sessions, 'secondary')
      const accessory  = pickRotating(byTier('accessory'), group, sessions, 'accessory')
      if (secondary) result.push(buildExerciseEntry(secondary, style, sessions, focus, home, ctx.maxDumbbellKg))
      if (accessory && accessory.id !== secondary?.id) result.push(buildExerciseEntry(accessory, style, sessions, focus, home, ctx.maxDumbbellKg))
      if (!secondary && !accessory) {
        const primary = pickRotating(byTier('primary'), group, sessions, 'primary')
        if (primary) result.push(buildExerciseEntry(primary, style, sessions, focus, home, ctx.maxDumbbellKg))
      }
    }
  }

  const maxExos = focus === 'full' ? 8 : (focus === 'lower' || focus === 'legs') ? 7 : 8
  // Plafond de volume par muscle (comptage fractionnaire), puis nombre d'exos
  const capped = capSessionVolume(result, volumeCap, rollingWeekVolume(sessions, undefined, activities)).slice(0, maxExos)

  // Core finisher
  const corePool = excludedGroups.includes('Core') ? [] : available.filter(e => e.group === 'Core')
  // Tier core unique : rotation sur tout le pool, indépendante du style
  const coreEx = pickRotating(corePool, 'Core', sessions, 'core') ?? corePool[0]
  if (coreEx) capped.push(buildExerciseEntry(coreEx, 'hyper', sessions, focus, home, ctx.maxDumbbellKg))

  return capped.map(e => withLadderNote(e, moves.get(e.id)))
}

/** Note de séance quand l'échelle vient de changer de cran. */
function withLadderNote(e: ExerciseEntry, move: LadderMove | undefined): ExerciseEntry {
  if (!move) return e
  const key = move.dir > 0
    ? (move.reason === 'feel' ? 'ladder.upFeel' : 'ladder.upAuto')
    : (move.reason === 'feel' ? 'ladder.downFeel' : 'ladder.downAuto')
  return { ...e, progressionNote: t(key, { from: move.from }) }
}
