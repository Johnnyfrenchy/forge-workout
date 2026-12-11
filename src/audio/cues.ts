// Logique pure des signaux sonores (testable sans navigateur).

export interface SoundSettings {
  enabled: boolean
  volume: number        // 0..1
  tempoEnabled: boolean // affiche le bouton métronome pendant la série
  tempoDown: number     // secondes de phase excentrique (descente)
  tempoUp: number       // secondes de phase concentrique (montée)
}

export const DEFAULT_SOUND: SoundSettings = {
  enabled: true,
  volume: 0.7,
  tempoEnabled: true,
  tempoDown: 3,
  tempoUp: 1,
}

export function resolveSound(s?: Partial<SoundSettings> | null): SoundSettings {
  const merged = { ...DEFAULT_SOUND, ...(s || {}) }
  return {
    ...merged,
    volume: clamp(Number.isFinite(merged.volume) ? merged.volume : DEFAULT_SOUND.volume, 0, 1),
    tempoDown: clamp(Math.round(merged.tempoDown) || DEFAULT_SOUND.tempoDown, 1, 6),
    tempoUp: clamp(Math.round(merged.tempoUp) || DEFAULT_SOUND.tempoUp, 1, 4),
  }
}

export type Cue = 'tick' | 'restEnd' | 'down' | 'beat' | 'up'

// Signal à jouer quand le repos passe de `prev` à `next` secondes restantes.
// Décompte 3-2-1 puis signal de fin. Un seul signal par seconde franchie.
export function restCue(prev: number, next: number): Cue | null {
  if (next >= prev) return null
  if (next <= 0) return 'restEnd'
  if (next <= 3) return 'tick'
  return null
}

export interface Beat { offset: number; cue: Cue }

// Un cycle de répétition : bip grave au début de la descente, tics à chaque
// seconde, bip aigu au début de la montée. Durée du cycle = down + up.
export function tempoPattern(down: number, up: number): Beat[] {
  const beats: Beat[] = [{ offset: 0, cue: 'down' }]
  for (let t = 1; t < down; t++) beats.push({ offset: t, cue: 'beat' })
  beats.push({ offset: down, cue: 'up' })
  for (let t = 1; t < up; t++) beats.push({ offset: down + t, cue: 'beat' })
  return beats
}

export function tempoLabel(down: number, up: number): string {
  return `${down}-0-${up}`
}

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v))
}
