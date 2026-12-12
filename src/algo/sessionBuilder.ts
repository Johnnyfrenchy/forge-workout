import { SPLITS } from '../data/constants'
import { SESSION_TYPES } from '../data/sessionTypes'
import { pickSplit, effectiveFrequency } from './frequency'
import { sessionVolumeCap } from './volume'
import { pickNextSessionType, hoursSinceGroupTrained, groupsForFocus } from './sessionPicker'
import { buildExercises } from './exerciseSelector'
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
  return { location: settings.location ?? 'gym', homeGear: settings.homeGear ?? [], machineOnly: settings.machineOnly, maxDumbbellKg: settings.homeMaxDumbbellKg }
}

const homeSuffix = (home: boolean) => (home ? t('session.homeSuffix') : '')

/** Séance « repos » : tous les groupes sont en récupération. */
function restSession(split: string): Session {
  return {
    id: `${new Date().toISOString().slice(0, 10)}_rest`,
    date: new Date().toISOString(),
    type: 'rest',
    name: t('session.restName'),
    split,
    muscleGroups: [],
    exercises: [],
    completed: false,
    note: t('session.allRecovering'),
  }
}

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

export function buildNextSession(sessions: Session[], settings: Settings, overrides: SessionOverrides = {}): Session {
  const split = overrides.split || pickSplit(sessions, settings.weeklyTarget, settings)
  const activities = overrides.activities ?? []
  const daysSince = daysSinceLastSession(sessions)
  const ctx = equipmentContext(settings)
  const home = ctx.location === 'home'

  // Bug critique #4 — Maintenance dead-end → propose reprise séance
  if (split === SPLITS.MAINTENANCE) {
    // 5 exos : un par groupe musculaire (4 max) + le finisher gainage, que l'ancien slice(0, 5) coupait
    const full = buildExercises('full', 'hyper', sessions, settings.excludedGroups || [], ctx)
    const seen = new Set<string>()
    const main = full.filter(e => e.group !== 'Core' && !seen.has(e.group) && seen.add(e.group))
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
      restOK: true,
      location: ctx.location,
      ...(overrides.checkIn ? { checkIn: overrides.checkIn } : {}),
      note: t('session.lowFreqNote'),
    }
  }

  const picked = pickNextSessionType(sessions, split, activities)
  if (!picked) return restSession(split)

  // Repos 48 h strict : si aucun type de séance n'est entièrement reposé, on retire
  // les groupes travaillés il y a moins de 48 h au lieu de les reprogrammer.
  const tired = !picked.restOK && settings.strictRest
    ? groupsForFocus(picked.focus).filter(g => hoursSinceGroupTrained(sessions, g, activities) < 48)
    : []
  const volumeCap = sessionVolumeCap(split, effectiveFrequency(sessions, settings.weeklyTarget))
  let exercises = buildExercises(picked.focus, picked.style, sessions, [...(settings.excludedGroups || []), ...tired], ctx, volumeCap, activities)
  if (tired.length && !exercises.some(e => e.group !== 'Core')) return restSession(split)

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

  exercises = applyCheckIn(exercises, overrides.checkIn)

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
  const type = SESSION_TYPES[sessionKey]
  const home = ctx.location === 'home'
  const daysSince = daysSinceLastSession(sessions)
  let exs = buildExercises(type.focus, type.style, sessions, excludedGroups, ctx, undefined, activities)
  exs = applyTrainingRamp(exs, sessions, undefined, availableExercises(ctx))
  if (daysSince > 3) {
    exs = applyRecoveryAdjustment(exs, recovery, daysSince)
  }
  if (useDeload) exs = applyDeloadAdjustment(exs)
  exs = applyCheckIn(exs, checkIn)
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
