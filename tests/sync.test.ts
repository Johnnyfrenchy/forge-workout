import { describe, it, expect } from 'vitest'
import { enqueue, dequeue, applyOps, migrationOps, reconcile, cleanSession, type Op } from '../src/storage/sync'
import type { AppData } from '../src/data/constants'
import type { Activity } from '../src/data/sports'
import { makeSession, daysAgoISO, DEFAULT_SETTINGS } from './helpers'

const act = (id: string, days: number): Activity => ({ id, date: daysAgoISO(days), sport: 'run', minutes: 30, intensity: 'moderate' } as Activity)
const data = (p: Partial<AppData> = {}): AppData => ({ sessions: [], settings: null, currentSession: null, activities: [], ...p })

describe('file d\'attente', () => {
  it('une nouvelle opération sur le même objet remplace l\'ancienne', () => {
    let q: Op[] = []
    q = enqueue(q, { kind: 'session', id: 'a' })
    q = enqueue(q, { kind: 'session', id: 'b' })
    q = enqueue(q, { kind: 'session', id: 'a', del: true })
    expect(q.map(o => `${o.id}${o.del ? '-' : '+'}`)).toEqual(['b+', 'a-'])
  })

  it('dequeue ne retire pas une opération remplacée pendant l\'envoi', () => {
    let q = enqueue([], { kind: 'current', id: '' })
    const sent = q[0]
    q = enqueue(q, { kind: 'current', id: '' })
    expect(dequeue(q, sent)).toHaveLength(1)
    expect(dequeue(q, q[0])).toHaveLength(0)
  })
})

describe('fusion même compte', () => {
  it('une séance faite hors ligne (en attente) n\'est pas écrasée par le cloud', () => {
    const old = makeSession({ id: 'old', date: daysAgoISO(3) })
    const offline = makeSession({ id: 'off', date: daysAgoISO(0) })
    const local = data({ sessions: [offline, old] })
    const cloud = data({ sessions: [old] })
    const { data: out } = reconcile(local, cloud, enqueue([], { kind: 'session', id: 'off' }), false)
    expect(out.sessions.map(s => s.id)).toEqual(['off', 'old'])
  })

  it('une suppression faite ailleurs est appliquée (pas de résurrection)', () => {
    const a = makeSession({ id: 'a' })
    const { data: out } = reconcile(data({ sessions: [a] }), data(), [], false)
    expect(out.sessions).toEqual([])
  })

  it('une suppression locale en attente est appliquée sur le cloud', () => {
    const a = makeSession({ id: 'a' })
    const { data: out } = reconcile(data(), data({ sessions: [a] }), [{ kind: 'session', id: 'a', del: true }], false)
    expect(out.sessions).toEqual([])
  })

  it('séance en cours et réglages locaux en attente gagnent', () => {
    const cur = makeSession({ id: 'cur', completed: false })
    const local = data({ currentSession: null, settings: { ...DEFAULT_SETTINGS, weeklyTarget: 5 } })
    const cloud = data({ currentSession: cur, settings: { ...DEFAULT_SETTINGS, weeklyTarget: 3 } })
    const out = applyOps(cloud, local, [{ kind: 'current', id: '' }, { kind: 'settings', id: '' }])
    expect(out.currentSession).toBeNull()
    expect(out.settings?.weeklyTarget).toBe(5)
  })

  it('séances et activités triées du plus récent au plus ancien', () => {
    const s1 = makeSession({ id: 's1', date: daysAgoISO(5) })
    const s2 = makeSession({ id: 's2', date: daysAgoISO(1) })
    const local = data({ sessions: [s1], activities: [act('a1', 4)] })
    const cloud = data({ sessions: [s2], activities: [act('a2', 2)] })
    const out = applyOps(cloud, local, [{ kind: 'session', id: 's1' }, { kind: 'activity', id: 'a1' }])
    expect(out.sessions.map(s => s.id)).toEqual(['s2', 's1'])
    expect(out.activities?.map(a => a.id)).toEqual(['a2', 'a1'])
  })
})

describe('migration vers un compte', () => {
  it('compte vide : tout le local est envoyé', () => {
    const local = data({
      sessions: [makeSession({ id: 'a' }), makeSession({ id: 'b' })],
      activities: [act('x', 1)],
      settings: DEFAULT_SETTINGS,
      currentSession: makeSession({ id: 'cur', completed: false }),
    })
    const ops = migrationOps(local, data())
    expect(ops.map(o => `${o.kind}:${o.id}`)).toEqual(['session:a', 'session:b', 'activity:x', 'settings:', 'current:'])
    const { data: out, outbox } = reconcile(local, data(), [], true)
    expect(out.sessions).toHaveLength(2)
    expect(out.settings).toEqual(DEFAULT_SETTINGS)
    expect(outbox).toHaveLength(5)
  })

  it('compte existant : union par id, réglages du compte conservés', () => {
    const shared = makeSession({ id: 'shared', date: daysAgoISO(4) })
    const local = data({ sessions: [makeSession({ id: 'phone', date: daysAgoISO(1) }), shared], settings: { ...DEFAULT_SETTINGS, weeklyTarget: 2 } })
    const cloud = data({ sessions: [makeSession({ id: 'cloud', date: daysAgoISO(2) }), shared], settings: { ...DEFAULT_SETTINGS, weeklyTarget: 4 } })
    const { data: out, outbox } = reconcile(local, cloud, [{ kind: 'session', id: 'ghost', del: true }], true)
    expect(out.sessions.map(s => s.id)).toEqual(['phone', 'cloud', 'shared'])
    expect(out.settings?.weeklyTarget).toBe(4)
    // l'ancienne file (autre compte) est ignorée
    expect(outbox.map(o => o.id)).toEqual(['phone'])
  })
})

it('cleanSession retire _docId', () => {
  const s = cleanSession(makeSession({ id: 'a', _docId: 'a' }))
  expect('_docId' in s).toBe(false)
})
