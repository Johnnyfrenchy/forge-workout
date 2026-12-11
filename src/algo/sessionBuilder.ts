import { SPLITS } from '../data/constants'
import { SESSION_TYPES } from '../data/sessionTypes'
import { pickSplit } from './frequency'
import { pickNextSessionType } from './sessionPicker'
import { buildExercises } from './exerciseSelector'
import { daysSinceLastSession, applyRecoveryAdjustment, applyDeloadAdjustment, applyTrainingRamp } from './recovery'
import { shouldProposeDeload } from './deload'
import type { Session, Settings } from '../data/constants'
import type { EquipmentContext } from '../data/gear'
import { availableExercises } from '../data/library'
import { t } from '../i18n'

export function equipmentContext(settings: Settings): EquipmentContext {
  return { location: settings.location ?? 'gym', homeGear: settings.homeGear ?? [], machineOnly: settings.machineOnly, maxDumbbellKg: settings.homeMaxDumbbellKg }
}

const homeSuffix = (home: boolean) => (home ? t('session.homeSuffix') : '')

export interface SessionOverrides {
  split?: string
  recovery?: 'good' | 'medium' | 'poor'
  deload?: boolean
  acceptDeload?: boolean
}

export function buildNextSession(sessions: Session[], settings: Settings, overrides: SessionOverrides = {}): Session {
  const split = overrides.split || pickSplit(sessions, settings.weeklyTarget, settings)
  const daysSince = daysSinceLastSession(sessions)
  const ctx = equipmentContext(settings)
  const home = ctx.location === 'home'

  // Bug critique #4 — Maintenance dead-end → propose reprise séance
  if (split === SPLITS.MAINTENANCE) {
    const repriseExs = buildExercises('full', 'hyper', sessions, settings.excludedGroups || [], ctx).slice(0, 5)
    const adjusted = applyRecoveryAdjustment(repriseExs, 'medium', daysSince)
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
      note: t('session.lowFreqNote'),
    }
  }

  const picked = pickNextSessionType(sessions, split)
  if (!picked) {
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
    } as any
  }

  let exercises = buildExercises(picked.focus, picked.style, sessions, settings.excludedGroups || [], ctx)

  // ── Post-processors (ordre intentionnel) ──────────────────────────────────
  // 1. applyTrainingRamp    → rampe onboarding (12 premières séances) ou reprise après pause ≥ 14 j
  // 2. applyRecoveryAdjustment → ajuste selon fatigue accumulée
  // 3. applyDeloadAdjustment   → semaines de décharge
  exercises = applyTrainingRamp(exercises, sessions, undefined, availableExercises(ctx))

  const recovery = overrides.recovery || 'good'

  // Bug critique #1 — Reprise progressive (passe daysSince pour réduction poids/volume durée-dépendante)
  if (daysSince > 3) {
    exercises = applyRecoveryAdjustment(exercises, recovery, daysSince)
  }

  if (overrides.deload || (shouldProposeDeload(sessions, settings) && overrides.acceptDeload)) {
    exercises = applyDeloadAdjustment(exercises)
  }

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
    note: picked.restOK ? null : t('session.someRecovering'),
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
): Session {
  const type = SESSION_TYPES[sessionKey]
  const home = ctx.location === 'home'
  const daysSince = daysSinceLastSession(sessions)
  let exs = buildExercises(type.focus, type.style, sessions, excludedGroups, ctx)
  exs = applyTrainingRamp(exs, sessions, undefined, availableExercises(ctx))
  if (daysSince > 3) {
    exs = applyRecoveryAdjustment(exs, recovery, daysSince)
  }
  if (useDeload) exs = applyDeloadAdjustment(exs)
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
    note: null,
  }
}

export function estimateDuration(session: Session): number {
  let total = 0
  for (const ex of session.exercises) {
    total += ex.sets * (ex.restSeconds + 30)
  }
  return Math.round(total / 60)
}
