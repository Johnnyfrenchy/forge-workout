// Temps de repos par type de mouvement (audit scientifique 2026-12).
// Singer et al. 2024 : petit avantage hypertrophique > 60 s ; synthèse « programme
// maison » validée par Loïc : 2-3 min sur polyarticulaires, ≥ 90 s en isolation.

export interface RestInput {
  group: string
  role: 'compound' | 'isolation'
  repsTarget: string
}

/** Borne haute d'une fourchette "8-12" → 12 ; "10" → 10. */
export function topOfRange(repsTarget: string): number {
  const parts = repsTarget.split('-').map(p => parseInt(p, 10)).filter(n => !Number.isNaN(n))
  return parts.length ? parts[parts.length - 1] : 0
}

/**
 * | Cas                              | Repos |
 * | Polyarticulaire lourd (≤ 6 reps) | 180 s |
 * | Polyarticulaire 6-12 reps        | 120 s |
 * | Isolation                        |  90 s |
 * | Core / gainage                   |  45 s |
 */
export function restSecondsFor({ group, role, repsTarget }: RestInput): number {
  if (group === 'Core') return 45
  if (role === 'compound') return topOfRange(repsTarget) <= 6 ? 180 : 120
  return 90
}
