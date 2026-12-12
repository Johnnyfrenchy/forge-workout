import { describe, it, expect } from 'vitest'
import { computeProgression, loadStep, roundLoad } from '../../src/algo/progression'
import { makeLoggedEx } from '../helpers'

describe('computeProgression', () => {
  it('returns no weight suggestion for first time', () => {
    const res = computeProgression(null, '5-6', 4)
    expect(res.suggestedWeight).toBeNull()
    expect(res.note).toMatch(/première/i)
  })

  it('increments weight when all reps hit top + RPE ok', () => {
    const last = makeLoggedEx({ weight: 80, reps: [6, 6, 6, 6], rpe: 8 })
    const res = computeProgression(last, '5-6', 4)
    expect(res.suggestedWeight).toBe(82.5)
    expect(res.note).toMatch(/\+2\.5/)
  })

  it('uses 1.25kg step when weight < 60kg and equipment unknown', () => {
    const last = makeLoggedEx({ weight: 40, reps: [6, 6, 6, 6], rpe: 7 })
    const res = computeProgression(last, '5-6', 4)
    expect(res.suggestedWeight).toBe(41.25)
  })

  it('holds weight when RPE too high', () => {
    const last = makeLoggedEx({ weight: 80, reps: [6, 6, 6, 6], rpe: 9 })
    const res = computeProgression(last, '5-6', 4)
    expect(res.suggestedWeight).toBe(80)
    expect(res.note).toMatch(/hold/i)
  })

  it('holds weight when reps below top', () => {
    const last = makeLoggedEx({ weight: 80, reps: [5, 5, 5, 5], rpe: 8 })
    const res = computeProgression(last, '5-6', 4)
    expect(res.suggestedWeight).toBe(80)
    expect(res.note).toMatch(/\+1 rep/i)
  })
})

describe('progression selon le matériel', () => {
  it('paliers réalistes', () => {
    expect(loadStep('barbell', 40)).toBe(2.5)
    expect(loadStep('dumbbell', 12)).toBe(2)
    expect(loadStep('dumbbell', 24)).toBe(2.5)
    expect(loadStep('machine', 50)).toBe(5)
    expect(loadStep('cable', 30)).toBe(2.5)
    expect(loadStep('kettlebell', 16)).toBe(4)
  })

  it('barre < 60 kg : +2,5 kg (plus de 1,25 kg irréaliste)', () => {
    const last = makeLoggedEx({ weight: 40, reps: [6, 6, 6, 6], rpe: 7 })
    expect(computeProgression(last, '5-6', 4, 'barbell').suggestedWeight).toBe(42.5)
  })

  it('gros saut (haltères 8 → 10 kg) : fourchette élargie avant de monter', () => {
    const topped = makeLoggedEx({ weight: 8, reps: [12, 12, 12], rpe: 7 })
    const hold = computeProgression(topped, '10-12', 3, 'dumbbell')
    expect(hold.suggestedWeight).toBe(8)
    expect(hold.repsTarget).toBe('10-15')
    const done = makeLoggedEx({ weight: 8, reps: [15, 15, 15], rpe: 8 })
    const up = computeProgression(done, '10-12', 3, 'dumbbell')
    expect(up.suggestedWeight).toBe(10)
    expect(up.repsTarget).toBeUndefined()
  })

  it('petit saut relatif : double progression classique', () => {
    const last = makeLoggedEx({ weight: 30, reps: [12, 12, 12], rpe: 8 })
    const res = computeProgression(last, '8-12', 3, 'dumbbell')
    expect(res.suggestedWeight).toBe(32.5)
    expect(res.repsTarget).toBeUndefined()
  })

  it('machine : palier de 5 kg', () => {
    const last = makeLoggedEx({ weight: 60, reps: [12, 12, 12], rpe: 7 })
    expect(computeProgression(last, '8-12', 3, 'machine').suggestedWeight).toBe(65)
  })

  it('série allégée : pas de montée tant que toutes les séries ne sont pas à la charge de travail', () => {
    const last = makeLoggedEx({ weight: 80, reps: [6, 6, 6, 6], rpe: 7, weights: [80, 80, 75, 75] })
    expect(computeProgression(last, '5-6', 4, 'barbell').suggestedWeight).toBe(80)
    const ok = makeLoggedEx({ weight: 80, reps: [6, 6, 6, 6], rpe: 7, weights: [80, 80, 80, 80] })
    expect(computeProgression(ok, '5-6', 4, 'barbell').suggestedWeight).toBe(82.5)
  })

  it('arrondi reprise / deload au palier du matériel', () => {
    expect(roundLoad(10 * 0.85, 'dumbbell')).toBe(8)
    expect(roundLoad(62 * 0.8, 'machine')).toBe(50)
    expect(roundLoad(24 * 0.6, 'kettlebell')).toBe(16)
  })
})
