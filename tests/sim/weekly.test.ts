import { describe, it, expect } from 'vitest'
import { simulate, plan, table } from './simulate'
import type { Day, SimActivity } from './simulate'

const BIG = ['Chest', 'Back', 'Shoulders', 'Quads', 'Hamstrings'] as const
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)

function check(name: string, days: Day[], weeklyTarget: number, minHits: number, fromWeek = 4) {
  it(name, () => {
    const r = simulate(days, { weeklyTarget })
    const weeks = Object.keys(r.weekly).sort().slice(fromWeek)
    const report = `\n${name}\n${table(r, fromWeek)}`
    expect(r.restViolations, report).toEqual([])
    for (const m of BIG) {
      const vol = weeks.map(w => r.weekly[w][m] ?? 0)
      const hits = weeks.map(w => r.hits[w][m] ?? 0)
      expect(avg(vol), `${m} volume moyen${report}`).toBeGreaterThanOrEqual(6)
      expect(avg(vol), `${m} volume moyen${report}`).toBeLessThanOrEqual(13)
      expect(Math.max(...vol), `${m} pic hebdo${report}`).toBeLessThanOrEqual(15)
      expect(avg(hits), `${m} fréquence${report}`).toBeGreaterThanOrEqual(minHits)
    }
    // Aucun muscle (bras, fessiers, mollets inclus) sur-sollicité
    for (const w of weeks) for (const [m, v] of Object.entries(r.weekly[w])) expect(v, `${m} ${w}${report}`).toBeLessThanOrEqual(15)
  })
}

describe('simulation multi-semaines — répartition par muscle', () => {
  check('2/sem maison (Full Body)', plan(8, [1, 4], () => 'home'), 2, 2)
  check('2/sem alterné salle/maison', plan(8, [1, 4], i => (i % 2 ? 'home' : 'gym')), 2, 2)
  check('3/sem alterné salle/maison (Full Body)', plan(8, [0, 2, 4], i => (i % 2 ? 'home' : 'gym')), 3, 2)
  check('4/sem salle + 1 maison (Upper/Lower)', plan(8, [0, 1, 3, 5], i => (i % 4 === 3 ? 'home' : 'gym')), 4, 2)
  check('5/sem salle (PPL)', plan(8, [0, 1, 2, 4, 5], () => 'gym'), 5, 1.5)

  it('fréquence qui change (2 → 4/sem) et pause de 3 semaines', () => {
    const days: Day[] = [
      ...plan(4, [1, 4], i => (i % 2 ? 'home' : 'gym')),
      ...plan(4, [0, 2, 4, 6], i => (i % 2 ? 'home' : 'gym')).map(d => ({ ...d, day: d.day + 28 })),
      ...plan(4, [0, 2, 4], () => 'home').map(d => ({ ...d, day: d.day + 77 })),
    ]
    const r = simulate(days, { weeklyTarget: 2 })
    const report = table(r)
    expect(r.restViolations, report).toEqual([])
    expect(new Set(r.sessions.map(s => s.split)).size, report).toBeGreaterThanOrEqual(2)
    for (const w of Object.keys(r.weekly)) for (const [m, v] of Object.entries(r.weekly[w])) expect(v, `${m} ${w}\n${report}`).toBeLessThanOrEqual(15)
  })

  it('séances maison full body : jambes + poussée + tirage + gainage à chaque séance', () => {
    const r = simulate(plan(6, [1, 4], () => 'home'), { weeklyTarget: 2 })
    for (const s of r.sessions) {
      const g = new Set(s.exercises.map(e => e.group))
      expect(g.has('Quads') || g.has('Hamstrings'), s.type).toBe(true)
      expect(g.has('Chest') || g.has('Shoulders'), s.type).toBe(true)
      expect(g.has('Back'), s.type).toBe(true)
      expect(g.has('Core'), s.type).toBe(true)
    }
  })

  it('Heavy et Hyper alternent', () => {
    const r = simulate(plan(4, [0, 2, 4, 6], () => 'gym'), { weeklyTarget: 4 })
    const byFocus: Record<string, string[]> = {}
    for (const s of [...r.sessions].reverse()) (byFocus[s.focus!] ??= []).push(s.style!)
    for (const styles of Object.values(byFocus)) for (let i = 1; i < styles.length; i++) expect(styles[i]).not.toBe(styles[i - 1])
  })

  it('muscu 3/sem + course 2/sem + escalade 1/sem : aucun groupe repris avant sa récup', () => {
    const acts: SimActivity[] = []
    for (let w = 0; w < 8; w++) {
      acts.push({ day: w * 7 + 1, hourOffset: -10, sport: 'run', minutes: 50, intensity: 'moderate' }) // mardi matin
      acts.push({ day: w * 7 + 5, hourOffset: -8, sport: 'run', minutes: 90, intensity: 'hard' })     // samedi matin
      acts.push({ day: w * 7 + 3, sport: 'climb', minutes: 120, intensity: 'hard' })                   // jeudi soir
    }
    const r = simulate(plan(8, [0, 2, 4], i => (i % 2 ? 'home' : 'gym')), { weeklyTarget: 3 }, undefined, acts)
    const report = table(r)
    expect(r.restViolations, report).toEqual([])
    expect(r.sessions.length, report).toBeGreaterThanOrEqual(20)
    // Le dos reste travaillé malgré l'escalade, sans dépasser la cible avec elle
    const weeks = Object.keys(r.weekly).sort().slice(4)
    for (const w of weeks) expect(r.weekly[w].Back ?? 0, `Back ${w}\n${report}`).toBeLessThanOrEqual(12)
  })
})
