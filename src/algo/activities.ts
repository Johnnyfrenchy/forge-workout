import { SPORTS } from '../data/sports'
import type { Activity, Intensity } from '../data/sports'

// Activités hors muscu dans l'algo (entraînement concurrent).
// - Pas d'interférence notable sur l'hypertrophie et la force max quand on gère la récup
//   (Schumann 2022, méta-analyse) ; l'interférence vient surtout de la course (impacts,
//   excentrique) plus que du vélo, et croît avec durée/fréquence (Wilson 2012).
// - Force des jambes encore diminuée ~24 h après une course intense (Doma 2017/2019) ;
//   l'endurance facile à faible impact pèse peu.
// Modèle : une activité « occupe » chaque groupe sollicité pendant R heures,
// R = 24 h × poids × intensité × durée (× 1,3 si impacts), plafonné à 72 h, ignoré < 12 h.

const INTENSITY_MULT: Record<Intensity, number> = { easy: 0.5, moderate: 1, hard: 1.5 }
const IMPACT_MULT = 1.3
const MAX_HOURS = 72
const MIN_HOURS = 12
/** Repos de référence après une séance de muscu (cf. sessionPicker) */
const LIFT_REST_HOURS = 48
const HOUR = 60 * 60 * 1000
const MAX_SETS_PER_ACTIVITY = 6

const durationFactor = (minutes: number) => Math.max(0.25, Math.min(2.5, minutes / 60))

/** Heures de récup imposées à un groupe par une activité (0 si négligeable). */
export function activityRecoveryHours(a: Activity, group: string): number {
  const def = SPORTS[a.sport]
  const w = def?.load[group] ?? 0
  if (w <= 0) return 0
  const h = 24 * w * INTENSITY_MULT[a.intensity] * durationFactor(a.minutes) * (def.impact ? IMPACT_MULT : 1)
  return h < MIN_HOURS ? 0 : Math.min(MAX_HOURS, h)
}

/**
 * Équivalent « heures depuis la dernière séance » sur l'échelle des 48 h de la muscu :
 * un groupe qui doit récupérer R h d'une activité faite il y a x h est traité comme
 * travaillé en muscu il y a x + 48 − R h. Infinity si aucune activité ne le fatigue.
 */
export function activityHoursEquivalent(activities: readonly Activity[], group: string, now = Date.now()): number {
  let min = Infinity
  for (const a of activities) {
    const r = activityRecoveryHours(a, group)
    if (r === 0) continue
    const since = (now - new Date(a.date).getTime()) / HOUR
    if (since < 0) continue
    min = Math.min(min, since + LIFT_REST_HOURS - r)
  }
  return min
}

/** Activité la plus récente qui fatigue encore un des groupes, ou null. */
export function limitingActivity(activities: readonly Activity[], groups: readonly string[], now = Date.now()): Activity | null {
  return [...activities]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .find(a => groups.some(g => activityHoursEquivalent([a], g, now) < LIFT_REST_HOURS)) ?? null
}

/** Séries dures équivalentes par groupe des activités des 7 derniers jours (sports à résistance seulement). */
export function activityWeekVolume(activities: readonly Activity[], now = Date.now()): Record<string, number> {
  const from = now - 7 * 24 * HOUR + HOUR
  const total: Record<string, number> = {}
  for (const a of activities) {
    const t = new Date(a.date).getTime()
    if (t < from || t > now) continue
    const sph = SPORTS[a.sport]?.setsPerHour ?? {}
    for (const [g, v] of Object.entries(sph)) {
      // Plafond par activité : une sortie ne remplace pas plus d'une séance de muscu sur ce groupe
      total[g] = (total[g] ?? 0) + Math.min(MAX_SETS_PER_ACTIVITY, (v ?? 0) * INTENSITY_MULT[a.intensity] * (a.minutes / 60))
    }
  }
  return total
}
