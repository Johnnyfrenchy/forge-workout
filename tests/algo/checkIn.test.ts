// Check-in avant séance : lieu, énergie, temps dispo.
import { describe, it, expect } from 'vitest'
import { applyEnergyAdjustment, fitToTime, estimateMinutes, isCheckInFresh, CHECKIN_TTL_MS } from '../../src/algo/checkIn'
import { buildNextSession, estimateDuration } from '../../src/algo/sessionBuilder'
import type { ExerciseEntry, Session } from '../../src/data/constants'
import { makeSession, daysAgoISO, DEFAULT_SETTINGS } from '../helpers'

const ex = (o: Partial<ExerciseEntry> = {}): ExerciseEntry => ({
  id: 'bb_squat', name: 'Back Squat', group: 'Quads', role: 'compound', tier: 'primary',
  equipment: 'barbell', style: 'hyper', sets: 4, repsTarget: '8-10', repUnit: 'reps',
  restSeconds: 120, rpeTarget: 8, suggestedWeight: null, lastSession: null, notes: '', ...o,
})

// Upper complet : 2 poly par groupe principal + isolations + finisher
const upper = (): ExerciseEntry[] => [
  ex({ id: 'bench', group: 'Chest', tier: 'primary', sets: 4, restSeconds: 180 }),
  ex({ id: 'incl_db', group: 'Chest', tier: 'secondary', sets: 3 }),
  ex({ id: 'row', group: 'Back', tier: 'primary', sets: 4, restSeconds: 180 }),
  ex({ id: 'lat', group: 'Back', tier: 'secondary', sets: 3 }),
  ex({ id: 'ohp', group: 'Shoulders', tier: 'secondary', sets: 3 }),
  ex({ id: 'lat_raise', group: 'Shoulders', role: 'isolation', tier: 'accessory', sets: 3, restSeconds: 90 }),
  ex({ id: 'pushdown', group: 'Triceps', role: 'isolation', tier: 'accessory', sets: 3, restSeconds: 90 }),
  ex({ id: 'curl', group: 'Biceps', role: 'isolation', tier: 'accessory', sets: 3, restSeconds: 90 }),
  ex({ id: 'plank', group: 'Core', role: 'isolation', tier: 'core', sets: 3, restSeconds: 45 }),
]

// 12+ séances régulières : hors rampe d'onboarding, pas de pause
const veteran = (): Session[] =>
  Array.from({ length: 14 }, (_, i) => makeSession({ date: daysAgoISO(2 + i * 2), completed: true }))

describe('énergie', () => {
  it('ok / haute : séance inchangée', () => {
    const exs = upper()
    expect(applyEnergyAdjustment(exs, 'ok')).toBe(exs)
    expect(applyEnergyAdjustment(exs, 'high')).toBe(exs)
  })

  it('basse : RPE -1 et volume ×0,75, min 2 séries', () => {
    const r = applyEnergyAdjustment([ex({ sets: 4, rpeTarget: 8 }), ex({ id: 'b', sets: 2 })], 'low')
    expect(r[0].sets).toBe(3)
    expect(r[0].rpeTarget).toBe(7)
    expect(r[1].sets).toBe(2)
    expect(r[0].progressionNote).toMatch(/Énergie basse/)
  })

  it('basse : RPE jamais sous 5,5', () => {
    expect(applyEnergyAdjustment([ex({ rpeTarget: 6 })], 'low')[0].rpeTarget).toBe(5.5)
  })

  it('basse : pas de double peine sur un exo déjà allégé (reprise, deload)', () => {
    const r = applyEnergyAdjustment([ex({ sets: 4, recoveryAdjusted: true }), ex({ sets: 4, deloadAdjusted: true })], 'low')
    expect(r.map(e => e.sets)).toEqual([4, 4])
  })
})

describe('temps dispo', () => {
  it('pas de limite ou séance déjà assez courte : inchangée', () => {
    const exs = upper()
    expect(fitToTime(exs, null)).toBe(exs)
    expect(fitToTime(exs, 999)).toBe(exs)
  })

  for (const minutes of [30, 45, 60]) {
    it(`${minutes} min : tient dans le temps, chaque groupe travaillé en poly le reste`, () => {
      const exs = upper()
      const r = fitToTime(exs, minutes)
      expect(estimateMinutes(r)).toBeLessThanOrEqual(minutes)
      const groups = new Set(exs.filter(e => e.role === 'compound' && e.group !== 'Core').map(e => e.group))
      for (const g of groups) expect(r.some(e => e.group === g && e.role === 'compound'), g).toBe(true)
      for (const p of exs.filter(e => e.tier === 'primary')) expect(r.map(e => e.id)).toContain(p.id)
      for (const e of r) expect(e.sets).toBeGreaterThanOrEqual(2)
    })
  }

  it('coupe d’abord les isolations des groupes déjà couverts, garde l’ordre', () => {
    const exs = [
      ex({ id: 'bench', group: 'Chest', sets: 3, restSeconds: 120 }),
      ex({ id: 'fly', group: 'Chest', role: 'isolation', tier: 'accessory', sets: 3, restSeconds: 90 }),
      ex({ id: 'curl', group: 'Biceps', role: 'isolation', tier: 'accessory', sets: 3, restSeconds: 90 }),
    ]
    // 7.5 + 6 + 6 = 19.5 min → 20 ; limite 14 : retirer fly suffit
    const r = fitToTime(exs, 14)
    expect(r.map(e => e.id)).toEqual(['bench', 'curl'])
  })

  it('garde le finisher core tant que possible, le retire avant les isolations restantes', () => {
    const exs = [
      ex({ id: 'bench', group: 'Chest', sets: 2, restSeconds: 120 }),
      ex({ id: 'curl', group: 'Biceps', role: 'isolation', tier: 'accessory', sets: 2, restSeconds: 90 }),
      ex({ id: 'plank', group: 'Core', role: 'isolation', tier: 'core', sets: 2, restSeconds: 45 }),
    ]
    // 5 + 4 + 2.5 = 11.5 → 12 ; limite 10 → retirer le core
    expect(fitToTime(exs, 10).map(e => e.id)).toEqual(['bench', 'curl'])
  })

  it('note les séries réduites', () => {
    const r = fitToTime(upper(), 30)
    expect(r.some(e => /Format 30 min/.test(e.progressionNote ?? ''))).toBe(true)
  })
})

describe('buildNextSession + check-in', () => {
  it('sans check-in : comportement inchangé', () => {
    const s = buildNextSession(veteran(), DEFAULT_SETTINGS)
    expect(s.checkIn).toBeUndefined()
  })

  it('30 min : séance ≤ 30 min, au moins un poly par groupe principal conservé', () => {
    const sessions = veteran()
    const full = buildNextSession(sessions, DEFAULT_SETTINGS, { split: 'Upper/Lower' })
    const short = buildNextSession(sessions, DEFAULT_SETTINGS, { split: 'Upper/Lower', checkIn: { energy: 'ok', minutes: 30 } })
    expect(estimateDuration(short)).toBeLessThanOrEqual(30)
    const fullCompoundGroups = new Set(full.exercises.filter(e => e.role === 'compound' && e.group !== 'Core').map(e => e.group))
    const shortGroups = new Set(short.exercises.map(e => e.group))
    for (const g of fullCompoundGroups) expect(shortGroups, g).toContain(g)
    expect(short.checkIn).toEqual({ energy: 'ok', minutes: 30 })
  })

  it('énergie basse : moins de volume et RPE plus bas', () => {
    const sessions = veteran()
    const ok = buildNextSession(sessions, DEFAULT_SETTINGS, { split: 'Upper/Lower', checkIn: { energy: 'ok', minutes: null } })
    const low = buildNextSession(sessions, DEFAULT_SETTINGS, { split: 'Upper/Lower', checkIn: { energy: 'low', minutes: null } })
    expect(low.plannedVolume!).toBeLessThan(ok.plannedVolume!)
    const avg = (s: Session) => s.exercises.reduce((a, e) => a + e.rpeTarget, 0) / s.exercises.length
    expect(avg(low)).toBeLessThan(avg(ok))
  })

  it('maison : le lieu du check-in (settings.location) pilote le matériel', () => {
    const s = buildNextSession(veteran(), { ...DEFAULT_SETTINGS, location: 'home', homeGear: [] }, { checkIn: { energy: 'ok', minutes: 45 } })
    expect(s.location).toBe('home')
    expect(s.exercises.some(e => e.equipment === 'machine' || e.equipment === 'barbell' || e.equipment === 'cable')).toBe(false)
  })
})

describe('fraîcheur du check-in', () => {
  const now = Date.parse('2026-12-11T10:00:00Z')
  const at = (msAgo: number) => new Date(now - msAgo).toISOString()

  it('pas de check-in → à demander', () => {
    expect(isCheckInFresh(undefined, null, now)).toBe(false)
  })
  it('récent et aucune séance depuis → valable', () => {
    expect(isCheckInFresh({ energy: 'ok', minutes: 45, at: at(60_000) }, now - 86_400_000, now)).toBe(true)
  })
  it('expiré après 3 h', () => {
    expect(isCheckInFresh({ energy: 'ok', minutes: 45, at: at(CHECKIN_TTL_MS + 1) }, null, now)).toBe(false)
  })
  it('une séance terminée depuis → redemander', () => {
    expect(isCheckInFresh({ energy: 'ok', minutes: 45, at: at(60 * 60_000) }, now - 60_000, now)).toBe(false)
  })
})
