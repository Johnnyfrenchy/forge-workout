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
    const s = buildSessionFromType('LEGS_POWER', [], 'good', false, { location: 'home', homeGear: ['kettlebell'] })
    assertAllOwned(s.exercises.map(e => e.id), ['kettlebell'])
  })
})

import { makeSession, makeLoggedEx, daysAgoISO } from '../helpers'
import { isVerticalPull, HOME_UNLOADED_REPS, homeRepsFor } from '../../src/algo/exerciseSelector'
import { LADDER_REPS } from '../../src/data/ladders'

describe('mode maison — progression et patrons', () => {
  const bw = { location: 'home' as const, homeGear: [] as Gear[] }

  it('sans charge : rep range étendu jusqu\'à 25, 8-20 sur un cran d\'échelle', () => {
    const exs = buildExercises('push', 'hyper', [], [], bw)
    const pushup = exs.find(e => e.group === 'Chest')!
    expect(pushup.repsTarget).toBe(LADDER_REPS)
    expect(homeRepsFor(ALL_EXERCISES.find(e => e.id === 'h_superman')!)).toBe(HOME_UNLOADED_REPS)
  })

  it('débutant : commence en bas de l\'échelle (pompes genoux)', () => {
    const exs = buildExercises('push', 'heavy', [], [], bw)
    expect(exs[0].id).toBe('h_knee_pushup')
    expect(exs.some(e => e.id === 'h_pushup')).toBe(false)
  })

  it('haut du range atteint → variante plus dure', () => {
    const sessions = [makeSession({
      date: daysAgoISO(3),
      loggedExercises: [makeLoggedEx({ id: 'h_knee_pushup', name: 'Knee Push-up', group: 'Chest', weight: null, reps: [25, 25, 25], rpe: 7.5 })],
    })]
    const exs = buildExercises('push', 'heavy', sessions, [], bw)
    expect(exs[0].id).toBe('h_pushup')
  })

  it('pas encore au top → reste sur la variante', () => {
    const sessions = [makeSession({
      date: daysAgoISO(3),
      loggedExercises: [makeLoggedEx({ id: 'h_knee_pushup', name: 'Knee Push-up', group: 'Chest', weight: null, reps: [20, 18, 15], rpe: 8 })],
    })]
    const exs = buildExercises('push', 'heavy', sessions, [], bw)
    expect(exs[0].id).toBe('h_knee_pushup')
  })

  it('variante plus dure déjà faite → ne redescend pas', () => {
    const sessions = [makeSession({
      date: daysAgoISO(3),
      loggedExercises: [makeLoggedEx({ id: 'h_pushup', name: 'Push-up', group: 'Chest', weight: null, reps: [12, 10, 10], rpe: 8 })],
    })]
    const exs = buildExercises('push', 'heavy', sessions, [], bw)
    expect(exs.some(e => e.id === 'h_knee_pushup')).toBe(false)
  })

  it('séance dos maison : tirage vertical + horizontal', () => {
    for (const gear of [['pullup_bar'], ['band'], ['dumbbell', 'pullup_bar']] as Gear[][]) {
      for (const style of ['heavy', 'hyper'] as const) {
        const back = buildExercises('pull', style, [], [], { location: 'home', homeGear: gear }).filter(e => e.group === 'Back')
        expect(back.some(e => isVerticalPull(e.id)), gear.join()).toBe(true)
        expect(back.some(e => !isVerticalPull(e.id)), gear.join()).toBe(true)
      }
    }
  })

  it('full body maison couvre les 6 patrons, même en Hyper', () => {
    for (const style of ['heavy', 'hyper'] as const) {
      const exs = buildExercises('full', style, [], [], { location: 'home', homeGear: ['dumbbell', 'band'] })
      const has = (g: string) => exs.some(e => e.group === g && e.role === 'compound')
      for (const g of ['Quads', 'Hamstrings', 'Chest', 'Shoulders']) expect(has(g), `${style} ${g}`).toBe(true)
      const back = exs.filter(e => e.group === 'Back')
      expect(back.some(e => isVerticalPull(e.id))).toBe(true)
      expect(back.some(e => !isVerticalPull(e.id))).toBe(true)
    }
  })
})

describe('mode maison — charge max haltères', () => {
  const ctx = { location: 'home' as const, homeGear: ['dumbbell'] as Gear[], maxDumbbellKg: 20 }
  const log = (weight: number, reps: number[]) => [makeSession({
    date: daysAgoISO(3),
    location: 'home',
    loggedExercises: [makeLoggedEx({ id: 'h_goblet', name: 'Goblet Squat', group: 'Quads', weight, reps, rpe: 7.5 })],
  })]

  it('ne suggère jamais plus que la charge max', () => {
    const goblet = buildExercises('legs', 'hyper', log(20, [15, 15, 15]), [], ctx).find(e => e.id === 'h_goblet')!
    expect(goblet.suggestedWeight).toBe(20)
  })

  it('au plafond : range étendu à 20 reps', () => {
    const goblet = buildExercises('legs', 'heavy', log(20, [8, 8, 8]), [], ctx).find(e => e.id === 'h_goblet')!
    expect(goblet.repsTarget.endsWith('-20')).toBe(true)
    expect(goblet.progressionNote).toContain('max')
  })

  it('sous le plafond : progression normale', () => {
    const goblet = buildExercises('legs', 'heavy', log(12, [6, 6, 6, 6]), [], ctx).find(e => e.id === 'h_goblet')!
    // 12 → 14 kg = +17 % : double progression, fourchette élargie avant le palier
    expect(goblet.repsTarget).toBe('5-8')
    expect(goblet.suggestedWeight).toBe(12)
  })
})

describe('mode maison — rampe séances 1-6', () => {
  it('pas de machine en remplacement des tractions/dips lestés', () => {
    const settings = { ...DEFAULT_SETTINGS, location: 'home' as const, homeGear: ['pullup_bar', 'dip_bars', 'dumbbell', 'band'] as Gear[] }
    for (const key of ['UPPER_HEAVY', 'PULL_HEAVY', 'PUSH_HEAVY', 'FULL_A']) {
      const s = buildSessionFromType(key, [], 'good', false, { location: 'home', homeGear: settings.homeGear })
      for (const e of s.exercises) {
        expect(['machine', 'cable'], `${key} ${e.id}`).not.toContain(e.equipment)
        expect(['pullup', 'dip'], `${key} ${e.id}`).not.toContain(e.id)
      }
    }
    const next = buildNextSession([], settings)
    for (const e of next.exercises) expect(['machine', 'cable']).not.toContain(e.equipment)
  })
})

describe('mode maison — fourchettes spécifiques', () => {
  const gear = { location: 'home' as const, homeGear: ['pullup_bar'] as Gear[] }
  it('tractions négatives en 3-6 reps avec consigne de descente', () => {
    const neg = buildExercises('pull', 'hyper', [], [], gear).find(e => e.id === 'pullup' || e.id === 'h_neg_pullup')!
    expect(['3-6', '4-12']).toContain(neg.repsTarget)
    const s = buildSessionFromType('PULL_HEAVY', [], 'good', false, gear)
    const sub = s.exercises.find(e => e.id === 'h_neg_pullup')
    if (sub) { expect(sub.repsTarget).not.toContain('25'); expect(sub.cue).toContain('Descente') }
  })
  it('négatives au top (6 reps) → chin-up', () => {
    const sessions = [makeSession({ date: daysAgoISO(3), loggedExercises: [makeLoggedEx({ id: 'h_neg_pullup', name: 'Negative Pull-up', group: 'Back', weight: null, reps: [6, 6, 6], rpe: 7.5 })] })]
    const back = buildExercises('pull', 'hyper', sessions, [], gear).filter(e => e.group === 'Back')
    expect(back.some(e => e.id === 'h_chinup' || e.id === 'pullup')).toBe(true)
    expect(back.some(e => e.id === 'h_neg_pullup')).toBe(false)
  })
  it('aucune traction en 8-25', () => {
    for (const key of ['PULL_HEAVY', 'PULL_HYPER', 'UPPER_HEAVY', 'FULL_A', 'FULL_B']) {
      const s = buildSessionFromType(key, [], 'good', false, gear)
      for (const e of s.exercises.filter(x => ['pullup', 'h_neg_pullup', 'h_chinup'].includes(x.id))) expect(e.repsTarget).not.toBe('8-25')
    }
  })
})

describe('alternance salle / maison', () => {
  const gymS = makeSession({ id: 'g', date: daysAgoISO(4), sessionKey: 'PUSH_HEAVY', focus: 'push', location: 'gym',
    loggedExercises: [makeLoggedEx({ id: 'lat_raise', name: 'Lateral Raise', group: 'Shoulders', weight: 14, reps: [8, 8, 8, 8], rpe: 8 })] })
  const homeS = makeSession({ id: 'h', date: daysAgoISO(2), sessionKey: 'PUSH_HYPER', focus: 'push', location: 'home',
    loggedExercises: [makeLoggedEx({ id: 'lat_raise', name: 'Lateral Raise', group: 'Shoulders', weight: 6, reps: [15, 15, 15], rpe: 7 })] })
  const sessions = [homeS, gymS]
  const find = (exs: { id: string; suggestedWeight: number | null }[]) => exs.find(e => e.id === 'lat_raise')

  it('en salle, la charge vient de la dernière séance salle', () => {
    const lr = find(buildExercises('push', 'heavy', sessions, [], { location: 'gym' }))
    if (lr) expect(lr.suggestedWeight).toBeGreaterThanOrEqual(14)
  })

  it('à la maison, la charge vient de la dernière séance maison', () => {
    const lr = find(buildExercises('push', 'heavy', sessions, [], { location: 'home', homeGear: ['dumbbell'] }))
    if (lr) expect(lr.suggestedWeight).toBeLessThan(14)
  })

  it('historique ancien sans lieu = salle', () => {
    const legacy = makeSession({ date: daysAgoISO(5), loggedExercises: [makeLoggedEx({ id: 'lat_raise', group: 'Shoulders', weight: 12, reps: [8, 8, 8, 8], rpe: 8 })] })
    const lr = find(buildExercises('push', 'heavy', [legacy], [], { location: 'home', homeGear: ['dumbbell'] }))
    if (lr) expect(lr.suggestedWeight).toBeNull()
  })
})

describe('mode maison — patrons en rampe (synthèse)', () => {
  const st = { ...DEFAULT_SETTINGS, weeklyTarget: 2, location: 'home' as const, homeGear: ['dumbbell', 'pullup_bar', 'band'] as Gear[] }
  it('full body : jambes + poussée + tirage + core, sans groupe doublé, tirage V/H alterné', () => {
    let sessions: ReturnType<typeof makeSession>[] = []
    const pulls: boolean[] = []
    for (let k = 0; k < 4; k++) {
      const s = buildNextSession(sessions, st)
      const main = s.exercises.filter(e => e.group !== 'Core')
      expect(new Set(main.map(e => e.group)).size, s.exercises.map(e => e.id).join()).toBe(main.length)
      expect(main.some(e => e.group === 'Quads' || e.group === 'Hamstrings')).toBe(true)
      expect(main.some(e => e.group === 'Chest' || e.group === 'Shoulders')).toBe(true)
      const back = main.find(e => e.group === 'Back')
      expect(back).toBeDefined()
      pulls.push(isVerticalPull(back!.id))
      expect(s.exercises.some(e => e.group === 'Core')).toBe(true)
      sessions = [makeSession({ ...s, completed: true, date: daysAgoISO(8 - k * 2),
        loggedExercises: s.exercises.map(e => makeLoggedEx({ id: e.id, name: e.name, group: e.group, weight: e.equipment === 'dumbbell' ? 10 : null, reps: [10, 10], rpe: 7 })) }), ...sessions]
    }
    expect(pulls[0]).not.toBe(pulls[1])
  })
})
