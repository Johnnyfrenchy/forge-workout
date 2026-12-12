/**
 * Full Body A / B à la maison : deux séances distinctes (le pool maison est large, mais sans cela
 * la sélection par rotation donne souvent les mêmes exos aux deux séances).
 * A : squat, poussée horizontale, tirage vertical. B : charnière, poussée verticale, tirage horizontal.
 * Un groupe garde son pool complet si aucun exo préféré n'est disponible (matériel, échelles).
 */
import { SESSION_TYPES } from '../data/sessionTypes'

export type FullVariant = 'A' | 'B'

const PREFERRED: Record<FullVariant, Record<string, readonly string[]>> = {
  A: {
    Quads: ['h_goblet', 'h_tempo_squat', 'h_bw_bulgarian', 'h_box_pistol'],
    Hamstrings: ['h_nordic', 'h_slider_curl', 'h_band_rdl', 'h_sl_rdl_bw'],
    Chest: ['h_db_floor', 'h_band_fly', 'h_band_pushup'],
    Shoulders: ['lat_raise', 'h_band_lat', 'rear_delt', 'h_band_face'],
  },
  B: {
    Quads: ['lunge', 'h_bw_split', 'h_step_up'],
    Hamstrings: ['h_db_rdl', 'sl_rdl'],
    Chest: ['h_knee_pushup', 'h_pushup', 'h_incline_pushup', 'h_decl_pushup', 'h_archer'],
    Shoulders: ['h_db_ohp_stand', 'h_pike_pushup', 'h_elev_pike', 'h_band_ohp'],
  },
}

/** Variante d'une séance : A = type « heavy », B = type « hyper » (Full Body A/B inclus). */
export function variantOf(sessionKey: string | undefined): FullVariant | undefined {
  const t = sessionKey ? SESSION_TYPES[sessionKey] : undefined
  return t ? (t.style === 'heavy' ? 'A' : 'B') : undefined
}

/**
 * Pool d'un groupe pour la variante. Full Body : listes explicites (patrons de mouvement).
 * Autres focus à la maison : le pool est coupé en deux (rangs pairs / impairs) pour que
 * Heavy et Hyper ne retombent pas sur les mêmes exos. Pool d'un seul exo : inchangé.
 */
export function applyVariant<T extends { id: string }>(pool: T[], group: string, variant: FullVariant | undefined, focus = 'full'): T[] {
  if (!variant || pool.length < 2) return pool
  if (focus === 'full') {
    const pref = PREFERRED[variant][group]
    if (pref) {
      const sub = pool.filter(e => pref.includes(e.id))
      if (sub.length > 0) return sub
    }
  }
  const half = pool.filter((_, i) => (i % 2 === 0) === (variant === 'A'))
  return half.length > 0 ? half : pool
}
