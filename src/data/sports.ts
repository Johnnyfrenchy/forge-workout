// Sports hors muscu : muscles sollicités par sport (table générale, pas de saisie détaillée).
// Poids 0-1 = part de la sollicitation du groupe (1 = moteur principal, ≈ 0,5 = secondaire).
// Sources : EMG et revues par sport — course (Novacheck 1998 ; Kyröläinen 2005), vélo
// (Ericson 1986 ; Hug & Dorel 2009), natation (Clarys 1985 ; Martens 2015), escalade
// (Watts 2004 ; Saeterbakken 2018), aviron (Rawlins 2010), randonnée/descente et ski
// (excentrique quadriceps : Eston 1995 ; Seifert 2009).

export type SportId =
  | 'run' | 'trail' | 'bike' | 'hike' | 'swim' | 'climb'
  | 'row' | 'team' | 'racket' | 'combat' | 'ski' | 'yoga'

export type Intensity = 'easy' | 'moderate' | 'hard'

export interface SportDef {
  /** Poids de sollicitation par groupe musculaire (groupes de l'appli) */
  load: Partial<Record<string, number>>
  /** Composante excentrique / impacts (course, descente, sauts) : plus de dommages musculaires */
  impact: boolean
  /**
   * Séries dures « équivalentes muscu » par heure à intensité modérée. Seulement pour les
   * sports à résistance réelle (escalade, aviron, natation) : l'endurance pure n'ajoute pas
   * de volume hypertrophique (Schumann 2022), elle ne joue que sur la récup.
   */
  setsPerHour?: Partial<Record<string, number>>
}

export const SPORTS: Record<SportId, SportDef> = {
  run:    { load: { Quads: 1, Calves: 1, Hamstrings: 0.7, Glutes: 0.7 }, impact: true },
  trail:  { load: { Quads: 1, Calves: 1, Glutes: 0.8, Hamstrings: 0.7 }, impact: true },
  bike:   { load: { Quads: 1, Glutes: 0.6, Hamstrings: 0.4, Calves: 0.4 }, impact: false },
  hike:   { load: { Quads: 0.8, Glutes: 0.7, Calves: 0.6, Hamstrings: 0.4 }, impact: true },
  swim:   { load: { Back: 0.8, Shoulders: 0.8, Triceps: 0.4, Chest: 0.3 }, impact: false, setsPerHour: { Back: 1, Shoulders: 1 } },
  climb:  { load: { Back: 1, Biceps: 1, Shoulders: 0.5 }, impact: false, setsPerHour: { Back: 4, Biceps: 3 } },
  row:    { load: { Back: 1, Quads: 0.7, Glutes: 0.6, Hamstrings: 0.5, Biceps: 0.4 }, impact: false, setsPerHour: { Back: 2 } },
  team:   { load: { Hamstrings: 0.9, Quads: 0.8, Calves: 0.8, Glutes: 0.6 }, impact: true },
  racket: { load: { Calves: 0.7, Quads: 0.6, Shoulders: 0.5, Glutes: 0.4 }, impact: true },
  combat: { load: { Shoulders: 0.6, Back: 0.5, Quads: 0.5, Glutes: 0.4 }, impact: true },
  ski:    { load: { Quads: 1, Glutes: 0.6, Hamstrings: 0.4 }, impact: true },
  yoga:   { load: {}, impact: false },
}

export const SPORT_IDS = Object.keys(SPORTS) as SportId[]

export interface Activity {
  id: string
  /** Fin de l'activité (ISO) */
  date: string
  sport: SportId
  minutes: number
  intensity: Intensity
}
