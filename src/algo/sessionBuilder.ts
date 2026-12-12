import { SPLITS } from '../data/constants'
import { SESSION_TYPES } from '../data/sessionTypes'
import { pickSplit, effectiveFrequency } from './frequency'
import { sessionVolumeCap } from './volume'
import { rankSessionTypes, hoursSinceGroupTrained, groupsForFocus } from './sessionPicker'
import type { ScoredSession } from './sessionPicker'
import { sanitizeSessions } from './sanitize'
import { buildExercises } from './exerciseSelector'
import { variantOf } from './fullBodyVariants'
import { daysSinceLastSession, applyRecoveryAdjustment, applyDeloadAdjustment, applyTrainingRamp } from './recovery'
import { shouldProposeDeload } from './deload'
import type { Session, Settings } from '../data/constants'
import type { EquipmentContext } from '../data/gear'
import type { Activity } from '../data/sports'
import { limitingActivity } from './activities'
import { availableExercises } from '../data/library'
import { t } from '../i18n'
import { applyCheckIn, estimateMinutes } from './checkIn'
import type { Energy } from './checkIn'

export function equipmentContext(settings: Settings): EquipmentContext {
  return { location: settings.location ?? 'gym', homeGear: settings.homeGear ?? [], machineOnly: settings.machineOnly, maxDumbbellKg: settings.homeMaxDumbbellKg && settings.homeMaxDumbbellKg > 0 ? settings.homeMaxDumbbellKg : undefined }
}

const homeSuffix = (home: boolean) => (home ? t('session.homeSuffix') : '')

/** Séance « repos » : tous les groupes sont en récupération (ou rien n'est faisable). */
function restSession(split: string, note: string = t('session.allRecovering')): Session {
  return {
    id: `${new Date().toISOString().slice(0, 10)}_rest`,
    date: new Date().toISOString(),
    type: 'rest',
    name: t('session.restName'),
    split,
    muscleGroups: [],
    exercises: [],
    completed: false,
    note,
  }
}

const hasMain = (exs: readonly { group: string }[]) => exs.some(e => e.group !== 'Core')

export interface SessionOverrides {
  split?: string
  recovery?: 'good' | 'medium' | 'poor'
  deload?: boolean
  acceptDeload?: boolean
  /** Check-in avant séance : énergie + temps dispo (le lieu passe par settings.location) */
  checkIn?: { energy: Energy; minutes: number | null }
  /** Activités hors muscu (course, escalade…) : comptent dans la récup 48 h et le volume 7 j */
  activities?: readonly Activity[]
}

export function buildNextSession(rawSessions: Session[], settings: Settings, overrides: SessionOverrides = {}): Session {
  // Historique nettoyé : dates invalides ou futures, champs absents, saisies absurdes
  const sessions = sanitizeSessions(rawSessions)
  const split = overrides.split || pickSplit(sessions, settings.weeklyTarget, settings)
  const activities = overrides.activities ?? []
  const daysSince = daysSinceLastSession(sessions)
  const ctx = equipmentContext(settings)
  const home = ctx.location === 'home'
  const excluded = settings.excludedGroups || []
  const tiredOf = (groups: readonly string[]) => settings.strictRest
    ? groups.filter(g => hoursSinceGroupTrained(sessions, g, activities) < 48)
    : []

  // Bug critique #4 — Maintenance dead-end → propose reprise séance
  if (split === SPLITS.MAINTENANCE) {
    // Repos 48 h strict aussi en reprise (deux séances le même jour à faible fréquence)
    const tired = tiredOf(groupsForFocus('full'))
    // 5 exos : un par groupe musculaire (4 max) + le finisher gainage, que l'ancien slice(0, 5) coupait
    const full = buildExercises('full', 'hyper', sessions, [...excluded, ...tired], ctx, undefined, activities)
    const seen = new Set<string>()
    const main = full.filter(e => e.group !== 'Core' && !seen.has(e.group) && seen.add(e.group))
    if (main.length === 0) return restSession(split, tired.length ? t('session.allRecovering') : hasMainPossible(ctx, excluded) ? t('session.weekVolumeReached') : t('session.nothingPossible'))
    const repriseExs = [...main.slice(0, 4), ...full.filter(e => e.group === 'Core').slice(0, 1)]
    const adjusted = applyCheckIn(applyRecoveryAdjustment(repriseExs, 'medium', daysSince), overrides.checkIn)
    const muscleGroups = [...new Set(adjusted.map(e => e.group))]
    return {
      id: `${new Date().toISOString().slice(0, 10)}_reprise_${Date.now()}`,
      date: new Date().toISOString(),
      type: t('session.comeback') + homeSuffix(home),
      sessionKey: 'FULL_A',
      split: SPLITS.FULL_BODY,
      focus: 'full',
      style: 'hyper',
      muscleGroups,
      plannedVolume: adjusted.reduce((s, e) => s + e.sets, 0),
      exercises: adjusted,
      completed: false,
      restOK: tired.length === 0,
      location: ctx.location,
      ...(overrides.checkIn ? { checkIn: overrides.checkIn } : {}),
      note: tired.length ? `${t('session.lowFreqNote')} ${restNote(tired, groupsForFocus('full'), activities)}` : t('session.lowFreqNote'),
    }
  }

  const volumeCap = sessionVolumeCap(split, effectiveFrequency(sessions, settings.weeklyTarget))

  // Repos 48 h strict : si aucun type de séance n'est entièrement reposé, on retire
  // les groupes travaillés il y a moins de 48 h au lieu de les reprogrammer.
  // Si le meilleur type ne laisse aucun exo (budget hebdo atteint, exclusions, matériel),
  // on essaie le suivant au lieu de proposer une séance réduite au gainage.
  const ranked = rankSessionTypes(sessions, split, activities)
  let picked: ScoredSession | null = null
  let tired: readonly string[] = []
  let exercises: ReturnType<typeof buildExercises> = []
  let anyTired = false
  for (const cand of ranked) {
    const candTired = !cand.restOK ? tiredOf(groupsForFocus(cand.focus)) : []
    const exs = buildExercises(cand.focus, cand.style, sessions, [...excluded, ...candTired], ctx, volumeCap, activities, variantOf(cand.key))
    if (hasMain(exs)) { picked = cand; tired = candTired; exercises = exs; break }
    if (candTired.length) anyTired = true
  }
  if (!picked) {
    if (anyTired) return restSession(split)
    return restSession(split, hasMainPossible(ctx, excluded) ? t('session.weekVolumeReached') : t('session.nothingPossible'))
  }

  // ── Post-processors (ordre intentionnel) ──────────────────────────────────
  // 1. applyTrainingRamp    → rampe onboarding (12 premières séances) ou reprise après pause ≥ 14 j
  // 2. applyRecoveryAdjustment → ajuste selon fatigue accumulée
  // 3. applyDeloadAdjustment   → semaines de décharge
  // 4. applyCheckIn            → énergie du jour puis temps dispo (en dernier : coupe sur le volume final)
  exercises = applyTrainingRamp(exercises, sessions, undefined, availableExercises(ctx))

  const recovery = overrides.recovery || 'good'

  // Bug critique #1 — Reprise progressive (passe daysSince pour réduction poids/volume durée-dépendante)
  if (daysSince > 3) {
    exercises = applyRecoveryAdjustment(exercises, recovery, daysSince)
  }

  if (overrides.deload || (shouldProposeDeload(sessions, settings) && overrides.acceptDeload)) {
    exercises = applyDeloadAdjustment(exercises)
  }

  exercises = capDumbbellLoads(applyCheckIn(exercises, overrides.checkIn), ctx)

  const muscleGroups = [...new Set(exercises.map(e => e.group))]
  const plannedVolume = exercises.reduce((sum, e) => sum + e.sets, 0)

  return {
    // Date.now() : deux séances du même type le même jour ne doivent pas s'écraser
    id: `${new Date().toISOString().slice(0, 10)}_${picked.key}_${Date.now()}`,
    date: new Date().toISOString(),
    type: picked.name + homeSuffix(home),
    sessionKey: picked.key,
    split,
    focus: picked.focus,
    style: picked.style,
    muscleGroups,
    plannedVolume,
    exercises,
    completed: false,
    restOK: picked.restOK,
    location: ctx.location,
    ...(overrides.checkIn ? { checkIn: overrides.checkIn } : {}),
    note: picked.restOK ? null : restNote(tired, groupsForFocus(picked.focus), activities),
  }
}

/** Au moins un exo hors gainage faisable avec ce matériel, hors groupes exclus. */
function hasMainPossible(ctx: EquipmentContext, excluded: readonly string[]): boolean {
  return hasMain(availableExercises(ctx).filter(e => !excluded.includes(e.group)))
}

/** Maison : les ajustements (reprise, deload) ne doivent pas dépasser la charge max des haltères. */
function capDumbbellLoads<T extends { equipment: string; suggestedWeight: number | null }>(exs: T[], ctx: EquipmentContext): T[] {
  const max = ctx.location === 'home' && ctx.maxDumbbellKg && ctx.maxDumbbellKg > 0 ? ctx.maxDumbbellKg : null
  if (max === null) return exs
  return exs.map(e => (e.equipment === 'dumbbell' && e.suggestedWeight != null && e.suggestedWeight > max ? { ...e, suggestedWeight: max } : e))
}

/** Note de récup : cite le sport quand c'est une activité hors muscu qui fatigue encore les groupes. */
function restNote(tired: readonly string[], focusGroups: readonly string[], activities: readonly Activity[]): string {
  const sport = limitingActivity(activities, tired.length ? tired : focusGroups)
  if (sport) {
    const name = t(`sport.${sport.sport}` as const)
    return tired.length ? t('activity.tiredRemoved', { sport: name, groups: tired.join(', ') }) : t('activity.someRecovering', { sport: name })
  }
  return tired.length ? t('session.tiredRemoved', { groups: tired.join(', ') }) : t('session.someRecovering')
}

export function buildSessionFromType(
  sessionKey: string,
  sessions: Session[],
  recovery: 'good' | 'medium' | 'poor',
  useDeload: boolean,
  ctx: EquipmentContext = {},
  excludedGroups: string[] = [],
  checkIn?: SessionOverrides['checkIn'],
  activities: readonly Activity[] = [],
): Session {
  sessions = sanitizeSessions(sessions)
  const type = SESSION_TYPES[sessionKey]
  const home = ctx.location === 'home'
  const daysSince = daysSinceLastSession(sessions)
  let exs = buildExercises(type.focus, type.style, sessions, excludedGroups, ctx, undefined, activities, variantOf(sessionKey))
  exs = applyTrainingRamp(exs, sessions, undefined, availableExercises(ctx))
  if (daysSince > 3) {
    exs = applyRecoveryAdjustment(exs, recovery, daysSince)
  }
  if (useDeload) exs = applyDeloadAdjustment(exs)
  exs = capDumbbellLoads(applyCheckIn(exs, checkIn), ctx)
  const muscleGroups = [...new Set(exs.map(e => e.group))]
  return {
    id: `${new Date().toISOString().slice(0, 10)}_${sessionKey}_${Date.now()}`,
    date: new Date().toISOString(),
    type: type.name + homeSuffix(home),
    sessionKey,
    split: type.split,
    focus: type.focus,
    style: type.style,
    muscleGroups,
    plannedVolume: exs.reduce((s, e) => s + e.sets, 0),
    exercises: exs,
    completed: false,
    restOK: true,
    location: ctx.location ?? 'gym',
    ...(checkIn ? { checkIn } : {}),
    note: null,
  }
}

export function estimateDuration(session: Session): number {
  return estimateMinutes(session.exercises)
}
