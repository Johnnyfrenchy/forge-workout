import type { Exercise } from './constants'

// Exos ajoutés pour le mode Maison (jamais programmés en salle).
// `needs` = matériel requis ; [] = poids du corps seul.
export const HOME_EXERCISES: Exercise[] = [
  // Chest (échelles de variantes : src/data/ladders.ts)
  { id: 'h_incline_pushup', name: 'Incline Push-up',         group: 'Chest',      role: 'compound',  tier: 'secondary', equipment: 'bodyweight', needs: [],                    cue: 'Mains sur une table ou un plan de travail', homeOnly: true },
  { id: 'h_knee_pushup',  name: 'Knee Push-up',            group: 'Chest',      role: 'compound',  tier: 'primary',   equipment: 'bodyweight', needs: [],                    homeOnly: true },
  { id: 'h_pushup',       name: 'Push-up',                 group: 'Chest',      role: 'compound',  tier: 'primary',   equipment: 'bodyweight', needs: [],                    homeOnly: true },
  { id: 'h_decl_pushup',  name: 'Decline Push-up',         group: 'Chest',      role: 'compound',  tier: 'secondary', equipment: 'bodyweight', needs: [],                    homeOnly: true },
  { id: 'h_band_pushup',  name: 'Band-Resisted Push-up',   group: 'Chest',      role: 'compound',  tier: 'primary',   equipment: 'band',       needs: ['band'],              homeReps: '6-15', cue: 'Élastique dans le dos, tenu sous les mains', homeOnly: true },
  { id: 'h_archer',       name: 'Archer Push-up',          group: 'Chest',      role: 'compound',  tier: 'primary',   equipment: 'bodyweight', needs: [],                    homeReps: '5-12', cue: 'Reps par côté', homeOnly: true },
  { id: 'h_db_floor',     name: 'DB Floor Press',          group: 'Chest',      role: 'compound',  tier: 'primary',   equipment: 'dumbbell',   needs: ['dumbbell'],          homeOnly: true },
  { id: 'h_db_fly',       name: 'DB Fly',                  group: 'Chest',      role: 'isolation', tier: 'accessory', equipment: 'dumbbell',   needs: ['dumbbell', 'bench'], homeOnly: true },
  { id: 'h_band_fly',     name: 'Band Chest Fly',          group: 'Chest',      role: 'isolation', tier: 'accessory', equipment: 'band',       needs: ['band'],              homeOnly: true },

  // Back
  { id: 'h_band_pullup',  name: 'Band-Assisted Pull-up',   group: 'Back',       role: 'compound',  tier: 'primary',   equipment: 'band',       needs: ['pullup_bar', 'band'], homeReps: '5-12', cue: 'Élastique sous les genoux ou les pieds', homeOnly: true },
  { id: 'h_neg_pullup',   name: 'Negative Pull-up',        group: 'Back',       role: 'compound',  tier: 'primary',   equipment: 'bodyweight', needs: ['pullup_bar'],        homeReps: '3-6', cue: 'Descente 3-5 s', homeOnly: true },
  { id: 'h_inv_row_bent', name: 'Bent-Knee Inverted Row',  group: 'Back',       role: 'compound',  tier: 'secondary', equipment: 'bodyweight', needs: [],                    cue: 'Genoux fléchis, pieds au sol', homeOnly: true },
  { id: 'h_inv_row',      name: 'Inverted Row (table)',    group: 'Back',       role: 'compound',  tier: 'secondary', equipment: 'bodyweight', needs: [],                    homeReps: '8-20', homeOnly: true },
  { id: 'h_chinup',       name: 'Chin-up',                 group: 'Back',       role: 'compound',  tier: 'primary',   equipment: 'bodyweight', needs: ['pullup_bar'],        homeReps: '4-12', homeOnly: true },
  { id: 'h_db_row',       name: 'One-Arm DB Row',          group: 'Back',       role: 'compound',  tier: 'primary',   equipment: 'dumbbell',   needs: ['dumbbell'],          homeOnly: true },
  { id: 'h_band_pull',    name: 'Band Lat Pulldown',       group: 'Back',       role: 'compound',  tier: 'secondary', equipment: 'band',       needs: ['band'],              homeOnly: true },
  { id: 'h_band_row',     name: 'Band Seated Row',         group: 'Back',       role: 'compound',  tier: 'secondary', equipment: 'band',       needs: ['band'],              homeOnly: true },
  { id: 'h_db_pullover',  name: 'DB Pullover',             group: 'Back',       role: 'isolation', tier: 'accessory', equipment: 'dumbbell',   needs: ['dumbbell', 'bench'], homeOnly: true },
  { id: 'h_band_apart',   name: 'Band Pull-Apart',         group: 'Back',       role: 'isolation', tier: 'accessory', equipment: 'band',       needs: ['band'],              homeOnly: true },
  { id: 'h_superman',     name: 'Superman Raise',          group: 'Back',       role: 'isolation', tier: 'accessory', equipment: 'bodyweight', needs: [],                    homeOnly: true },

  // Shoulders
  { id: 'h_pike_pushup',  name: 'Pike Push-up',            group: 'Shoulders',  role: 'compound',  tier: 'primary',   equipment: 'bodyweight', needs: [],                    homeReps: '6-15', homeOnly: true },
  { id: 'h_elev_pike',    name: 'Elevated Pike Push-up',   group: 'Shoulders',  role: 'compound',  tier: 'primary',   equipment: 'bodyweight', needs: [],                    homeReps: '5-12', cue: 'Pieds sur une chaise', homeOnly: true },
  { id: 'h_db_ohp_stand', name: 'Standing DB Press',       group: 'Shoulders',  role: 'compound',  tier: 'primary',   equipment: 'dumbbell',   needs: ['dumbbell'],          homeOnly: true },
  { id: 'h_band_ohp',     name: 'Band Overhead Press',     group: 'Shoulders',  role: 'compound',  tier: 'secondary', equipment: 'band',       needs: ['band'],              homeOnly: true },
  { id: 'h_band_lat',     name: 'Band Lateral Raise',      group: 'Shoulders',  role: 'isolation', tier: 'secondary', equipment: 'band',       needs: ['band'],              homeOnly: true },
  { id: 'h_band_face',    name: 'Band Face Pull',          group: 'Shoulders',  role: 'isolation', tier: 'accessory', equipment: 'band',       needs: ['band'],              homeOnly: true },

  // Triceps
  { id: 'h_diamond',      name: 'Diamond Push-up',         group: 'Triceps',    role: 'compound',  tier: 'secondary', equipment: 'bodyweight', needs: [],                    homeOnly: true },
  { id: 'h_bench_dip',    name: 'Bench Dip',               group: 'Triceps',    role: 'compound',  tier: 'secondary', equipment: 'bodyweight', needs: ['bench'],             homeOnly: true },
  { id: 'h_band_push',    name: 'Band Pushdown',           group: 'Triceps',    role: 'isolation', tier: 'accessory', equipment: 'band',       needs: ['band'],              homeOnly: true },
  { id: 'h_db_kick',      name: 'DB Kickback',             group: 'Triceps',    role: 'isolation', tier: 'accessory', equipment: 'dumbbell',   needs: ['dumbbell'],          homeOnly: true },

  // Biceps
  { id: 'h_db_curl',      name: 'DB Curl',                 group: 'Biceps',     role: 'isolation', tier: 'secondary', equipment: 'dumbbell',   needs: ['dumbbell'],          homeOnly: true },
  { id: 'h_band_curl',    name: 'Band Curl',               group: 'Biceps',     role: 'isolation', tier: 'accessory', equipment: 'band',       needs: ['band'],              homeOnly: true },
  { id: 'h_conc_curl',    name: 'Concentration Curl',      group: 'Biceps',     role: 'isolation', tier: 'accessory', equipment: 'dumbbell',   needs: ['dumbbell'],          homeOnly: true },

  // Quads
  { id: 'h_goblet',       name: 'Goblet Squat',            group: 'Quads',      role: 'compound',  tier: 'primary',   equipment: 'dumbbell',   needs: ['dumbbell'],          homeOnly: true },
  { id: 'h_kb_goblet',    name: 'KB Goblet Squat',         group: 'Quads',      role: 'compound',  tier: 'primary',   equipment: 'kettlebell', needs: ['kettlebell'],        homeOnly: true },
  { id: 'h_bw_split',     name: 'Split Squat',             group: 'Quads',      role: 'compound',  tier: 'secondary', equipment: 'bodyweight', needs: [],                    homeOnly: true },
  { id: 'h_step_up',      name: 'Step-up',                 group: 'Quads',      role: 'compound',  tier: 'secondary', equipment: 'bodyweight', needs: [],                    homeOnly: true },
  { id: 'h_bw_bulgarian', name: 'Bulgarian Split Squat (BW)', group: 'Quads',   role: 'compound',  tier: 'secondary', equipment: 'bodyweight', needs: [],                    homeOnly: true },
  { id: 'h_box_pistol',   name: 'Box Pistol Squat',        group: 'Quads',      role: 'compound',  tier: 'secondary', equipment: 'bodyweight', needs: [],                    homeReps: '5-12', cue: 'Sur une jambe, descente jusqu\'à une chaise · reps par côté', homeOnly: true },
  { id: 'h_tempo_squat',  name: 'Tempo Air Squat',         group: 'Quads',      role: 'compound',  tier: 'accessory', equipment: 'bodyweight', needs: [],                    homeOnly: true },

  // Hamstrings
  { id: 'h_db_rdl',       name: 'DB Romanian Deadlift',    group: 'Hamstrings', role: 'compound',  tier: 'primary',   equipment: 'dumbbell',   needs: ['dumbbell'],          homeOnly: true },
  { id: 'h_band_rdl',     name: 'Band Romanian Deadlift',  group: 'Hamstrings', role: 'compound',  tier: 'secondary', equipment: 'band',       needs: ['band'],              homeOnly: true },
  { id: 'h_kb_swing',     name: 'Kettlebell Swing',        group: 'Hamstrings', role: 'compound',  tier: 'secondary', equipment: 'kettlebell', needs: ['kettlebell'],        homeOnly: true },
  { id: 'h_sl_rdl_bw',    name: 'Single-Leg RDL (BW)',     group: 'Hamstrings', role: 'compound',  tier: 'secondary', equipment: 'bodyweight', needs: [],                    homeOnly: true },
  { id: 'h_nordic',       name: 'Assisted Nordic Curl',    group: 'Hamstrings', role: 'isolation', tier: 'secondary', equipment: 'bodyweight', needs: [],                    homeReps: '4-8', cue: 'Descente la plus lente possible', homeOnly: true },
  { id: 'h_slider_curl',  name: 'Sliding Leg Curl',        group: 'Hamstrings', role: 'isolation', tier: 'accessory', equipment: 'bodyweight', needs: [],                    homeOnly: true },

  // Glutes
  { id: 'h_db_thrust',    name: 'DB Hip Thrust',           group: 'Glutes',     role: 'compound',  tier: 'primary',   equipment: 'dumbbell',   needs: ['dumbbell'],          homeOnly: true },
  { id: 'h_glute_bridge', name: 'Glute Bridge',            group: 'Glutes',     role: 'compound',  tier: 'secondary', equipment: 'bodyweight', needs: [],                    homeOnly: true },
  { id: 'h_sl_bridge',    name: 'Single-Leg Glute Bridge', group: 'Glutes',     role: 'compound',  tier: 'secondary', equipment: 'bodyweight', needs: [],                    homeOnly: true },
  { id: 'h_sl_thrust',    name: 'Single-Leg Hip Thrust',   group: 'Glutes',     role: 'compound',  tier: 'secondary', equipment: 'bodyweight', needs: [],                    cue: 'Épaules sur le canapé · reps par côté', homeOnly: true },
  { id: 'h_band_walk',    name: 'Band Lateral Walk',       group: 'Glutes',     role: 'isolation', tier: 'accessory', equipment: 'band',       needs: ['band'],              homeOnly: true },

  // Calves
  { id: 'h_sl_calf',      name: 'Single-Leg Calf Raise',   group: 'Calves',     role: 'isolation', tier: 'secondary', equipment: 'bodyweight', needs: [],                    homeOnly: true },
  { id: 'h_db_calf',      name: 'DB Calf Raise',           group: 'Calves',     role: 'isolation', tier: 'accessory', equipment: 'dumbbell',   needs: ['dumbbell'],          homeOnly: true },

  // Core
  { id: 'h_hollow',       name: 'Hollow Hold',             group: 'Core',       role: 'isolation', tier: 'core',      equipment: 'bodyweight', needs: [],                    homeOnly: true },
  { id: 'h_lying_leg',    name: 'Lying Leg Raise',         group: 'Core',       role: 'isolation', tier: 'core',      equipment: 'bodyweight', needs: [],                    homeOnly: true },
]
