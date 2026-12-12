import { describe, it, expect } from 'vitest'
import { buildExercises } from '../../src/algo/exerciseSelector'
import { ladderNeighbors, ladderDecision } from '../../src/algo/ladders'
import type { Gear } from '../../src/data/gear'
import type { Feel, LoggedExercise, Session } from '../../src/data/constants'
import { makeSession, makeLoggedEx, daysAgoISO } from '../helpers'

const home = (gear: Gear[] = []) => ({ location: 'home' as const, homeGear: gear })
const gym = { location: 'gym' as const }

function log(id: string, reps: number[], o: { rpe?: number; feel?: Feel; weight?: number | null; repsTarget?: string; daysAgo?: number; location?: 'home' | 'gym' } = {}): Session {
  const l: LoggedExercise = { ...makeLoggedEx({ id, name: id, group: 'Chest', reps, rpe: o.rpe ?? 7.5 }), weight: o.weight ?? null }
  if (o.feel) l.feel = o.feel
  if (o.repsTarget) l.repsTarget = o.repsTarget
  return makeSession({ date: daysAgoISO(o.daysAgo ?? 3), location: o.location ?? 'home', loggedExercises: [l] })
}
const chest = (sessions: Session[], gear: Gear[] = []) => buildExercises('push', 'hyper', sessions, [], home(gear)).find(e => e.group === 'Chest')!

describe('échelles — pompes', () => {
  it('sans historique : cran de départ (genoux), jamais le cran de redescente', () => {
    expect(chest([]).id).toBe('h_knee_pushup')
  })
  it('haut de la fourchette (20) à RPE ≤ 8 → cran suivant, avec note', () => {
    const e = chest([log('h_knee_pushup', [20, 20, 20])])
    expect(e.id).toBe('h_pushup')
    expect(e.progressionNote).toContain('Cran supérieur')
  })
  it('haut atteint mais RPE 9 → reste', () => {
    expect(chest([log('h_knee_pushup', [20, 20, 20], { rpe: 9 })]).id).toBe('h_knee_pushup')
  })
  it('« trop facile » → cran suivant même sans le haut de la fourchette', () => {
    const e = chest([log('h_knee_pushup', [12, 11, 10], { feel: 'easy' })])
    expect(e.id).toBe('h_pushup')
    expect(e.progressionNote).toContain('trop facile')
  })
  it('« trop dur » → cran inférieur tout de suite', () => {
    expect(chest([log('h_pushup', [10, 9, 8], { feel: 'hard' })]).id).toBe('h_knee_pushup')
    expect(chest([log('h_knee_pushup', [6, 5, 5], { feel: 'hard' })]).id).toBe('h_incline_pushup')
  })
  it('sous la fourchette une seule fois → reste (forme du jour)', () => {
    expect(chest([log('h_pushup', [7, 5, 4])]).id).toBe('h_pushup')
  })
  it('sous la fourchette deux séances de suite → cran inférieur', () => {
    const e = chest([log('h_pushup', [7, 5, 4], { daysAgo: 3 }), log('h_pushup', [6, 5, 5], { daysAgo: 6 })])
    expect(e.id).toBe('h_knee_pushup')
    expect(e.progressionNote).toContain('Cran inférieur')
  })
  it('cran sans le matériel sauté (élastique)', () => {
    expect(chest([log('h_decl_pushup', [20, 20, 20])]).id).toBe('h_archer')
    expect(chest([log('h_decl_pushup', [20, 20, 20])], ['band']).id).toBe('h_band_pushup')
  })
  it('dernier cran au top → reste, consigne de progression', () => {
    const e = chest([log('h_archer', [12, 12, 12])])
    expect(e.id).toBe('h_archer')
    expect(e.progressionNote).toBeTruthy()
  })
  it('fourchette 8-20 sur les crans sans fourchette dédiée', () => {
    expect(chest([]).repsTarget).toBe('8-20')
  })
})

describe('échelles — tractions', () => {
  const back = (s: Session[], gear: Gear[], ctx: { location: 'home' | 'gym'; homeGear?: Gear[] } = home(gear)) =>
    buildExercises('pull', 'hyper', s, [], ctx).filter(e => e.group === 'Back').map(e => e.id)
  it('maison avec élastique : traction assistée ; sans : négatives', () => {
    expect(back([], ['pullup_bar', 'band'])).toContain('h_band_pullup')
    expect(back([], ['pullup_bar'])).toContain('h_neg_pullup')
  })
  it('assistée au top (12) → négatives → chin-up', () => {
    expect(back([log('h_band_pullup', [12, 12, 12])], ['pullup_bar', 'band'])).toContain('h_neg_pullup')
    expect(back([log('h_neg_pullup', [6, 6, 6])], ['pullup_bar', 'band'])).toContain('h_chinup')
  })
  it('salle sans historique : tractions lestées inchangées', () => {
    const ids = buildExercises('pull', 'heavy', [], [], gym).map(e => e.id)
    expect(ids).toContain('pullup')
  })
  it('salle : tractions lestées en progression de charge, pas de changement auto', () => {
    const s = [log('pullup', [4, 3, 3, 3], { weight: 10, repsTarget: '5-6', location: 'gym' }), log('pullup', [4, 3, 3], { weight: 10, repsTarget: '5-6', location: 'gym', daysAgo: 7 })]
    expect(buildExercises('pull', 'heavy', s, [], gym).map(e => e.id)).toContain('pullup')
  })
  it('salle : « trop dur » sur les tractions → chin-up au poids du corps (paramètres maison)', () => {
    const s = [log('pullup', [3, 2, 2], { weight: 0, feel: 'hard', location: 'gym' })]
    const e = buildExercises('pull', 'heavy', s, [], gym).find(x => x.id === 'h_chinup')!
    expect(e).toBeDefined()
    expect(e.repsTarget).toBe('4-12')
    expect(e.style).toBe('hyper')
  })
  it('maison : un historique salle lesté ne fait pas sauter le cran maison', () => {
    const s = [log('pullup', [6, 6, 6, 6], { weight: 15, location: 'gym', daysAgo: 1 }), log('h_chinup', [8, 7, 6], { location: 'home', daysAgo: 4 })]
    expect(back(s, ['pullup_bar'])).toContain('h_chinup')
  })
})

describe('échelles — signal en séance', () => {
  it('voisins utilisables selon le matériel', () => {
    const n = ladderNeighbors('h_pushup', home([]))!
    expect(n.easier?.id).toBe('h_knee_pushup')
    expect(n.harder?.id).toBe('h_decl_pushup')
    expect(ladderNeighbors('h_decl_pushup', home([]))!.harder?.id).toBe('h_archer')
    expect(ladderNeighbors('bb_bench', home([]))).toBeNull()
  })
  it('salle : tractions lestées → cran inférieur = chin-up', () => {
    const n = ladderNeighbors('pullup', gym)!
    expect(n.easier?.id).toBe('h_chinup')
    expect(n.harder).toBeNull()
  })
  it('ladderDecision : signal prioritaire sur les reps', () => {
    const l = (feel?: Feel): LoggedExercise => ({ ...makeLoggedEx({ id: 'h_pushup', reps: [20, 20, 20], rpe: 7 }), weight: null, ...(feel ? { feel } : {}) })
    expect(ladderDecision([{ id: 'h_pushup', log: l('hard') }])).toBe(-1)
    expect(ladderDecision([{ id: 'h_pushup', log: l() }])).toBe(1)
  })
})

describe('échelles — simulation de progression', () => {
  it('pompes : monte cran par cran, sans en sauter, quand le haut est atteint', () => {
    let sessions: Session[] = []
    const seen: string[] = []
    for (let i = 0; i < 8; i++) {
      const e = chest(sessions)
      if (seen[seen.length - 1] !== e.id) seen.push(e.id)
      const top = Number(e.repsTarget.split('-')[1])
      sessions = [makeSession({
        date: daysAgoISO(30 - i * 3), location: 'home',
        loggedExercises: [{ id: e.id, name: e.name, group: e.group, weight: null, reps: [top, top, top], rpe: 7.5, notes: '', repsTarget: e.repsTarget }],
      }), ...sessions]
    }
    expect(seen).toEqual(['h_knee_pushup', 'h_pushup', 'h_decl_pushup', 'h_archer'])
  })
})
