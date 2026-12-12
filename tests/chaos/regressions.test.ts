// Bugs trouvés par le crash-test (2026-12) : un cas minimal par bug.
import { describe, it, expect, vi, afterEach } from 'vitest'
import { buildNextSession } from '../../src/algo/sessionBuilder'
import { computeProgression, roundLoad } from '../../src/algo/progression'
import { applyDeloadAdjustment } from '../../src/algo/recovery'
import { sanitizeSessions } from '../../src/algo/sanitize'
import { makeSession, makeLoggedEx, DEFAULT_SETTINGS } from '../helpers'
import type { Session, Settings, ExerciseEntry } from '../../src/data/constants'
import type { Activity } from '../../src/data/sports'

const NOW = new Date('2026-12-12T18:00:00Z').getTime()
const H = 3600000
afterEach(() => { vi.useRealTimers() })
const at = (t: number) => { vi.useFakeTimers(); vi.setSystemTime(t) }
const ago = (h: number) => new Date(NOW - h * H).toISOString()

const full = (h: number): Session => makeSession({
  date: ago(h), type: 'Reprise Full Body', split: 'Full Body', focus: 'full', style: 'hyper',
  muscleGroups: ['Chest', 'Back', 'Quads', 'Hamstrings', 'Shoulders', 'Core'],
  exercises: [{ id: 'bb_bench', group: 'Chest', role: 'compound', sets: 2 } as ExerciseEntry],
})

describe('crash-test : régressions', () => {
  it('reprise (fréquence < 1,5/sem) : respecte les 48 h', () => {
    at(NOW)
    // 1 séance il y a 4 h, l'autre il y a 3 semaines : fréquence réelle faible → split Maintenance
    const s = buildNextSession([full(4), full(24 * 21)], { ...DEFAULT_SETTINGS, weeklyTarget: 1 })
    expect(s.type).toBe('rest')
  })

  it('séance datée dans le futur (horloge fausse) : ne bloque pas les groupes', () => {
    at(NOW)
    const future = { ...full(0), date: new Date(NOW + 200 * 24 * H).toISOString(), split: 'Upper/Lower', muscleGroups: ['Chest', 'Back', 'Shoulders', 'Triceps', 'Biceps', 'Quads', 'Hamstrings', 'Glutes', 'Calves'] }
    const s = buildNextSession([future, full(24 * 3), full(24 * 6), full(24 * 9)], { ...DEFAULT_SETTINGS, weeklyTarget: 4 })
    expect(s.type).not.toBe('rest')
  })

  it('budget hebdo atteint sur le type choisi : un autre type, pas une séance « gainage seul »', () => {
    at(NOW)
    const ex = (id: string, group: string, sets: number) => ({ id, group, role: 'compound', sets } as ExerciseEntry)
    const sess = (h: number, focus: string, exs: ExerciseEntry[]) => makeSession({ date: ago(h), split: 'PPL', focus, style: 'hyper', muscleGroups: [...new Set(exs.map(e => e.group))], exercises: exs })
    // Poussée saturée cette semaine mais la moins récente → type préféré par le score
    const push = (h: number) => sess(h, 'push', [ex('bb_bench', 'Chest', 6), ex('incl_db', 'Chest', 6), ex('ohp', 'Shoulders', 6), ex('db_ohp', 'Shoulders', 6)])
    const hist = [
      sess(50, 'legs', [ex('bb_squat', 'Quads', 3)]), sess(52, 'pull', [ex('bb_row', 'Back', 3)]),
      push(100), push(150),
      sess(200, 'legs', [ex('bb_squat', 'Quads', 3)]), sess(210, 'pull', [ex('bb_row', 'Back', 3)]),
      sess(400, 'legs', [ex('bb_squat', 'Quads', 3)]), sess(410, 'pull', [ex('bb_row', 'Back', 3)]), push(420), push(430),
    ]
    const s = buildNextSession(hist, { ...DEFAULT_SETTINGS, weeklyTarget: 5 }, { split: 'PPL' })
    expect(s.exercises.some(e => e.group !== 'Core'), `${s.type} ${s.exercises.map(e => e.id)}`).toBe(true)
  })

  it('tous les groupes exclus : repos expliqué, pas de gainage seul', () => {
    at(NOW)
    const all = ['Chest', 'Back', 'Shoulders', 'Triceps', 'Biceps', 'Quads', 'Hamstrings', 'Glutes', 'Calves']
    const s = buildNextSession([], { ...DEFAULT_SETTINGS, excludedGroups: all })
    expect(s.type).toBe('rest')
    expect(s.note).toMatch(/réglages/)
  })

  it('reprise : le volume des sports à résistance (escalade) compte', () => {
    at(NOW)
    const climb: Activity[] = [0, 1, 2].map(i => ({ id: `c${i}`, date: ago(60 + i * 30), sport: 'climb', minutes: 180, intensity: 'hard' }))
    const s = buildNextSession([full(24 * 20)], { ...DEFAULT_SETTINGS, weeklyTarget: 1 }, { activities: climb })
    expect(s.exercises.some(e => e.group === 'Back')).toBe(false)
  })

  it('charge saisie absurde (négative, 99 999 kg) : ignorée', () => {
    expect(computeProgression(makeLoggedEx({ weight: -70, reps: [12, 12, 12], rpe: 7 }), '8-12', 3).suggestedWeight).toBeNull()
    expect(computeProgression(makeLoggedEx({ weight: 99999, reps: [12, 12, 12], rpe: 7 }), '8-12', 3).suggestedWeight).toBeNull()
  })

  it('charge max haltères négative : ignorée', () => {
    at(NOW)
    const settings: Settings = { ...DEFAULT_SETTINGS, location: 'home', homeGear: ['dumbbell', 'bench'], homeMaxDumbbellKg: -4 }
    const logs = ['db_bench', 'h_db_floor', 'h_goblet', 'h_db_row', 'h_db_rdl', 'db_ohp'].map(id => makeLoggedEx({ id, weight: 10, reps: [25, 25, 25], rpe: 7 }))
    const s = buildNextSession([makeSession({ date: ago(72), location: 'home', loggedExercises: logs })], settings)
    for (const e of s.exercises) expect(e.suggestedWeight === null || e.suggestedWeight > 0, e.id).toBe(true)
  })

  it('deload / reprise sur petits haltères : jamais 0 kg', () => {
    expect(roundLoad(2 * 0.8)).toBe(1.5)
    expect(roundLoad(4 * 0.6)).toBe(2.5)
    expect(roundLoad(100 * 0.8)).toBe(80)
    const [e] = applyDeloadAdjustment([{ suggestedWeight: 2, sets: 3 } as ExerciseEntry])
    expect(e.suggestedWeight).toBeGreaterThan(0)
  })

  it('historique corrompu : nettoyé', () => {
    const raw = [
      { ...full(10), date: 'garbage' },
      { ...full(20), muscleGroups: undefined, exercises: null },
      { ...full(30), loggedExercises: [{ id: 'bb_bench', weight: '80', reps: [null, 5, '8'], rpe: 42 }, { nope: 1 }] },
      null,
    ] as unknown as Session[]
    const out = sanitizeSessions(raw, NOW)
    expect(out).toHaveLength(2)
    expect(out[0].muscleGroups).toEqual([])
    expect(out[1].loggedExercises).toEqual([{ id: 'bb_bench', name: 'bb_bench', group: '', weight: 80, reps: [5, 8], rpe: 10, notes: '' }])
  })
})
