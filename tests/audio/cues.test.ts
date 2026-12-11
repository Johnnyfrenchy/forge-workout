import { describe, it, expect } from 'vitest'
import { restCue, tempoPattern, resolveSound, DEFAULT_SOUND, tempoLabel } from '../../src/audio/cues'

describe('restCue', () => {
  it('décompte 3-2-1 puis fin', () => {
    const seq = [6, 5, 4, 3, 2, 1, 0]
    const cues = seq.slice(1).map((n, i) => restCue(seq[i], n))
    expect(cues).toEqual([null, null, 'tick', 'tick', 'tick', 'restEnd'])
  })
  it('un seul signal par seconde (ticks à 200 ms)', () => {
    expect(restCue(3, 3)).toBeNull()
    expect(restCue(0, 0)).toBeNull()
  })
  it('premier passage (Infinity) ne sonne pas hors décompte', () => {
    expect(restCue(Infinity, 90)).toBeNull()
  })
  it('seconde sautée (onglet ralenti) : signal quand même', () => {
    expect(restCue(5, 2)).toBe('tick')
    expect(restCue(5, 0)).toBe('restEnd')
  })
})

describe('tempoPattern', () => {
  it('3-0-1 : grave, 2 tics, aigu', () => {
    expect(tempoPattern(3, 1)).toEqual([
      { offset: 0, cue: 'down' },
      { offset: 1, cue: 'beat' },
      { offset: 2, cue: 'beat' },
      { offset: 3, cue: 'up' },
    ])
  })
  it('3-0-2 : tic pendant la montée', () => {
    expect(tempoPattern(3, 2).map(b => b.offset)).toEqual([0, 1, 2, 3, 4])
    expect(tempoPattern(3, 2)[4].cue).toBe('beat')
  })
  it('libellé', () => {
    expect(tempoLabel(3, 1)).toBe('3-0-1')
  })
})

describe('resolveSound', () => {
  it('défauts si absent (anciens réglages)', () => {
    expect(resolveSound(undefined)).toEqual(DEFAULT_SOUND)
  })
  it('borne volume et tempo', () => {
    const s = resolveSound({ volume: 3, tempoDown: 20, tempoUp: 0 })
    expect(s.volume).toBe(1)
    expect(s.tempoDown).toBe(6)
    expect(s.tempoUp).toBe(DEFAULT_SOUND.tempoUp)
  })
})
