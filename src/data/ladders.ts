// Échelles de progression : variantes d'un même mouvement, de la plus facile à la plus dure.
//
// Fondements :
// - Push-up : la part du poids du corps portée par les mains croît des pompes inclinées
//   (mains surélevées) aux genoux, classiques puis pieds surélevés (Ebben et al., 2011).
//   Pompes avec élastique ≈ développé couché à activation comparable, gains de force
//   similaires (Calatayud et al., 2015) ; pompes à charge faible = hypertrophie comparable
//   au développé couché proche de l'échec (Kikuchi & Nakazato, 2018).
// - Ajouter des reps fait progresser autant qu'ajouter de la charge (Plotkin et al., 2022),
//   tant que les séries restent proches de l'échec. Au-delà d'~20 reps, on change de cran
//   pour rester dans une zone efficace et supportable (fourchette d'échelle 8-20).
// - Tractions : assistance élastique → négatives (excentrique 3-5 s) → complètes.
//
// Règles (src/algo/ladders.ts) : on monte d'un cran quand le haut de la fourchette est
// atteint à toutes les séries avec RPE ≤ 8 (même critère que la double progression),
// on redescend si la moyenne des reps reste sous le bas de la fourchette deux séances
// de suite, ou tout de suite si l'utilisateur signale « trop dur ». « Trop facile » fait
// monter d'un cran. Les crans dont le matériel manque sont sautés.

export interface Ladder {
  id: string
  /** Du plus facile au plus dur */
  steps: readonly string[]
  /** Cran de départ sans historique (maison) : les crans en dessous ne servent qu'à redescendre */
  entry: number
}

export const LADDERS: readonly Ladder[] = [
  { id: 'pushup',  steps: ['h_incline_pushup', 'h_knee_pushup', 'h_pushup', 'h_decl_pushup', 'h_band_pushup', 'h_archer'], entry: 1 },
  { id: 'vpull',   steps: ['h_band_pullup', 'h_neg_pullup', 'h_chinup', 'pullup'], entry: 0 },
  { id: 'invrow',  steps: ['h_inv_row_bent', 'h_inv_row'], entry: 1 },
  { id: 'pike',    steps: ['h_pike_pushup', 'h_elev_pike'], entry: 0 },
  { id: 'squat',   steps: ['h_tempo_squat', 'h_bw_split', 'h_bw_bulgarian', 'h_box_pistol'], entry: 0 },
  { id: 'hamcurl', steps: ['h_slider_curl', 'h_nordic'], entry: 0 },
  { id: 'bridge',  steps: ['h_glute_bridge', 'h_sl_bridge', 'h_sl_thrust'], entry: 1 },
  { id: 'legrise', steps: ['h_lying_leg', 'hang_leg'], entry: 0 },
]

const BY_STEP = new Map<string, Ladder>()
for (const l of LADDERS) for (const s of l.steps) BY_STEP.set(s, l)

/** Échelle à laquelle appartient l'exo, ou null. */
export function ladderOf(id: string): Ladder | null {
  return BY_STEP.get(id) ?? null
}

/** Fourchette par défaut d'un cran d'échelle sans charge (sans `homeReps` dédié). */
export const LADDER_REPS = '8-20'
