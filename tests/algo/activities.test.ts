import { describe, it, expect } from 'vitest'
import { activityRecoveryHours, activityHoursEquivalent, activityWeekVolume } from '../../src/algo/activities'
import { hoursSinceGroupTrained, pickNextSessionType } from '../../src/algo/sessionPicker'
import { rollingWeekVolume } from '../../src/algo/volume'
import { buildNextSession } from '../../src/algo/sessionBuilder'
import { SPORTS, SPORT_IDS } from '../../src/data/sports'
import type { Activity } from '../../src/data/sports'
import { SPLIT_GROUPS, SPLITS } from '../../src/data/constants'
import { DEFAULT_SETTINGS, daysAgoISO, makeSession } from '../helpers'
import { translate } from '../../src/i18n'

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600000).toISOString()
const act = (o: Partial<Activity>): Activity => ({ id: 'a', date: hoursAgo(2), sport: 'run', minutes: 60, intensity: 'moderate', ...o })

describe('table des sports', () => {
  it('ne cite que des groupes musculaires de l\'appli, poids entre 0 et 1', () => {
    const groups = new Set<string>([...SPLIT_GROUPS.UPPER, ...SPLIT_GROUPS.LOWER, 'Core'])
    for (const id of SPORT_IDS) {
      for (const [g, w] of Object.entries(SPORTS[id].load)) {
        expect(groups.has(g), `${id}.${g}`).toBe(true)
        expect(w).toBeGreaterThan(0); expect(w).toBeLessThanOrEqual(1)
      }
      for (const g of Object.keys(SPORTS[id].setsPerHour ?? {})) expect(groups.has(g), `${id}.${g}`).toBe(true)
    }
  })
  it('chaque sport a son libellé fr, en et pt', () => {
    for (const id of SPORT_IDS) for (const l of ['fr', 'en', 'pt'] as const) expect(translate(l, `sport.${id}` as const)).toBeTruthy()
  })
})

describe('récup après une activité', () => {
  it('course modérée 1 h : ~31 h sur quadris/mollets, rien sur le haut du corps', () => {
    const a = act({})
    expect(activityRecoveryHours(a, 'Quads')).toBeCloseTo(31.2, 1)
    expect(activityRecoveryHours(a, 'Chest')).toBe(0)
  })
  it('vélo facile 45 min : négligeable (< 12 h)', () => {
    expect(activityRecoveryHours(act({ sport: 'bike', intensity: 'easy', minutes: 45 }), 'Quads')).toBe(0)
  })
  it('la course pèse plus que le vélo à effort égal (impacts)', () => {
    const run = activityRecoveryHours(act({ sport: 'run', intensity: 'hard' }), 'Quads')
    const bike = activityRecoveryHours(act({ sport: 'bike', intensity: 'hard' }), 'Quads')
    expect(run).toBeGreaterThan(bike)
  })
  it('plafonnée à 72 h', () => {
    expect(activityRecoveryHours(act({ sport: 'trail', intensity: 'hard', minutes: 300 }), 'Quads')).toBe(72)
  })
  it('escalade dure → dos/biceps pas reposés 20 h après, reposés à 40 h', () => {
    const a = (h: number) => act({ sport: 'climb', intensity: 'hard', date: hoursAgo(h) })
    expect(hoursSinceGroupTrained([], 'Back', [a(20)])).toBeLessThan(48)
    expect(hoursSinceGroupTrained([], 'Back', [a(40)])).toBeGreaterThanOrEqual(48)
    expect(hoursSinceGroupTrained([], 'Chest', [a(20)])).toBe(Infinity)
  })
  it('une activité future est ignorée', () => {
    expect(activityHoursEquivalent([act({ date: hoursAgo(-5) })], 'Quads')).toBe(Infinity)
  })
})

describe('choix de séance', () => {
  it('après une course dure hier, le haut du corps passe avant le bas', () => {
    const sessions = [makeSession({ date: daysAgoISO(4), focus: 'upper', muscleGroups: ['Chest', 'Back', 'Shoulders', 'Triceps', 'Biceps'] })]
    const pick = pickNextSessionType(sessions, SPLITS.UPPER_LOWER, [act({ intensity: 'hard', minutes: 75, date: hoursAgo(18) })])
    expect(pick.focus).toBe('upper')
  })
  it('repos strict : les groupes encore fatigués par l\'activité sont retirés, avec le sport dans la note', () => {
    const s = buildNextSession([], { ...DEFAULT_SETTINGS, weeklyTarget: 2 }, {
      split: SPLITS.FULL_BODY,
      activities: [act({ sport: 'run', intensity: 'hard', minutes: 75, date: hoursAgo(10) })],
    })
    expect(s.exercises.some(e => e.group === 'Quads')).toBe(false)
    expect(s.note ?? '').toMatch(/COURSE|RUNNING/)
  })
})

describe('volume 7 j', () => {
  it('l\'escalade compte des séries de dos/biceps, la course aucune', () => {
    const v = activityWeekVolume([act({ sport: 'climb', minutes: 90 }), act({ id: 'b', sport: 'run' })])
    expect(v.Back).toBeCloseTo(6); expect(v.Biceps).toBeCloseTo(4.5)
    expect(v.Quads).toBeUndefined()
  })
  it('plafond de 6 séries par activité et par groupe', () => {
    expect(activityWeekVolume([act({ sport: 'climb', intensity: 'hard', minutes: 180 })]).Back).toBe(6)
  })
  it('s\'ajoute au volume des séances', () => {
    const v = rollingWeekVolume([], Date.now(), [act({ sport: 'climb', minutes: 60 })])
    expect(v.Back).toBeCloseTo(4)
  })
  it('activité de plus de 7 j ignorée', () => {
    expect(activityWeekVolume([act({ sport: 'climb', date: daysAgoISO(8) })])).toEqual({})
  })
})
