import { describe, it, expect, afterEach, vi } from 'vitest'
import { pickNextSessionType } from '../../src/algo/sessionPicker'
import { buildNextSession, buildSessionFromType } from '../../src/algo/sessionBuilder'
import { detectMesocycle } from '../../src/algo/frequency'
import { shouldProposeDeload, groupSessionsByWeek, isoWeekKey } from '../../src/algo/deload'
import { pickRotating, buildExercises } from '../../src/algo/exerciseSelector'
import { computeProgression } from '../../src/algo/progression'
import { EXERCISES } from '../../src/data/exercises'
import { SPLITS } from '../../src/data/constants'
import type { Session } from '../../src/data/constants'
import { makeSession, makeLoggedEx, daysAgoISO, DEFAULT_SETTINGS } from '../helpers'

afterEach(() => { vi.useRealTimers() })

/** Séances triées du plus récent au plus ancien, comme les renvoie le store. */
const newestFirst = (s: Session[]) => [...s].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

// ── Les 9 bugs corrigés en avril (85c7225 + 7773939) : non-régression ───────

describe('critique #2 — RPE de la dernière séance dans le choix', () => {
  it('évite le même focus après une séance à RPE ≥ 9', () => {
    const last = makeSession({
      date: daysAgoISO(3), muscleGroups: ['Chest', 'Shoulders', 'Triceps'], type: 'Push Hyper',
      split: SPLITS.PPL, loggedExercises: [makeLoggedEx({ rpe: 9.5 })],
    })
    const picked = pickNextSessionType([last], SPLITS.PPL)
    expect(picked.focus).not.toBe('push')
  })
})

describe('critique #4 — Maintenance : vraie séance de reprise', () => {
  it('construit une séance Full Body avec des exercices', () => {
    const s = buildNextSession([], { ...DEFAULT_SETTINGS, weeklyTarget: 1 })
    expect(s.type).toBe('Reprise Full Body')
    expect(s.exercises.length).toBeGreaterThan(0)
    expect(s.exercises.length).toBeLessThanOrEqual(5)
  })

  it('garde le gainage et un exo par groupe (le slice coupait le core et doublait pecs/dos)', () => {
    const s = buildNextSession([], { ...DEFAULT_SETTINGS, weeklyTarget: 1 })
    const main = s.exercises.filter(e => e.group !== 'Core').map(e => e.group)
    expect(s.exercises.some(e => e.group === 'Core')).toBe(true)
    expect(new Set(main).size).toBe(main.length)
  })

  it('respecte les groupes exclus', () => {
    const s = buildNextSession([], { ...DEFAULT_SETTINGS, weeklyTarget: 1, excludedGroups: ['Chest'] })
    expect(s.exercises.some(e => e.group === 'Chest')).toBe(false)
  })
})

describe('modéré #3 — groupes exclus', () => {
  it('buildNextSession ne propose aucun exo des groupes exclus', () => {
    const s = buildNextSession([], { ...DEFAULT_SETTINGS, excludedGroups: ['Back', 'Biceps'] }, { split: SPLITS.UPPER_LOWER })
    expect(s.exercises.some(e => e.group === 'Back' || e.group === 'Biceps')).toBe(false)
  })

  it('buildSessionFromType (séance choisie à la main) respecte aussi les exclusions', () => {
    const s = buildSessionFromType('UPPER_HEAVY', [], 'good', false, {}, ['Chest'])
    expect(s.exercises.some(e => e.group === 'Chest')).toBe(false)
  })
})

describe('modéré #1 — détection de mésocycle', () => {
  it('détecte 4 semaines consécutives sur le même split', () => {
    const sessions = [0, 7, 14, 21].map(d => makeSession({ date: daysAgoISO(d), split: SPLITS.PPL }))
    const m = detectMesocycle(newestFirst(sessions))
    expect(m.weeks).toBe(4)
    expect(m.active).toBe(true)
  })

  it('une semaine sans séance casse la série', () => {
    const sessions = [0, 7, 21, 28].map(d => makeSession({ date: daysAgoISO(d), split: SPLITS.PPL }))
    const m = detectMesocycle(sessions)
    expect(m.weeks).toBe(2)
    expect(m.active).toBe(false)
  })

  it('pas de bannière si le dernier mésocycle est terminé depuis longtemps', () => {
    const sessions = [60, 67, 74, 81].map(d => makeSession({ date: daysAgoISO(d), split: SPLITS.PPL }))
    expect(detectMesocycle(sessions).active).toBe(false)
  })

  it('trie les semaines correctement (W9 avant W10)', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-03-12T12:00:00')) // jeudi, W11
    const dates = ['2026-03-12', '2026-03-05', '2026-02-26', '2026-02-19'] // W11, W10, W09, W08
    const sessions = dates.map(d => makeSession({ date: `${d}T10:00:00`, split: SPLITS.PPL }))
    expect(detectMesocycle(sessions).weeks).toBe(4)
  })
})

// ── Nouveaux bugs ───────────────────────────────────────────────────────────

describe('semaines ISO au changement d\'année', () => {
  it('le 1er janvier 2027 appartient à 2026-W53', () => {
    expect(isoWeekKey(new Date('2027-01-01T12:00:00'))).toBe('2026-W53')
    expect(isoWeekKey(new Date('2026-12-31T12:00:00'))).toBe('2026-W53')
  })

  it('groupSessionsByWeek regroupe ces deux jours dans la même semaine', () => {
    const byWeek = groupSessionsByWeek([
      makeSession({ date: '2026-12-31T12:00:00' }),
      makeSession({ date: '2027-01-01T12:00:00' }),
    ])
    expect(Object.keys(byWeek)).toEqual(['2026-W53'])
  })
})

describe('deload adaptatif — ordre des semaines', () => {
  const hardWeekSessions = (weeksAgo: number) =>
    [0, 1, 2].map(i => makeSession({
      date: daysAgoISO(weeksAgo * 7 + i),
      loggedExercises: [makeLoggedEx({ rpe: 9 })],
    }))

  it('propose un deload après 3 semaines chargées récentes (store : récent en premier)', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-10T18:00:00')) // jeudi
    const sessions = newestFirst([...hardWeekSessions(0), ...hardWeekSessions(1), ...hardWeekSessions(2)])
    expect(shouldProposeDeload(sessions, DEFAULT_SETTINGS)).toBe(true)
  })

  it('ignore les vieilles semaines chargées quand les récentes sont légères', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-10T18:00:00'))
    const light = [0, 1, 2].map(w => makeSession({ date: daysAgoISO(w * 7), loggedExercises: [makeLoggedEx({ rpe: 6 })] }))
    const oldHard = [...hardWeekSessions(5), ...hardWeekSessions(6), ...hardWeekSessions(7)]
    expect(shouldProposeDeload(newestFirst([...light, ...oldHard]), DEFAULT_SETTINGS)).toBe(false)
  })

  it('pas de deload après une longue pause', () => {
    const oldHard = [...hardWeekSessions(5), ...hardWeekSessions(6), ...hardWeekSessions(7)]
    expect(shouldProposeDeload(newestFirst(oldHard), DEFAULT_SETTINGS)).toBe(false)
  })
})

describe('rotation des exercices — 5 séances les plus récentes', () => {
  it('ignore les vieilles séances même si le tableau est trié du plus récent au plus ancien', () => {
    const chestSecondary = EXERCISES.filter(e => e.group === 'Chest' && e.tier === 'secondary')
    const [a, b] = chestSecondary
    const withEx = (id: string, days: number) => makeSession({
      date: daysAgoISO(days),
      exercises: [{ ...a, id, sets: 3, repsTarget: '8-12', repUnit: 'reps', restSeconds: 90, rpeTarget: 8, suggestedWeight: null, lastSession: null, notes: '' }],
    })
    // Récent : b utilisé. Vieux (au-delà des 5 dernières) : a utilisé.
    const recent = [1, 2, 3, 4, 5].map(d => withEx(b.id, d))
    const old = [30, 31, 32, 33, 34].map(d => withEx(a.id, d))
    const picked = pickRotating(chestSecondary, 'Chest', newestFirst([...recent, ...old]), 'secondary')
    expect(picked?.id).not.toBe(b.id)
  })

  it('fait tourner les exos d\'une séance à l\'autre', () => {
    const first = buildExercises('push', 'hyper', [])
    const done = makeSession({ date: daysAgoISO(3), exercises: first })
    const second = buildExercises('push', 'hyper', [done])
    const ids = (xs: typeof first) => xs.filter(e => e.group === 'Chest').map(e => e.id).join(',')
    expect(ids(second)).not.toBe(ids(first))
  })
})

describe('progression — exercices au poids du corps / chronométrés', () => {
  it('ne suggère pas 1,25 kg sur un gainage', () => {
    const res = computeProgression({ ...makeLoggedEx({ id: 'plank', reps: [60, 60, 60], rpe: 7 }), weight: null }, '30-60', 3)
    expect(res.suggestedWeight).toBeNull()
  })

  it('poids du corps sous le haut du range : vise +1 rep', () => {
    const res = computeProgression({ ...makeLoggedEx({ id: 'dip', reps: [8, 7, 6], rpe: 8 }), weight: null }, '8-12', 3)
    expect(res.suggestedWeight).toBeNull()
    expect(res.note).toMatch(/\+1 rep/)
  })
})

describe('ids de séance', () => {
  it('deux séances du même type le même jour ont des ids distincts', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-10T10:00:00'))
    const a = buildNextSession([], DEFAULT_SETTINGS, { split: SPLITS.UPPER_LOWER })
    vi.setSystemTime(new Date('2026-12-10T18:00:00'))
    const b = buildNextSession([], DEFAULT_SETTINGS, { split: SPLITS.UPPER_LOWER })
    expect(a.sessionKey).toBe(b.sessionKey)
    expect(a.id).not.toBe(b.id)
  })
})
