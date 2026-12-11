import { SPLITS } from '../data/constants'
import { groupSessionsByWeek, weekIndex } from './deload'
import type { Session, Settings } from '../data/constants'

export function computeFrequency(sessions: Session[], days = 14): number {
  if (!sessions || sessions.length === 0) return 0
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000
  const recent = sessions.filter(s => new Date(s.date).getTime() >= cutoff && s.completed)
  return recent.length / (days / 7)
}

/** Fréquence retenue : objectif déclaré tant que l'historique fait < 14 j, sinon fréquence réelle. */
export function effectiveFrequency(sessions: Session[], seedTarget: number): number {
  const oldestSession = sessions.reduce<number | null>((acc, s) => {
    const t = new Date(s.date).getTime()
    return acc === null || t < acc ? t : acc
  }, null)
  const historyDays = oldestSession ? (Date.now() - oldestSession) / (24 * 60 * 60 * 1000) : 0
  return historyDays < 14 && seedTarget ? seedTarget : computeFrequency(sessions, 14)
}

export function pickSplit(sessions: Session[], seedTarget: number, _settings?: Settings): string {
  const effectiveFreq = effectiveFrequency(sessions, seedTarget)

  // Full Body jusqu'à 3 séances/sem (rythme irrégulier : une séance ratée ne prive aucun muscle ;
  // à volume égal, fréquence et type de split changent peu l'hypertrophie — Schoenfeld 2019,
  // Pelland 2026, Ramos-Campo 2024). Upper/Lower au-delà de 3 et jusqu'à 4,5, PPL ensuite.
  if (effectiveFreq >= 4.5) return SPLITS.PPL
  if (effectiveFreq > 3) return SPLITS.UPPER_LOWER
  if (effectiveFreq >= 1.5) return SPLITS.FULL_BODY
  return SPLITS.MAINTENANCE
}

/**
 * Bug modéré #1 — Détection de mésocycle
 * Retourne le nombre de semaines consécutives sur le même split.
 * active = true si ≥ 4 semaines (signal de renouvellement).
 */
export function detectMesocycle(sessions: Session[]): { active: boolean; weeks: number; split: string | null } {
  const byWeek = groupSessionsByWeek(sessions)
  const weekEntries = Object.values(byWeek)
    .map(w => ({ idx: weekIndex(new Date(w[0].date)), sessions: w }))
    .sort((a, b) => b.idx - a.idx) // recent first

  if (weekEntries.length === 0) return { active: false, weeks: 0, split: null }

  // Le mésocycle doit être en cours : dernière séance cette semaine ou la précédente
  if (weekIndex(new Date()) - weekEntries[0].idx > 1) return { active: false, weeks: 0, split: null }

  const latest = [...weekEntries[0].sessions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0]
  const recentSplit = latest?.split ?? null
  if (!recentSplit) return { active: false, weeks: 0, split: null }

  let count = 0
  let expected = weekEntries[0].idx
  for (const w of weekEntries) {
    // Semaines consécutives uniquement : une semaine sans séance casse la série
    if (w.idx !== expected) break
    if (!w.sessions.every(s => s.split === recentSplit)) break
    count++
    expected--
  }

  return { active: count >= 4, weeks: count, split: recentSplit }
}
