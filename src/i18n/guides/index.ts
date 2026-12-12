import type { frGuides } from './fr'

// ── Fiches exercice (modale au tap sur l'animation) ─────────────────────────
// Une fiche = [muscles ciblés, exécution, points clés, erreurs à éviter]
// + prise / placement (setup.<lang>.ts : pronation, supination, largeur, pieds…).
// fr.ts est la référence : en.ts et pt.ts doivent couvrir les mêmes ids
// (Record<GuideId, Guide>). Les fiches sont aplaties en clés i18n
// `guide.<id>.<champ>` et lues via t() comme le reste de l'UI.

export type Guide = readonly [muscles: string, how: string, tips: string, avoid: string]
export type GuideId = keyof typeof frGuides
export const GUIDE_FIELDS = ['muscles', 'how', 'tips', 'avoid'] as const
export type GuideField = (typeof GUIDE_FIELDS)[number] | 'setup'
export type GuideKeys = { [K in GuideId as `guide.${K}.${GuideField}`]: string }

export function flattenGuides(g: Record<GuideId, Guide>, setup: Record<GuideId, string>): GuideKeys {
  const out: Record<string, string> = {}
  for (const [id, fields] of Object.entries(g) as [GuideId, Guide][]) {
    GUIDE_FIELDS.forEach((f, i) => { out[`guide.${id}.${f}`] = fields[i] })
    out[`guide.${id}.setup`] = setup[id]
  }
  return out as GuideKeys
}
