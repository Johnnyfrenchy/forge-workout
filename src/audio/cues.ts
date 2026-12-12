// Réglage de la sonnerie de fin de repos (logique pure, testable sans navigateur).

export interface SoundSettings {
  enabled: boolean
}

export const DEFAULT_SOUND: SoundSettings = { enabled: true }

// Migration douce : les anciens champs (volume, tempo…) sont ignorés, seul `enabled` compte.
export function resolveSound(s?: { enabled?: unknown } | null): SoundSettings {
  return { enabled: typeof s?.enabled === 'boolean' ? s.enabled : DEFAULT_SOUND.enabled }
}
