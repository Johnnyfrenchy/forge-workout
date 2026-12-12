import { describe, it, expect } from 'vitest'
import { buildExercises } from '../../src/algo/exerciseSelector'
import { variantOf } from '../../src/algo/fullBodyVariants'
import { SESSION_TYPES } from '../../src/data/sessionTypes'
import type { Gear } from '../../src/data/gear'

const KITS: Gear[][] = [['dumbbell', 'pullup_bar', 'band'], ['dumbbell'], ['dumbbell', 'band'], ['barbell', 'dumbbell', 'bench', 'pullup_bar', 'band']]
const PAIRS: [string, string, string][] = [['full', 'FULL_A', 'FULL_B'], ['upper', 'UPPER_HEAVY', 'UPPER_HYPER'], ['lower', 'LOWER_POWER', 'LOWER_HYPER'],
  ['push', 'PUSH_HEAVY', 'PUSH_HYPER'], ['pull', 'PULL_HEAVY', 'PULL_HYPER'], ['legs', 'LEGS_POWER', 'LEGS_HYPER']]

const ids = (focus: string, key: string, ctx: Parameters<typeof buildExercises>[4]) =>
  buildExercises(focus, SESSION_TYPES[key].style, [], [], ctx, undefined, [], variantOf(key)).map(e => e.id)
const overlap = (a: string[], b: string[]) => a.filter(i => b.includes(i)).length / Math.max(1, Math.min(a.length, b.length))

describe('variantes A/B (heavy/hyper) : séances qui doivent différer', () => {
  for (const kit of KITS) for (const [focus, ka, kb] of PAIRS) {
    it(`maison ${kit.join('+')} · ${focus} : ≤ 50 % d'exos communs`, () => {
      const ctx = { location: 'home' as const, homeGear: kit }
      expect(overlap(ids(focus, ka, ctx), ids(focus, kb, ctx))).toBeLessThanOrEqual(0.5)
    })
  }
  for (const [focus, ka, kb] of PAIRS) {
    it(`salle · ${focus} : variantes distinctes`, () => {
      const ctx = { location: 'gym' as const }
      const a = ids(focus, ka, ctx), b = ids(focus, kb, ctx)
      expect(a).not.toEqual(b)
      expect(overlap(a, b)).toBeLessThanOrEqual(0.8)
    })
  }
  it('Full Body maison : chaque variante couvre squat/hinge, poussée, tirage, core', () => {
    const ctx = { location: 'home' as const, homeGear: KITS[0] }
    for (const k of ['FULL_A', 'FULL_B']) {
      const g = new Set(buildExercises('full', SESSION_TYPES[k].style, [], [], ctx, undefined, [], variantOf(k)).map(e => e.group))
      for (const x of ['Chest', 'Back', 'Core']) expect(g.has(x)).toBe(true)
      expect(g.has('Quads') || g.has('Hamstrings')).toBe(true)
    }
  })
})

import { buildSessionFromType } from '../../src/algo/sessionBuilder'
describe('séance choisie à la main', () => {
  it('Full Body A et B maison diffèrent aussi via buildSessionFromType', () => {
    const ctx = { location: 'home' as const, homeGear: KITS[0] }
    const a = buildSessionFromType('FULL_A', [], 'good', false, ctx).exercises.map(e => e.id)
    const b = buildSessionFromType('FULL_B', [], 'good', false, ctx).exercises.map(e => e.id)
    expect(overlap(a, b)).toBeLessThanOrEqual(0.5)
  })
})
