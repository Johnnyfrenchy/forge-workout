import { describe, it, expect } from 'vitest'
import { buildExercises } from '../../src/algo/exerciseSelector'
import { buildNextSession, buildSessionFromType } from '../../src/algo/sessionBuilder'
import { ALL_EXERCISES } from '../../src/data/library'
import { isAvailable, requiredGear } from '../../src/data/gear'
import type { Gear } from '../../src/data/gear'
import { DEFAULT_SETTINGS } from '../helpers'

const FOCUSES = ['upper', 'lower', 'push', 'pull', 'legs', 'full']
const byId = (id: string) => ALL_EXERCISES.find(e => e.id === id)!

function assertAllOwned(ids: string[], gear: Gear[]) {
  for (const id of ids) {
    const needs = requiredGear(byId(id))
    expect(needs, id).not.toBeNull()
    for (const g of needs!) expect(gear, `${id} needs ${g}`).toContain(g)
  }
}

describe('mode maison', () => {
  it('salle : aucun exo homeOnly programmé', () => {
    for (const focus of FOCUSES) {
      for (const style of ['heavy', 'hyper'] as const) {
        const exs = buildExercises(focus, style, [], [], { location: 'gym' })
        expect(exs.some(e => byId(e.id).homeOnly)).toBe(false)
      }
    }
  })

  it('maison sans matériel : uniquement poids du corps', () => {
    for (const focus of FOCUSES) {
      for (const style of ['heavy', 'hyper'] as const) {
        const exs = buildExercises(focus, style, [], [], { location: 'home', homeGear: [] })
        expect(exs.length).toBeGreaterThan(0)
        for (const e of exs) expect(requiredGear(byId(e.id)), e.id).toEqual([])
      }
    }
  })

  it('maison : ne programme que le matériel coché', () => {
    const gear: Gear[] = ['dumbbell', 'band', 'pullup_bar']
    for (const focus of FOCUSES) {
      for (const style of ['heavy', 'hyper'] as const) {
        const exs = buildExercises(focus, style, [], [], { location: 'home', homeGear: gear })
        assertAllOwned(exs.map(e => e.id), gear)
        expect(exs.some(e => e.equipment === 'machine' || e.equipment === 'cable')).toBe(false)
      }
    }
  })

  it('maison : chaque split couvre ses groupes principaux avec haltères seules', () => {
    const exs = buildExercises('full', 'hyper', [], [], { location: 'home', homeGear: ['dumbbell'] })
    const groups = new Set(exs.map(e => e.group))
    for (const g of ['Chest', 'Back', 'Quads', 'Hamstrings', 'Shoulders', 'Core']) expect(groups.has(g), g).toBe(true)
  })

  it('maison heavy : exos sans charge passent en rep range hyper', () => {
    const exs = buildExercises('push', 'heavy', [], [], { location: 'home', homeGear: [] })
    for (const e of exs.filter(x => x.group !== 'Core')) {
      expect(e.repsTarget).not.toBe('5-6')
      expect(e.repsTarget).not.toBe('6-8')
    }
  })

  it('banc requis pour le développé couché haltères', () => {
    expect(isAvailable(byId('db_bench'), { location: 'home', homeGear: ['dumbbell'] })).toBe(false)
    expect(isAvailable(byId('db_bench'), { location: 'home', homeGear: ['dumbbell', 'bench'] })).toBe(true)
  })

  it('buildNextSession marque la séance maison', () => {
    const s = buildNextSession([], { ...DEFAULT_SETTINGS, location: 'home', homeGear: ['dumbbell'] })
    expect(s.location).toBe('home')
    expect(s.type).toContain('Maison')
    const g = buildNextSession([], DEFAULT_SETTINGS)
    expect(g.location).toBe('gym')
    expect(g.type).not.toContain('Maison')
  })

  it('buildSessionFromType respecte le contexte maison', () => {
    const s = buildSessionFromType('LEGS_POWER', [], 'good', false, '', { location: 'home', homeGear: ['kettlebell'] })
    assertAllOwned(s.exercises.map(e => e.id), ['kettlebell'])
  })
})
