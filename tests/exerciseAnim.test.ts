import { describe, expect, it } from 'vitest'
import { PATTERNS, patternFor, ANIMATED_IDS } from '../src/anim/patterns'
import { poseAt, solve, cycleMs } from '../src/anim/skeleton'
import { fitBox } from '../src/anim/render'
import { ALL_EXERCISES } from '../src/data/library'

describe('animations exos', () => {
  it('chaque id animé existe dans la bibliothèque', () => {
    for (const id of ANIMATED_IDS) expect(ALL_EXERCISES.some(e => e.id === id)).toBe(true)
    expect(patternFor('inconnu')).toBeNull()
  })

  it('tous les exos de la bibliothèque (salle + maison + core) ont une animation', () => {
    const missing = ALL_EXERCISES.filter(e => !patternFor(e.id)).map(e => e.id)
    expect(missing).toEqual([])
  })

  it("l'ancre reste fixe pendant tout le cycle", () => {
    for (const p of Object.values(PATTERNS)) {
      const total = cycleMs(p.down, p.up)
      for (let t = 0; t < total; t += total / 13) {
        const pose = poseAt(p.from, p.to, p.down, p.up, t)
        const j = solve(pose)
        const pt = { hip: j.hip, ankle: j.ankle, hand: j.hand, knee: j.knee, shoulder: j.shoulder, toe: j.toe }[pose.anchor]
        expect(pt.x).toBeCloseTo(p.from.x, 5)
        expect(pt.y).toBeCloseTo(p.from.y, 5)
      }
    }
  })

  it('le cycle revient à la pose de départ', () => {
    for (const p of Object.values(PATTERNS)) {
      const end = poseAt(p.from, p.to, p.down, p.up, cycleMs(p.down, p.up) - 1)
      expect(end.a.torso).toBeCloseTo(p.from.a.torso, 3)
    }
  })

  it('le cadre englobe le corps au ratio 6:5', () => {
    for (const p of Object.values(PATTERNS)) {
      const b = fitBox([p.from, p.to], p.props)
      expect(b.w / b.h).toBeCloseTo(1.2, 5)
      const j = solve(p.to)
      expect(j.head.x).toBeGreaterThan(b.x)
      expect(j.head.x).toBeLessThan(b.x + b.w)
    }
  })
})
