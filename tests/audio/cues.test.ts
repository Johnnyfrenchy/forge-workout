import { describe, it, expect } from 'vitest'
import { resolveSound } from '../../src/audio/cues'

describe('resolveSound', () => {
  it('activée par défaut', () => {
    expect(resolveSound(undefined)).toEqual({ enabled: true })
    expect(resolveSound({})).toEqual({ enabled: true })
  })
  it('migration douce : anciens champs ignorés, enabled conservé', () => {
    expect(resolveSound({ enabled: false, volume: 0.3, tempoEnabled: true } as any)).toEqual({ enabled: false })
  })
})
