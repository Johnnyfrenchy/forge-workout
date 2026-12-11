// Corrections issues de l'audit scientifique (2026-12).
import { describe, it, expect } from 'vitest'
import { restSecondsFor } from '../../src/algo/rest'
import { applyOnboardingRamp, applyTrainingRamp, getReturnRampPhase } from '../../src/algo/recovery'
import { hadRecentBreak, shouldProposeDeload } from '../../src/algo/deload'
import { buildExercises } from '../../src/algo/exerciseSelector'
import { EXERCISES } from '../../src/data/exercises'
import type { ExerciseEntry } from '../../src/data/constants'
import { makeSession, daysAgoISO, makeLoggedEx, DEFAULT_SETTINGS } from '../helpers'

const ex = (o: Partial<ExerciseEntry> = {}): ExerciseEntry => ({
  id: 'bb_squat', name: 'Back Squat', group: 'Quads', role: 'compound', tier: 'primary',
  equipment: 'barbell', style: 'heavy', sets: 4, repsTarget: '5-6', repUnit: 'reps',
  restSeconds: 180, rpeTarget: 8.5, suggestedWeight: null, lastSession: null, notes: '', ...o,
})

const total = (exs: ExerciseEntry[]) => exs.filter(e => e.group !== 'Core').reduce((s, e) => s + e.sets, 0)
const main = (exs: ExerciseEntry[]) => exs.filter(e => e.group !== 'Core')

describe('restSecondsFor', () => {
  it('suit le type de mouvement', () => {
    expect(restSecondsFor({ group: 'Quads', role: 'compound', repsTarget: '5-6' })).toBe(180)
    expect(restSecondsFor({ group: 'Quads', role: 'compound', repsTarget: '8-10' })).toBe(120)
    expect(restSecondsFor({ group: 'Biceps', role: 'isolation', repsTarget: '10-12' })).toBe(90)
    expect(restSecondsFor({ group: 'Calves', role: 'isolation', repsTarget: '10-15' })).toBe(90)
    expect(restSecondsFor({ group: 'Core', role: 'isolation', repsTarget: '30-45' })).toBe(45)
  })
})

describe('rampe — repos recalculés quand les reps changent', () => {
  it('squat heavy 5-6 → 8-10 reps passe à 120 s', () => {
    const r = applyOnboardingRamp([ex()], 0)[0]
    expect(r.repsTarget).toBe('8-10')
    expect(r.restSeconds).toBe(120)
  })
  it('isolation heavy 6-8 → 8-12 passe à 90 s', () => {
    const r = applyOnboardingRamp([ex({ id: 'skull', group: 'Triceps', role: 'isolation', tier: 'secondary', repsTarget: '6-8', restSeconds: 150 })], 0)[0]
    expect(r.restSeconds).toBe(90)
  })
  it('repos inchangé si les reps ne changent pas (phase 3)', () => {
    expect(applyOnboardingRamp([ex()], 6)[0].restSeconds).toBe(180)
  })
})

describe('rampe — nb d\'exos et de sets par phase', () => {
  for (const focus of ['upper', 'lower', 'push', 'pull', 'legs', 'full']) {
    for (const style of ['heavy', 'hyper'] as const) {
      it(`${focus} ${style} : ≤ 4 exos / 8 sets en phase 1, finisher 1×2`, () => {
        const r = applyOnboardingRamp(buildExercises(focus, style, []), 0)
        expect(main(r).length).toBeLessThanOrEqual(4)
        expect(total(r)).toBeLessThanOrEqual(8)
        const core = r.filter(e => e.group === 'Core')
        expect(core.length).toBe(1)
        expect(core[0].sets).toBe(2)
      })
      it(`${focus} ${style} : ≤ 4 exos / 10 sets en phase 2, ≤ 5 / 14 en phase 3`, () => {
        const p2 = applyOnboardingRamp(buildExercises(focus, style, []), 3)
        expect(main(p2).length).toBeLessThanOrEqual(4)
        expect(total(p2)).toBeLessThanOrEqual(10)
        const p3 = applyOnboardingRamp(buildExercises(focus, style, []), 6)
        expect(main(p3).length).toBeLessThanOrEqual(5)
        expect(total(p3)).toBeLessThanOrEqual(14)
      })
    }
  }
  it('phase 1 : 2 poly + 2 isolation sur des groupes variés', () => {
    const r = main(applyOnboardingRamp(buildExercises('upper', 'hyper', []), 0))
    expect(r.filter(e => e.role === 'compound').length).toBe(2)
    expect(r.filter(e => e.role === 'isolation').length).toBe(2)
    expect(new Set(r.map(e => e.group)).size).toBeGreaterThanOrEqual(3)
  })
  it('phase 4 : séance nominale (pas de coupe d\'exos)', () => {
    const base = buildExercises('upper', 'hyper', [])
    expect(applyOnboardingRamp(base, 9).length).toBe(base.length)
  })
})

describe('reprise après pause', () => {
  const regular = (offset: number) => Array.from({ length: 15 }, (_, i) => makeSession({ date: daysAgoISO(offset + i * 2) }))

  it('aucune pause → null', () => {
    expect(getReturnRampPhase(regular(1))).toBeNull()
  })
  it('pause ≥ 14 j → phase 3 (index 2)', () => {
    expect(getReturnRampPhase(regular(15))).toBe(2)
  })
  it('pause ≥ 28 j → phase 2 (index 1)', () => {
    expect(getReturnRampPhase(regular(30))).toBe(1)
  })
  it('encore active à la 2e séance après la pause, plus à la 3e', () => {
    const one = [makeSession({ date: daysAgoISO(1) }), ...regular(20)]
    expect(getReturnRampPhase(one)).toBe(2)
    const two = [makeSession({ date: daysAgoISO(1) }), makeSession({ date: daysAgoISO(2) }), ...regular(20)]
    expect(getReturnRampPhase(two)).toBeNull()
  })
  it('applyTrainingRamp applique la rampe hors onboarding', () => {
    const r = applyTrainingRamp(buildExercises('upper', 'hyper', []), regular(30))
    expect(main(r).length).toBeLessThanOrEqual(4)
    expect(r[0].progressionNote).toContain('Reprise après pause')
  })
  it('onboarding plus prudent que la reprise → onboarding gagne', () => {
    const sessions = [makeSession({ date: daysAgoISO(20) })] // 1 séance, puis pause 20 j
    const r = applyTrainingRamp([ex()], sessions)
    expect(r[0].progressionNote).toContain('Séance 2/12')
  })
})

describe('deload bloqué après une pause', () => {
  const heavyWeek = (weeksAgo: number) =>
    [0, 1, 2].map(d => makeSession({ date: daysAgoISO(weeksAgo * 7 + d * 2 + 1), loggedExercises: [makeLoggedEx({ rpe: 9 })] }))

  it('détecte une pause ≥ 7 j dans les 21 derniers jours', () => {
    expect(hadRecentBreak([makeSession({ date: daysAgoISO(1) }), makeSession({ date: daysAgoISO(10) })])).toBe(true)
    expect(hadRecentBreak([makeSession({ date: daysAgoISO(1) }), makeSession({ date: daysAgoISO(4) }), makeSession({ date: daysAgoISO(8) })])).toBe(false)
  })
  it('pas de deload proposé si pause récente', () => {
    const sessions = [...heavyWeek(0), ...heavyWeek(2), ...heavyWeek(3)]
    expect(hadRecentBreak(sessions)).toBe(true)
    expect(shouldProposeDeload(sessions, DEFAULT_SETTINGS)).toBe(false)
  })
})

describe('tier core', () => {
  it('tous les exos Core sont en tier core, aucun en primary', () => {
    for (const e of EXERCISES.filter(x => x.group === 'Core')) expect(e.tier, e.id).toBe('core')
  })
  it('Plank : 30-45 s, repos 45 s, jamais de paramètres heavy', () => {
    for (const style of ['heavy', 'hyper'] as const) {
      const core = buildExercises('upper', style, []).filter(e => e.group === 'Core')
      expect(core.length).toBe(1)
      expect(core[0].restSeconds).toBe(45)
      expect(core[0].repsTarget).not.toBe('5-6')
    }
  })
})

describe('repos hyper', () => {
  it('isolation hyper à 90 s (plus de 60 s)', () => {
    const exs = buildExercises('upper', 'hyper', []).filter(e => e.group !== 'Core')
    for (const e of exs) expect(e.restSeconds, e.id).toBeGreaterThanOrEqual(90)
  })
})
