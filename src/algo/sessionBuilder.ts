import { SPLITS } from '../data/constants'
import { SESSION_TYPES } from '../data/sessionTypes'
import { pickSplit, effectiveFrequency } from './frequency'
import { sessionVolumeCap } from './volume'
import { pickNextSessionType, hoursSinceGroupTrained } from './sessionPicker'
import { buildExercises, getGroupsForFocus } from './exerciseSelector'
import { daysSinceLastSession, applyRecoveryAdjustment, applyDeloadAdjustment, applyTrainingRamp } from './recovery'
import { shouldProposeDeload } from './deload'
import type { Session, Settings } from '../data/constants'
import type { EquipmentContext } from '../data/gear'
import { availableExercises } from '../data/library'
import { applyCheckIn, estimateMinutes } from './checkIn'
import type { Energy } from './checkIn'

export function equipmentContext(settings: Settings): EquipmentContext {
  return { location: settings.location ?? 'gym', homeGear: settings.homeGear ?? [], machineOnly: settings.machineOnly, maxDumbbellKg: settings.homeMaxDumbbellKg }
}

const HOME_SUFFIX = ' · Maison'

export interface SessionOverrides {
  split?: string
  recovery?: 'good' | 'medium' | 'poor'
  deload?: boolean
  acceptDeload?: boolean
  /** Check-in avant séance : énergie + temps dispo (le lieu passe par settings.location) */
  checkIn?: { energy: Energy; minutes: number | null }
}

export function buildNextSession(sessions: Session[], settings: Settings, overrides: SessionOverrides = {}): Session {
  const split = overrides.split || pickSplit(sessions, settings.weeklyTarget, settings)
  const daysSince = daysSinceLastSession(sessions)
  const ctx = equipmentContext(settings)
  const home = ctx.location === 'home'

  // Bug critique #4 — Maintenance dead-end → propose reprise séance
  if (split === SPLITS.MAINTENANCE) {
    const repriseExs = buildExercises('full', 'hyper', sessions, settings.excludedGroups || [], ctx).slice(0, 5)
    const adjusted = applyCheckIn(applyRecoveryAdjustment(repriseExs, 'medium', daysSince), overrides.checkIn)
    const muscleGroups = [...new Set(adjusted.map(e => e.group))]
    return {
      id: `${new Date().toISOString().slice(0, 10)}_reprise_${Date.now()}`,
      date: new Date().toISOString(),
      type: 'Reprise Full Body' + (home ? HOME_SUFFIX : ''),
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
      note: '⚠ Fréquence <1.5/sem — reprise progressive. Volume allégé, focus technique.',
    }
  }

  const picked = pickNextSessionType(sessions, split)
  if (!picked) {
    return {
      id: `${new Date().toISOString().slice(0, 10)}_rest`,
      date: new Date().toISOString(),
      type: 'rest',
      name: 'Repos',
      split,
      muscleGroups: [],
      exercises: [],
      completed: false,
      note: 'Tous les groupes sont en récupération (<48h). Repos recommandé.',
    } as any
  }

  // Repos 48 h strict : si aucun type de séance n'est entièrement reposé, on retire
  // les groupes travaillés il y a moins de 48 h au lieu de les reprogrammer.
  const tired = !picked.restOK && settings.strictRest
    ? getGroupsForFocus(picked.focus).filter(g => hoursSinceGroupTrained(sessions, g) < 48)
    : []
  const volumeCap = sessionVolumeCap(split, effectiveFrequency(sessions, settings.weeklyTarget))
  let exercises = buildExercises(picked.focus, picked.style, sessions, [...(settings.excludedGroups || []), ...tired], ctx, volumeCap)
  if (tired.length && !exercises.some(e => e.group !== 'Core')) {
    return {
      id: `${new Date().toISOString().slice(0, 10)}_rest`,
      date: new Date().toISOString(),
      type: 'rest',
      name: 'Repos',
      split,
      muscleGroups: [],
      exercises: [],
      completed: false,
      note: 'Tous les groupes sont en récupération (<48h). Repos recommandé.',
    } as any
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

  exercises = applyCheckIn(exercises, overrides.checkIn)

  const muscleGroups = [...new Set(exercises.map(e => e.group))]
  const plannedVolume = exercises.reduce((sum, e) => sum + e.sets, 0)

  return {
    // Date.now() : deux séances du même type le même jour ne doivent pas s'écraser
    id: `${new Date().toISOString().slice(0, 10)}_${picked.key}_${Date.now()}`,
    date: new Date().toISOString(),
    type: picked.name + (home ? HOME_SUFFIX : ''),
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
    note: picked.restOK ? null : tired.length ? `⚠ Récup < 48 h : ${tired.join(', ')} retirés de la séance` : '⚠ Certains groupes <48h de récup',
  }
}

export function buildSessionFromType(
  sessionKey: string,
  sessions: Session[],
  recovery: 'good' | 'medium' | 'poor',
  useDeload: boolean,
  baseSplit: string,
  ctx: EquipmentContext = {},
  excludedGroups: string[] = [],
  checkIn?: SessionOverrides['checkIn'],
): Session {
  const t = SESSION_TYPES[sessionKey]
  const home = ctx.location === 'home'
  const daysSince = daysSinceLastSession(sessions)
  let exs = buildExercises(t.focus, t.style, sessions, excludedGroups, ctx)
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
    type: t.name + (home ? HOME_SUFFIX : ''),
    sessionKey,
    split: t.split,
    focus: t.focus,
    style: t.style,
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
