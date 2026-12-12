import { describe, it, expect } from 'vitest'
import { createLatest } from '../src/hooks/latestState'

describe('createLatest', () => {
  it('enchaîne deux mises à jour sans écrasement', () => {
    const l = createLatest({ a: 0, b: 0 })
    l.update(p => ({ ...p, a: 1 }))
    l.update(p => ({ ...p, b: 2 }))
    expect(l.get()).toEqual({ a: 1, b: 2 })
  })
  it('accepte une valeur directe', () => {
    const l = createLatest<number>(1)
    expect(l.update(5)).toBe(5)
  })
})
