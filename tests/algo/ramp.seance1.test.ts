import { describe, it, expect } from 'vitest'
import { buildSessionFromType, buildNextSession } from '../../src/algo/sessionBuilder'
import { applyRampSubstitutions } from '../../src/algo/recovery'
import { buildExercises } from '../../src/algo/exerciseSelector'
import { SPLITS } from '../../src/data/constants'
import { makeSession, daysAgoISO, DEFAULT_SETTINGS } from '../helpers'

const fullA = () => buildSessionFromType('FULL_A', [], 'good', false, SPLITS.FULL_BODY)

describe('rampe — note de sets', () => {
  it('affiche « N sets au lieu de M », jamais « N×M »', () => {
    const s = fullA()
    for (const ex of s.exercises) expect(ex.progressionNote).not.toMatch(/\d×\d/)
    expect(s.exercises.some(ex => /2 sets au lieu de 4/.test(ex.progressionNote ?? ''))).toBe(true)
  })

  it('le nombre de sets annoncé est celui réellement proposé (après plafond total)', () => {
    const s = buildNextSession([], { ...DEFAULT_SETTINGS, weeklyTarget: 4 }, { split: SPLITS.UPPER_LOWER })
    for (const ex of s.exercises) {
      const m = (ex.progressionNote ?? '').match(/(\d+) sets au lieu de/)
      if (m) expect(Number(m[1])).toBe(ex.sets)
    }
  })

  it('le finisher core affiche ses vrais sets en phase 1', () => {
    const core = fullA().exercises.find(e => e.group === 'Core')!
    expect(core.sets).toBe(2)
    expect(core.progressionNote).toMatch(/2 sets au lieu de 3/)
  })
})

describe('rampe — pas de variantes lestées en phases 1-2', () => {
  it('Full Body A séance 1 : pas de Weighted Pull-up', () => {
    const s = fullA()
    expect(s.exercises.some(e => e.id === 'pullup')).toBe(false)
    expect(s.exercises.some(e => e.group === 'Back')).toBe(true)
  })

  it('remplace le pull-up lesté par une machine sans doublon', () => {
    const exs = buildExercises('full', 'heavy', [])
    expect(exs.some(e => e.id === 'pullup')).toBe(true) // sinon le test ne prouve rien
    const out = applyRampSubstitutions(exs, 0, [])
    expect(out.some(e => e.id === 'pullup')).toBe(false)
    expect(new Set(out.map(e => e.id)).size).toBe(out.length)
  })

  it('garde le pull-up à partir de la phase 3', () => {
    const exs = buildExercises('full', 'heavy', [])
    expect(applyRampSubstitutions(exs, 2, []).some(e => e.id === 'pullup')).toBe(true)
  })

  it('hors rampe (≥ 12 séances), le pull-up reste proposé', () => {
    const sessions = Array.from({ length: 12 }, (_, i) => makeSession({ date: daysAgoISO(30 - i * 2), exercises: [] }))
    const s = buildSessionFromType('FULL_A', sessions, 'good', false, SPLITS.FULL_BODY)
    expect(s.exercises.some(e => e.id === 'pullup')).toBe(true)
  })

  it('sans alternative disponible (ex. mode Maison), garde l\'exo d\'origine', () => {
    const exs = buildExercises('full', 'heavy', [])
    expect(applyRampSubstitutions(exs, 0, [], []).some(e => e.id === 'pullup')).toBe(true)
  })
})
