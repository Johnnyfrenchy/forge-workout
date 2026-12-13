import { describe, it, expect } from 'vitest'
import { e1rm, setWeights, logVolume, computeRecords, sessionPRs, rebuildLog, applySessionEdit } from '../../src/algo/history'
import { sanitizeSessions } from '../../src/algo/sanitize'
import { makeSession, makeLoggedEx, daysAgoISO } from '../helpers'
import type { LoggedExercise } from '../../src/data/constants'

// makeLoggedEx remplace weight: null par 80
const bw = (o: Partial<LoggedExercise>): LoggedExercise => ({ ...makeLoggedEx(o), weight: null })

describe('1RM estimé (Epley)', () => {
  it('1 rep = la charge, 5 reps à 100 kg ≈ 116,7', () => {
    expect(e1rm(100, 1)).toBe(100)
    expect(e1rm(100, 5)).toBe(116.7)
  })
  it('pas d’estimation sans charge, à 0 rep ou au-delà de 12 reps', () => {
    expect(e1rm(null, 5)).toBeNull()
    expect(e1rm(0, 5)).toBeNull()
    expect(e1rm(60, 0)).toBeNull()
    expect(e1rm(60, 13)).toBeNull()
  })
})

describe('charges par série', () => {
  it('utilise weights si aligné, sinon la charge de travail', () => {
    expect(setWeights(makeLoggedEx({ weight: 85, reps: [8, 6], weights: [80, 85] }))).toEqual([80, 85])
    expect(setWeights(makeLoggedEx({ weight: 80, reps: [5, 5] }))).toEqual([80, 80])
  })
  it('tonnage série par série', () => {
    expect(logVolume(makeLoggedEx({ weight: 85, reps: [8, 6], weights: [80, 85] }))).toBe(80 * 8 + 85 * 6)
  })
})

describe('records', () => {
  const s1 = makeSession({ id: 'a', date: daysAgoISO(10), loggedExercises: [
    makeLoggedEx({ id: 'bb_bench', weight: 80, reps: [5, 5, 5] }),
    bw({ id: 'pullup', name: 'Pull-up', group: 'Back', reps: [8, 7] }),
  ] })
  const s2 = makeSession({ id: 'b', date: daysAgoISO(5), loggedExercises: [
    makeLoggedEx({ id: 'bb_bench', weight: 85, reps: [5, 4], weights: [85, 85] }),
    bw({ id: 'pullup', name: 'Pull-up', group: 'Back', reps: [10, 8] }),
  ] })
  const s3 = makeSession({ id: 'c', date: daysAgoISO(1), loggedExercises: [
    makeLoggedEx({ id: 'bb_bench', weight: 82.5, reps: [5, 5] }),
  ] })
  // Ordre du store : récent → ancien
  const sessions = [s3, s2, s1]

  it('meilleur 1RM estimé, plus lourd, record de reps sans charge', () => {
    const recs = computeRecords(sessions)
    const bench = recs.find(r => r.id === 'bb_bench')!
    expect(bench.bestE1rm?.value).toBe(e1rm(85, 5))
    expect(bench.bestE1rm?.sessionId).toBe('b')
    expect(bench.maxWeight?.kg).toBe(85)
    expect(bench.sessions).toBe(3)
    expect(bench.trend.map(p => p.value)).toEqual([e1rm(80, 5), e1rm(85, 5), e1rm(82.5, 5)])
    const pull = recs.find(r => r.id === 'pullup')!
    expect(pull.bestE1rm).toBeNull()
    expect(pull.maxReps?.reps).toBe(10)
    // Plus récemment travaillé en premier
    expect(recs[0].id).toBe('bb_bench')
  })

  it('record battu signalé, jamais à la 1re fois ni sans progrès', () => {
    const prs = sessionPRs(sessions)
    expect(prs.get('a')).toBeUndefined()
    expect([...(prs.get('b') ?? [])].sort()).toEqual(['bb_bench', 'pullup'])
    expect(prs.get('c')).toBeUndefined()
  })

  it('ignore les séances non terminées et les charges absurdes', () => {
    const open = makeSession({ id: 'x', completed: false, loggedExercises: [makeLoggedEx({ weight: 200, reps: [5] })] })
    const typo = makeSession({ id: 'y', loggedExercises: [makeLoggedEx({ weight: 8000, reps: [5] })] })
    const bench = computeRecords([open, typo, ...sessions]).find(r => r.id === 'bb_bench')!
    expect(bench.maxWeight?.kg).toBe(85)
  })

  it('gainage chronométré : record en secondes, pas de 1RM', () => {
    const s = makeSession({
      exercises: [{ id: 'plank', group: 'Core', repUnit: 'sec' } as never],
      loggedExercises: [bw({ id: 'plank', name: 'Plank', group: 'Core', reps: [45, 60] })],
    })
    const r = computeRecords([s]).find(x => x.id === 'plank')!
    expect(r.unit).toBe('sec')
    expect(r.maxReps?.reps).toBe(60)
  })
})

describe('édition d’une séance', () => {
  const orig = makeLoggedEx({ id: 'bb_bench', weight: 80, reps: [5, 5, 5], rpe: 8 })

  it('reconstruit charge de travail et charges par série', () => {
    const l = rebuildLog(orig, { id: 'bb_bench', rpe: 8.3, sets: [{ weight: 80, reps: 6 }, { weight: 82.5, reps: 5 }] })!
    expect(l.reps).toEqual([6, 5])
    expect(l.weights).toEqual([80, 82.5])
    expect(l.weight).toBe(82.5)
    expect(l.rpe).toBe(8.5)
  })

  it('séries sans charge : pas de weights, charge de travail = max connu', () => {
    const l = rebuildLog({ ...orig, weights: [80, 80, 80] }, { id: 'bb_bench', rpe: null, sets: [{ weight: null, reps: 10 }, { weight: 10, reps: 8 }] })!
    expect(l.weights).toBeUndefined()
    expect(l.weight).toBe(10)
    expect(l.rpe).toBeNull()
  })

  it('exo vidé ou absent de l’édition = retiré ; note, date et editedAt appliqués', () => {
    const s = makeSession({ id: 's', date: daysAgoISO(3), sessionNote: 'old', loggedExercises: [
      orig, makeLoggedEx({ id: 'row', name: 'Row', group: 'Back' }), makeLoggedEx({ id: 'curl', name: 'Curl', group: 'Biceps' }),
    ] })
    const date = daysAgoISO(4)
    const now = new Date()
    const out = applySessionEdit(s, {
      date, note: '  ',
      exercises: [{ id: 'bb_bench', rpe: 7, sets: [{ weight: 90, reps: 3 }] }, { id: 'row', rpe: 7, sets: [] }],
    }, now)
    expect(out.loggedExercises?.map(l => l.id)).toEqual(['bb_bench'])
    expect(out.date).toBe(date)
    expect(out.sessionNote).toBeUndefined()
    expect(out.editedAt).toBe(now.toISOString())
    expect(out.id).toBe('s')
    expect(out.completed).toBe(true)
    // L'algo relit la séance modifiée telle quelle
    expect(sanitizeSessions([out])[0].loggedExercises?.[0]).toMatchObject({ weight: 90, reps: [3], weights: [90] })
  })

  it('date invalide ignorée', () => {
    const s = makeSession({ loggedExercises: [orig] })
    expect(applySessionEdit(s, { date: 'nope', note: '', exercises: [{ id: 'bb_bench', rpe: 8, sets: [{ weight: 80, reps: 5 }] }] }).date).toBe(s.date)
  })
})
