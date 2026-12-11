import type { Session, ExerciseEntry, Exercise } from '../data/constants'
import { EXERCISES } from '../data/exercises'
import { restSecondsFor } from './rest'
import { buildExerciseEntry } from './exerciseSelector'

export function daysSinceLastSession(sessions: Session[]): number {
  const completed = sessions.filter(s => s.completed)
  if (completed.length === 0) return Infinity
  const last = completed.reduce((acc, s) => {
    const t = new Date(s.date).getTime()
    return t > acc ? t : acc
  }, 0)
  return (Date.now() - last) / (24 * 60 * 60 * 1000)
}

export type RecoveryStatus = 'good' | 'medium' | 'poor'

/**
 * Bug critique #1 — Reprise progressive
 *
 * Rules (cumulative — duration overrides status when stricter):
 *   3–7 days  : honour user's recovery choice (good/medium/poor), no weight change
 *   7–21 days : min vol ×0.8, weight suggestion ×0.85 regardless of status
 *   >21 days  : vol ×0.6, weight suggestion ×0.60 (treat as fresh start)
 */
export function applyRecoveryAdjustment(
  exercises: ExerciseEntry[],
  recoveryStatus: RecoveryStatus,
  daysSince = 0,
): ExerciseEntry[] {
  // No previous sessions at all — new user, skip duration-based adjustment
  if (!isFinite(daysSince)) return exercises

  const statusVolMult = recoveryStatus === 'poor' ? 0.7 : recoveryStatus === 'medium' ? 0.8 : 1.0

  // Duration-based overrides (stricter than status when applicable)
  const durationVolMult = daysSince > 21 ? 0.6 : daysSince > 7 ? 0.8 : 1.0
  const weightMult      = daysSince > 21 ? 0.6 : daysSince > 7 ? 0.85 : 1.0

  const volMult = Math.min(statusVolMult, durationVolMult)

  // No change for good recovery within a week
  if (volMult === 1.0 && weightMult === 1.0) return exercises

  const durationNote =
    daysSince > 21
      ? `⚠ Reprise après ${Math.round(daysSince)}j — poids -40%`
      : daysSince > 7
        ? `↓ Reprise après ${Math.round(daysSince)}j — poids -15%`
        : ''

  return exercises.map(ex => {
    const newWeight =
      ex.suggestedWeight && weightMult < 1
        ? Math.round((ex.suggestedWeight * weightMult) / 2.5) * 2.5
        : ex.suggestedWeight

    return {
      ...ex,
      sets: Math.max(2, Math.round(ex.sets * volMult)),
      suggestedWeight: newWeight,
      progressionNote: durationNote || ex.progressionNote,
      recoveryAdjusted: true,
    }
  })
}

// ─────────────────────────────────────────────────────────────────────────────
//  ONBOARDING RAMP
//  Post-processor scientifique pour les N premières séances.
//  Sources : ACSM 2009/2026, Israetel/RP MEV, Helms 2016, Rhea 2003, Schoenfeld.
// ─────────────────────────────────────────────────────────────────────────────

const ONBOARDING_TOTAL = 12
const PHASE_SIZE = 3

type RampTier = 'primary' | 'secondary'

/** Max sets autorisés par phase et par tier.
 *  Phase 0 = séances 1-3 | Phase 3 = séances 10-12 */
const MAX_SETS_BY_PHASE: Record<RampTier, readonly number[]> = {
  primary:   [2, 2, 3, 4],
  secondary: [2, 2, 3, 3],
}

/** Audit 2026-12 : nb max d'exos (hors finisher core) et de sets totaux par phase. */
const MAX_EXOS_BY_PHASE: readonly number[] = [4, 4, 5, Infinity]
const MAX_TOTAL_SETS_BY_PHASE: readonly number[] = [8, 10, 14, Infinity]
/** Finisher core en phases 0-1 : 1 exo, 2 séries. */
const FINISHER_SETS_EARLY = 2

/** Réduction RPE par phase (Helms 2016 — débutant RPE peu fiable) */
const RPE_REDUCTION_BY_PHASE: readonly number[] = [2.5, 2.0, 1.0, 0.5]

/** Floor RPE = 5.5 "comfortably hard" (ACSM) */
const RPE_FLOOR = 5.5

/** Overrides reps heavy en phases 0-1 (Rhea 2003 : ~60% 1RM optimal débutant) */
const HEAVY_REPS_OVERRIDE: Record<string, string> = {
  '5-6': '8-10',
  '6-8': '8-12',
}

const PHASE_LABELS: readonly string[] = [
  'volume allégé — technique prioritaire',
  'montée progressive',
  'approche du volume cible',
  'paramètres quasi-nominaux',
]

/** Reprise après pause (audit 2026-12) : ≥ 14 j → phase 2, ≥ 28 j → phase 1, pendant 2 séances. */
const RETURN_GAP_DAYS = 14
const RETURN_LONG_GAP_DAYS = 28
const RETURN_RAMP_SESSIONS = 2
const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Sélectionne au plus `n` exos : `compoundQuota` polyarticulaires puis isolations,
 * en privilégiant des groupes différents. Retourne les index retenus, triés.
 */
const PATTERN_GROUPS: ReadonlySet<string> = new Set(['Chest', 'Back', 'Shoulders', 'Quads', 'Hamstrings', 'Glutes'])

function selectForPhase(
  exs: ExerciseEntry[],
  n: number,
  compoundQuota: number,
  recentGroups: ReadonlySet<string> = new Set(),
): number[] {
  if (exs.length <= n) return exs.map((_, i) => i)
  const picked = new Set<number>()
  const usedGroups = new Set<string>()

  const take = (filter: (e: ExerciseEntry) => boolean, quota: number) => {
    let count = 0
    for (const diverse of [true, false]) {
      exs.forEach((e, i) => {
        if (count >= quota || picked.size >= n || picked.has(i) || !filter(e)) return
        if (diverse && usedGroups.has(e.group)) return
        picked.add(i); usedGroups.add(e.group); count++
      })
    }
  }

  take(e => e.role === 'compound', compoundQuota)
  // Couvrir un maximum de groupes avant d'en doubler un : groupes absents de la séance
  // précédente d'abord (alternance A/B). Groupes « patrons » (squat, hinge, poussées,
  // tirages) → polyarticulaire ; bras/mollets → isolation.
  const groupOrder = [...new Set(exs.map(e => e.group))]
    .filter(g => !usedGroups.has(g))
    .sort((a, b) => Number(recentGroups.has(a)) - Number(recentGroups.has(b)))
  for (const g of groupOrder) {
    if (picked.size >= n) break
    const inGroup = exs.map((e, i) => ({ e, i })).filter(({ e, i }) => e.group === g && !picked.has(i))
    const wantCompound = PATTERN_GROUPS.has(g)
    const best = inGroup.find(({ e }) => (e.role === 'compound') === wantCompound) ?? inGroup[0]
    if (best) { picked.add(best.i); usedGroups.add(g) }
  }
  take(e => e.role !== 'compound', n - picked.size)
  take(() => true, n - picked.size) // complète si un type manque
  return [...picked].sort((a, b) => a - b)
}

/** Réduit les sets en partant de la fin jusqu'à respecter le plafond (min 2 par exo). */
function capTotalSets(exs: ExerciseEntry[], maxTotal: number): ExerciseEntry[] {
  const out = exs.map(e => ({ ...e }))
  let total = out.reduce((s, e) => s + e.sets, 0)
  for (let i = out.length - 1; total > maxTotal; i = i <= 0 ? out.length - 1 : i - 1) {
    if (out.every(e => e.sets <= 2)) break
    if (out[i].sets > 2) { out[i].sets--; total-- }
  }
  return out
}

/**
 * Applique les paramètres d'une phase de rampe (0-3) : nb d'exos, sets, RPE, reps
 * et repos recalculés par type de mouvement quand les reps changent.
 */
export function applyRampPhase(
  exercises: ExerciseEntry[],
  phase: number,
  header: string,
  recentGroups: ReadonlySet<string> = new Set(),
): ExerciseEntry[] {
  const p = Math.max(0, Math.min(3, phase))
  const rpeReduction = RPE_REDUCTION_BY_PHASE[p]
  const phaseLabel   = PHASE_LABELS[p]

  const adjust = (ex: ExerciseEntry): ExerciseEntry => {
    const tier: RampTier = ex.tier === 'primary' ? 'primary' : 'secondary'
    const maxSets      = MAX_SETS_BY_PHASE[tier][p]
    const adjustedSets = Math.min(ex.sets, maxSets)
    const adjustedRpe  = Math.max(RPE_FLOOR, ex.rpeTarget - rpeReduction)

    const adjustedReps =
      ex.style === 'heavy' && p <= 1
        ? (HEAVY_REPS_OVERRIDE[ex.repsTarget] ?? ex.repsTarget)
        : ex.repsTarget

    // Audit 2026-12 : si la rampe change les reps, le repos suit le type de mouvement
    // (ex. squat 8-10 → 120 s au lieu des 180 s heavy).
    const adjustedRest = adjustedReps !== ex.repsTarget
      ? restSecondsFor({ group: ex.group, role: ex.role, repsTarget: adjustedReps })
      : ex.restSeconds

    return {
      ...ex,
      sets: adjustedSets,
      rpeTarget: adjustedRpe,
      repsTarget: adjustedReps,
      restSeconds: adjustedRest,
      onboardingAdjusted: true,
    }
  }

  // Note écrite APRÈS tous les plafonds (sets max, sets totaux, finisher) pour afficher les vrais chiffres
  const withNote = (orig: ExerciseEntry, final: ExerciseEntry): ExerciseEntry => {
    const rpeDiff = (orig.rpeTarget - final.rpeTarget).toFixed(1)
    const setNote = final.sets < orig.sets ? ` · ${final.sets} sets au lieu de ${orig.sets}` : ''
    const repNote = final.repsTarget !== orig.repsTarget ? ` · ${final.repsTarget} reps` : ''
    return {
      ...final,
      progressionNote: `${header} · Phase ${p + 1}/4 — ${phaseLabel} (RPE -${rpeDiff}${setNote}${repNote})`,
    }
  }

  // Travail sur les index pour conserver l'ordre d'origine (finisher en dernier)
  const indexed  = exercises.map((ex, i) => ({ ex, i }))
  const main     = indexed.filter(({ ex }) => ex.group !== 'Core')
  const finisher = indexed.filter(({ ex }) => ex.group === 'Core')

  const maxExos = MAX_EXOS_BY_PHASE[p]
  const selected = isFinite(maxExos)
    ? selectForPhase(main.map(m => m.ex), maxExos, Math.ceil(maxExos / 2), recentGroups).map(k => main[k])
    : main
  const mainSets = capTotalSets(selected.map(m => adjust(m.ex)), MAX_TOTAL_SETS_BY_PHASE[p])
  const mainOut  = selected.map((m, k) => ({ i: m.i, ex: withNote(m.ex, mainSets[k]) }))

  const finisherOut = (p <= 1 ? finisher.slice(0, 1) : finisher).map(({ ex, i }) => {
    const adj = adjust(ex)
    return { i, ex: withNote(ex, p <= 1 ? { ...adj, sets: Math.min(adj.sets, FINISHER_SETS_EARLY) } : adj) }
  })

  return [...mainOut, ...finisherOut].sort((a, b) => a.i - b.i).map(o => o.ex)
}

/**
 * Adapte volume/RPE/reps des premières séances pour un débutant.
 * À appeler AVANT applyRecoveryAdjustment dans la chaîne de post-processing.
 */
export function applyOnboardingRamp(
  exercises: ExerciseEntry[],
  completedCount: number,
  recentGroups: ReadonlySet<string> = new Set(),
): ExerciseEntry[] {
  if (completedCount >= ONBOARDING_TOTAL) return exercises
  const phase = Math.min(Math.floor(completedCount / PHASE_SIZE), 3)
  return applyRampPhase(exercises, phase, `↗ Séance ${completedCount + 1}/${ONBOARDING_TOTAL}`, recentGroups)
}

/**
 * Phase de rampe imposée par une reprise après pause, ou null.
 * Pause ≥ 28 j → phase 1 ; ≥ 14 j → phase 2 ; pendant les 2 séances qui suivent la pause.
 */
export function getReturnRampPhase(sessions: Session[], now = Date.now()): number | null {
  const times = sessions
    .filter(s => s.completed)
    .map(s => new Date(s.date).getTime())
    .sort((a, b) => a - b)
  if (times.length === 0) return null

  const points = [...times, now]
  let sessionsSincePause = 0
  for (let i = points.length - 1; i > 0 && sessionsSincePause < RETURN_RAMP_SESSIONS; i--) {
    const gapDays = (points[i] - points[i - 1]) / DAY_MS
    if (gapDays >= RETURN_GAP_DAYS) return gapDays >= RETURN_LONG_GAP_DAYS ? 1 : 2
    sessionsSincePause++
  }
  return null
}

/**
 * Variantes lestées déconseillées en phases 1-2 de rampe (technique + charge additionnelle) :
 * remplacées par la première alternative disponible, sans charge ou guidée.
 */
const RAMP_SUBSTITUTES: Record<string, readonly string[]> = {
  // Salle d'abord ; à la maison le pool ne contient que l'accessible → alternatives sans machine
  pullup: ['lat_pull', 'cable_row', 'tbar_row', 'h_neg_pullup', 'h_band_pull', 'h_db_row', 'h_inv_row'],
  dip:    ['chest_press_m', 'db_bench', 'incl_db', 'h_db_floor', 'h_pushup', 'h_knee_pushup'],
}

export function applyRampSubstitutions(
  exercises: ExerciseEntry[],
  phase: number,
  sessions: Session[],
  pool: readonly Exercise[] = EXERCISES,
): ExerciseEntry[] {
  if (phase > 1) return exercises
  const used = new Set(exercises.map(e => e.id))
  return exercises.map(ex => {
    const alts = RAMP_SUBSTITUTES[ex.id]
    if (!alts) return ex
    const def = alts.map(id => pool.find(e => e.id === id)).find(e => e && !used.has(e.id))
    if (!def) return ex
    used.add(def.id)
    return buildExerciseEntry(def, ex.style ?? 'hyper', sessions, 'upper', def.homeOnly === true)
  })
}

/**
 * Rampe complète : onboarding (12 premières séances) + reprise après pause.
 * Si les deux s'appliquent, la phase la plus prudente l'emporte.
 */
export function applyTrainingRamp(
  exercises: ExerciseEntry[],
  sessions: Session[],
  now = Date.now(),
  pool: readonly Exercise[] = EXERCISES,
): ExerciseEntry[] {
  const completedCount = sessions.filter(s => s.completed).length
  const onboardingPhase = getOnboardingPhase(completedCount)
  const returnPhase = getReturnRampPhase(sessions, now)
  // Groupes travaillés à la dernière séance : la rampe privilégie les autres (alternance A/B)
  const last = sessions.filter(s => s.completed)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0]
  const recentGroups = new Set((last?.exercises ?? []).map(e => e.group))

  if (returnPhase !== null && (onboardingPhase === null || returnPhase < onboardingPhase)) {
    return applyRampPhase(applyRampSubstitutions(exercises, returnPhase, sessions, pool), returnPhase, '↗ Reprise après pause', recentGroups)
  }
  if (onboardingPhase === null) return exercises
  return applyOnboardingRamp(applyRampSubstitutions(exercises, onboardingPhase, sessions, pool), completedCount, recentGroups)
}

/** Retourne true si la séance est encore en période d'onboarding. */
export function isOnboarding(completedCount: number): boolean {
  return completedCount < ONBOARDING_TOTAL
}

/** Retourne le numéro de phase (0-3) ou null si hors rampe. */
export function getOnboardingPhase(completedCount: number): number | null {
  if (!isOnboarding(completedCount)) return null
  return Math.min(Math.floor(completedCount / PHASE_SIZE), 3)
}

/** Retourne le pourcentage de progression dans la rampe (0-100). */
export function getOnboardingProgress(completedCount: number): number {
  return Math.min(100, Math.round((completedCount / ONBOARDING_TOTAL) * 100))
}

export function applyDeloadAdjustment(exercises: ExerciseEntry[]): ExerciseEntry[] {
  return exercises.map(ex => ({
    ...ex,
    sets: Math.max(2, Math.round(ex.sets * 0.6)),
    deloadAdjusted: true,
    suggestedWeight: ex.suggestedWeight ? Math.round(ex.suggestedWeight * 0.8 / 2.5) * 2.5 : null,
    progressionNote: '🔄 Deload — -40% vol, -20% poids',
  }))
}
