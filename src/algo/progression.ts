import type { LoggedExercise } from '../data/constants'
import { t } from '../i18n'

export interface ProgressionResult {
  suggestedWeight: number | null
  note: string
}

export function computeProgression(lastLog: LoggedExercise | null, repsTarget: string, _sets: number): ProgressionResult {
  if (!lastLog) {
    return { suggestedWeight: null, note: t('prog.firstTime') }
  }

  const parts = repsTarget.split('-').map(Number)
  const high = parts[1] ?? parts[0]
  const reps = lastLog.reps || []
  const allHitHigh = reps.length > 0 && reps.every(r => r >= high)
  const avgRpe = lastLog.rpe ?? 7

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
