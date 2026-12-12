import type { LoggedExercise } from '../data/constants'
import { t } from '../i18n'
import { MAX_SANE_KG } from './sanitize'

export interface ProgressionResult {
  suggestedWeight: number | null
  note: string
}

export function computeProgression(lastLog: LoggedExercise | null, repsTarget: string, _sets: number): ProgressionResult {
  if (!lastLog) {
    return { suggestedWeight: null, note: t('prog.firstTime') }
  }

  // Charge saisie absurde (≤ 0, > 500 kg, texte) : traitée comme inconnue
  const w = typeof lastLog.weight === 'number' && Number.isFinite(lastLog.weight) && lastLog.weight > 0 && lastLog.weight <= MAX_SANE_KG ? lastLog.weight : null
  if (w !== lastLog.weight) lastLog = { ...lastLog, weight: w }
  const parts = repsTarget.split('-').map(Number)
  const high = parts[1] ?? parts[0]
  const reps = (Array.isArray(lastLog.reps) ? lastLog.reps : []).filter(r => typeof r === 'number' && Number.isFinite(r))
  const allHitHigh = reps.length > 0 && reps.every(r => r >= high)
  const avgRpe = typeof lastLog.rpe === 'number' && Number.isFinite(lastLog.rpe) && lastLog.rpe >= 1 ? lastLog.rpe : 7

  // Poids du corps / temps (gainage) : pas de charge loggée → on progresse en reps ou en secondes
  if (lastLog.weight == null || lastLog.weight === 0) {
    return {
      suggestedWeight: null,
      note: allHitHigh && avgRpe <= 8
        ? t('prog.bwTopped')
        : t('prog.bwMore'),
    }
  }

  const weightIncrement = (lastLog.weight ?? 0) >= 60 ? 2.5 : 1.25

  if (allHitHigh && avgRpe <= 8) {
    return {
      suggestedWeight: (lastLog.weight ?? 0) + weightIncrement,
      note: t('prog.weightUp', { inc: weightIncrement }),
    }
  }
  if (avgRpe > 8.5) {
    return {
      suggestedWeight: lastLog.weight,
      note: t('prog.holdHighRpe'),
    }
  }
  return {
    suggestedWeight: lastLog.weight,
    note: t('prog.holdMoreReps'),
  }
}

/**
 * Arrondi d'une charge ajustée (reprise, deload) : pas de 2,5 kg à partir de 20 kg,
 * 0,5 kg en dessous (petits haltères), jamais 0 pour une charge non nulle.
 */
export function roundLoad(kg: number): number {
  const step = kg >= 20 ? 2.5 : 0.5
  return Math.max(step, Math.round(kg / step) * step)
}
