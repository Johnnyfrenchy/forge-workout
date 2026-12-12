import type { Equipment, LoggedExercise } from '../data/constants'
import { t } from '../i18n'
import { MAX_SANE_KG } from './sanitize'

export interface ProgressionResult {
  suggestedWeight: number | null
  note: string
  /**
   * Fourchette élargie (double progression) quand le prochain palier de charge
   * est un gros saut relatif : on va chercher plus de reps avant de monter.
   */
  repsTarget?: string
}

/**
 * Plus petit palier de charge réaliste selon le matériel :
 * - barre : 2,5 kg (2 × 1,25 kg, plus petits disques courants) ;
 * - haltères : 2 kg (gammes 2-4-6-8…), 2,5 kg à partir de 20 kg (22,5-25-27,5…) ;
 * - machine : 5 kg (plaques de pile) ; poulie : 2,5 kg ;
 * - kettlebell : 4 kg (8-12-16-20-24…) ;
 * - poids du corps lesté (tractions, dips) : 2,5 kg à la ceinture.
 * Élastique : pas de palier en kg (progression en reps / variante).
 */
export function loadStep(equipment: Equipment | undefined, kg: number): number {
  switch (equipment) {
    case 'dumbbell':   return kg >= 20 ? 2.5 : 2
    case 'machine':    return 5
    case 'cable':      return 2.5
    case 'kettlebell': return 4
    case 'barbell':
    case 'bodyweight': return 2.5
    default:           return kg >= 60 ? 2.5 : 1.25
  }
}

/** Saut relatif au-delà duquel on élargit la fourchette avant de monter (double progression). */
export const BIG_JUMP = 0.1
const MAX_EXTENDED_HIGH = 20

/** Fourchette élargie : +2 reps sur une fourchette basse (≤ 8), +3 au-dessus, plafond 20. */
export function extendedRange(repsTarget: string): string {
  const [lowS, highS] = repsTarget.split('-')
  const low = Number(lowS)
  const high = Number(highS ?? lowS)
  if (!Number.isFinite(low) || !Number.isFinite(high)) return repsTarget
  const ext = Math.min(MAX_EXTENDED_HIGH, high + (high <= 8 ? 2 : 3))
  return ext > high ? `${low}-${ext}` : repsTarget
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const saneKg = (v: unknown): number | null => (isNum(v) && v > 0 && v <= MAX_SANE_KG ? v : null)

export function computeProgression(
  lastLog: LoggedExercise | null,
  repsTarget: string,
  _sets: number,
  equipment?: Equipment,
): ProgressionResult {
  if (!lastLog) {
    return { suggestedWeight: null, note: t('prog.firstTime') }
  }

  // Charge saisie absurde (≤ 0, > 500 kg, texte) : traitée comme inconnue
  const w = saneKg(lastLog.weight)
  if (w !== lastLog.weight) lastLog = { ...lastLog, weight: w }
  const parts = repsTarget.split('-').map(Number)
  const high = parts[1] ?? parts[0]
  const rawReps = Array.isArray(lastLog.reps) ? lastLog.reps : []
  const reps = rawReps.filter(isNum)
  // Charge par série (logs récents) : « top du range » doit être atteint à la charge de travail,
  // pas sur une série allégée (le poids loggé est le max des séries).
  const perSet = Array.isArray(lastLog.weights) && lastLog.weights.length === rawReps.length
    ? lastLog.weights.map(saneKg)
    : null
  const allAtWorkWeight = perSet == null || perSet.every(x => x != null && w != null && x >= w)
  const avgRpe = isNum(lastLog.rpe) && lastLog.rpe >= 1 ? lastLog.rpe : 7

  // Poids du corps / temps (gainage) : pas de charge loggée → on progresse en reps ou en secondes
  if (lastLog.weight == null || lastLog.weight === 0) {
    const allHitHigh = reps.length > 0 && reps.every(r => r >= high)
    return {
      suggestedWeight: null,
      note: allHitHigh && avgRpe <= 8
        ? t('prog.bwTopped')
        : t('prog.bwMore'),
    }
  }

  const weight = lastLog.weight
  const step = loadStep(equipment, weight)
  // Double progression : si le palier suivant est un gros saut (> 10 %, ex. haltères 6 → 8 kg),
  // on élargit la fourchette et on monte seulement une fois le nouveau haut atteint.
  const bigJump = step / weight > BIG_JUMP
  const target = bigJump ? extendedRange(repsTarget) : repsTarget
  const top = Number(target.split('-')[1] ?? target)
  const allHitTop = reps.length > 0 && reps.every(r => r >= top) && allAtWorkWeight
  const withTarget = (r: ProgressionResult): ProgressionResult => (target !== repsTarget ? { ...r, repsTarget: target } : r)

  if (allHitTop && avgRpe <= 8) {
    // Palier franchi : on repart sur la fourchette normale (bas de fourchette avec la nouvelle charge)
    return {
      suggestedWeight: weight + step,
      note: bigJump ? t('prog.weightUpBig', { inc: step }) : t('prog.weightUp', { inc: step }),
    }
  }
  if (avgRpe > 8.5) {
    return withTarget({ suggestedWeight: weight, note: t('prog.holdHighRpe') })
  }
  return withTarget({
    suggestedWeight: weight,
    note: bigJump ? t('prog.holdDouble', { reps: top, inc: step }) : t('prog.holdMoreReps'),
  })
}

/**
 * Arrondi d'une charge réduite (reprise, deload).
 * Avec le matériel : on arrondit au palier réel (haltères de 2 en 2, pile de 5…).
 * Sans : pas de 2,5 kg à partir de 20 kg, 0,5 kg en dessous. Jamais 0 pour une charge non nulle.
 */
export function roundLoad(kg: number, equipment?: Equipment): number {
  if (equipment && equipment !== 'band') {
    const step = loadStep(equipment, kg)
    return Math.max(step, Math.round(kg / step) * step)
  }
  const step = kg >= 20 ? 2.5 : 0.5
  return Math.max(step, Math.round(kg / step) * step)
}
