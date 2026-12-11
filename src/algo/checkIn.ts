// Check-in avant séance : lieu, énergie, temps dispo.
// Le lieu passe par Settings.location (mode Maison) ; énergie et temps sont des
// post-processors appliqués en fin de chaîne dans buildNextSession / buildSessionFromType.

import type { ExerciseEntry } from '../data/constants'
import type { Location } from '../data/gear'
import { t } from '../i18n'

export type Energy = 'low' | 'ok' | 'high'

export interface CheckInAnswers {
  location: Location
  energy: Energy
  /** Minutes disponibles ; null = pas de limite */
  minutes: number | null
}

/** Dernière réponse, gardée dans Settings pour pré-remplir et éviter de redemander. */
export interface LastCheckIn {
  energy: Energy
  minutes: number | null
  at: string
  /** true si l'utilisateur a passé le check-in : séance nominale */
  skipped?: boolean
}

export const TIME_OPTIONS: readonly (number | null)[] = [30, 45, 60, null]

/** Un check-in reste valable 3 h, tant qu'aucune séance n'a été terminée depuis. */
export const CHECKIN_TTL_MS = 3 * 60 * 60 * 1000

export function isCheckInFresh(last: LastCheckIn | undefined, lastCompletedAt: number | null, now = Date.now()): boolean {
  if (!last) return false
  const at = new Date(last.at).getTime()
  if (Number.isNaN(at) || now - at > CHECKIN_TTL_MS) return false
  return lastCompletedAt === null || at > lastCompletedAt
}

// ── Durée ────────────────────────────────────────────────────────────────────

/** Même formule que l'affichage « DURÉE~ » : sets × (repos + 30 s d'effort). */
export function estimateMinutes(exercises: readonly ExerciseEntry[]): number {
  const total = exercises.reduce((s, e) => s + e.sets * (e.restSeconds + 30), 0)
  return Math.round(total / 60)
}

// ── Énergie ──────────────────────────────────────────────────────────────────

const LOW_ENERGY_VOL_MULT = 0.75
const LOW_ENERGY_RPE_DROP = 1
const RPE_FLOOR = 5.5
const MIN_SETS = 2

/**
 * Énergie basse : RPE -1 (plancher 5,5) et volume ×0,75 (min 2 séries).
 * Pas de double peine : un exo déjà allégé (reprise, deload) ne perd que du RPE.
 * Énergie ok / haute : séance nominale (on ne dépasse jamais le volume prévu).
 */
export function applyEnergyAdjustment(exercises: ExerciseEntry[], energy: Energy): ExerciseEntry[] {
  if (energy !== 'low') return exercises
  return exercises.map(ex => {
    const alreadyLight = ex.recoveryAdjusted || ex.deloadAdjusted
    const sets = alreadyLight ? ex.sets : Math.max(MIN_SETS, Math.round(ex.sets * LOW_ENERGY_VOL_MULT))
    const rpeTarget = Math.max(RPE_FLOOR, ex.rpeTarget - LOW_ENERGY_RPE_DROP)
    const parts = [t('checkin.lowEnergyNote'), `RPE ${rpeTarget}`]
    if (sets < ex.sets) parts.push(t('ramp.setsInstead', { sets, orig: ex.sets }))
    return {
      ...ex,
      sets,
      rpeTarget,
      progressionNote: ex.progressionNote ? `${parts.join(' · ')} — ${ex.progressionNote}` : parts.join(' · '),
    }
  })
}

// ── Temps ────────────────────────────────────────────────────────────────────

const MIN_EXOS_WHEN_SHORT = 3

const isCore = (e: ExerciseEntry) => e.group === 'Core'
const isMainCompound = (e: ExerciseEntry) => e.role === 'compound' && !isCore(e)

/**
 * Fait tenir la séance dans `minutes`. Coupe dans cet ordre, en s'arrêtant dès que ça tient :
 *  1. sets > 3 ramenés à 3 sur les exos non primaires
 *  2. isolations dont le groupe est déjà couvert par un autre exo (de la fin vers le début)
 *  3. sets ramenés à 2 sur les exos non primaires
 *  4. finisher core
 *  5. isolations restantes (de la fin)
 *  6. sets des polyarticulaires ramenés à 3
 *  7. polyarticulaires secondaires d'un groupe déjà couvert par un autre poly
 *  8. sets des polyarticulaires ramenés à 2
 *  9. dernier recours : exos de fin de séance, jamais sous 3 exos
 * Jusqu'à l'étape 8, chaque groupe travaillé en polyarticulaire garde au moins un poly.
 */
export function fitToTime(exercises: ExerciseEntry[], minutes: number | null): ExerciseEntry[] {
  if (minutes === null || exercises.length === 0) return exercises
  let out = exercises.map(e => ({ ...e }))
  const fits = () => estimateMinutes(out) <= minutes
  if (fits()) return exercises

  const capSets = (filter: (e: ExerciseEntry) => boolean, max: number) => {
    for (let i = out.length - 1; i >= 0 && !fits(); i--) {
      if (filter(out[i]) && out[i].sets > max) out[i] = { ...out[i], sets: max }
    }
  }
  const dropFromEnd = (filter: (e: ExerciseEntry, list: ExerciseEntry[]) => boolean) => {
    for (let i = out.length - 1; i >= 0 && !fits(); i--) {
      if (out.length > 1 && filter(out[i], out)) out = out.filter((_, k) => k !== i)
    }
  }

  const nonPrimary = (e: ExerciseEntry) => e.tier !== 'primary' && !isCore(e)
  const isIsolation = (e: ExerciseEntry) => !isMainCompound(e) && !isCore(e)

  capSets(nonPrimary, 3)
  dropFromEnd((e, list) => isIsolation(e) && list.some(o => o !== e && o.group === e.group))
  capSets(nonPrimary, 2)
  dropFromEnd(e => isCore(e) && out.some(o => !isCore(o)))
  dropFromEnd(e => isIsolation(e) && out.some(isMainCompound))
  capSets(isMainCompound, 3)
  dropFromEnd((e, list) => isMainCompound(e) && e.tier !== 'primary' && list.some(o => o !== e && o.group === e.group && isMainCompound(o)))
  capSets(isMainCompound, 2)
  // Dernier recours (séance très chargée sur un créneau très court) : on garde au moins 3 exos
  dropFromEnd(() => out.length > MIN_EXOS_WHEN_SHORT)

  const label = t('checkin.timeNote', { minutes })
  return out.map(e => {
    const orig = exercises.find(o => o.id === e.id)
    if (!orig || orig.sets === e.sets) return e
    const note = `${label} · ${t('ramp.setsInstead', { sets: e.sets, orig: orig.sets })}`
    return { ...e, progressionNote: e.progressionNote ? `${note} — ${e.progressionNote}` : note }
  })
}

/** Post-processor final du check-in : énergie puis temps. */
export function applyCheckIn(
  exercises: ExerciseEntry[],
  checkIn: Pick<CheckInAnswers, 'energy' | 'minutes'> | undefined,
): ExerciseEntry[] {
  if (!checkIn) return exercises
  return fitToTime(applyEnergyAdjustment(exercises, checkIn.energy), checkIn.minutes)
}
