import { describe, it, expect, vi, afterEach } from 'vitest'
import { ALL_EXERCISES, availableExercises } from '../src/data/library'
import { GEAR_LIST, requiredGear } from '../src/data/gear'
import type { Gear, Location } from '../src/data/gear'
import { SESSION_TYPES } from '../src/data/sessionTypes'
import type { Session, Settings } from '../src/data/constants'
import { patternFor } from '../src/anim/patterns'
import { fr } from '../src/i18n/fr'
import { en } from '../src/i18n/en'
import { setLang } from '../src/i18n'
import { buildNextSession, equipmentContext } from '../src/algo/sessionBuilder'
import { groupsForFocus } from '../src/algo/sessionPicker'
import { fractionalVolume, MAX_SETS_PER_MUSCLE_SESSION } from '../src/algo/volume'
import { topOfRange } from '../src/algo/rest'
import { LADDERS, ladderOf } from '../src/data/ladders'

// Tests de cohérence transverses : bibliothèque ↔ animations ↔ i18n ↔ algo.

afterEach(() => { setLang('fr'); vi.useRealTimers() })

const GEAR_IDS: readonly string[] = GEAR_LIST

describe('bibliothèque', () => {
  it('ids uniques', () => {
    const ids = ALL_EXERCISES.map(e => e.id)
    expect(ids.length).toBe(new Set(ids).size)
  })

  it('échelles de variantes : crans existants, même groupe, chaque exo dans une seule échelle', () => {
    const seen = new Set<string>()
    for (const l of LADDERS) {
      const defs = l.steps.map(id => ALL_EXERCISES.find(e => e.id === id))
      for (const [i, d] of defs.entries()) expect(d, `${l.id} ${l.steps[i]}`).toBeDefined()
      for (const d of defs) expect(d!.group, `${l.id} ${d!.id}`).toBe(defs[0]!.group)
      for (const id of l.steps) { expect(seen.has(id), id).toBe(false); seen.add(id) }
      expect(l.entry, l.id).toBeGreaterThanOrEqual(0)
      expect(l.entry, l.id).toBeLessThan(l.steps.length)
    }
  })

  it('matériel requis = valeurs connues de GEAR_LIST', () => {
    for (const e of ALL_EXERCISES) for (const g of requiredGear(e) ?? []) expect(GEAR_IDS, e.id).toContain(g)
  })

  it('tier core ⇔ groupe Core', () => {
    for (const e of ALL_EXERCISES) expect(e.tier === 'core', e.id).toBe(e.group === 'Core')
  })

  it('fourchettes maison valides (min < max)', () => {
    for (const e of ALL_EXERCISES.filter(x => x.homeReps)) {
      const [lo, hi] = e.homeReps!.split('-').map(Number)
      expect(lo, e.id).toBeLessThan(hi)
    }
  })

  it('chaque exo a une animation et un nom', () => {
    for (const e of ALL_EXERCISES) {
      expect(patternFor(e.id), e.id).not.toBeNull()
      expect(e.name.trim().length, e.id).toBeGreaterThan(0)
    }
  })

  it('chaque consigne a sa clé cue.<id> en FR (même texte) et en EN', () => {
    for (const e of ALL_EXERCISES.filter(x => x.cue)) {
      const k = `cue.${e.id}`
      expect((fr as Record<string, unknown>)[k], k).toBe(e.cue)
      expect(typeof (en as Record<string, unknown>)[k], k).toBe('string')
    }
    // Pas de clé cue orpheline
    for (const k of Object.keys(fr).filter(x => x.startsWith('cue.'))) {
      expect(ALL_EXERCISES.some(e => `cue.${e.id}` === k), k).toBe(true)
    }
  })

  it('chaque matériel a son libellé traduit', () => {
    for (const g of GEAR_IDS) {
      expect((fr as Record<string, unknown>)[`gear.${g}`], g).toBeTruthy()
      expect((en as Record<string, unknown>)[`gear.${g}`], g).toBeTruthy()
    }
  })

  it('chaque type de séance a des groupes musculaires', () => {
    for (const t of Object.values(SESSION_TYPES)) expect(groupsForFocus(t.focus).length, t.name).toBeGreaterThan(0)
  })
})

// ── Simulation large : toutes combinaisons de fréquence / lieu / matériel ────

const START = new Date('2026-03-02T18:00:00Z').getTime()
const DAY = 86400000
const GEARS: Gear[][] = [[], ['band'], ['dumbbell'], ['dumbbell', 'pullup_bar', 'band'], ['dumbbell', 'bench', 'barbell', 'rack', 'pullup_bar', 'dip_bars', 'kettlebell', 'ab_wheel', 'band']]
const SCHEDULES: Record<number, number[]> = { 1: [2], 2: [1, 4], 3: [0, 2, 4], 4: [0, 1, 3, 5], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] }

interface Scenario { freq: number; gear: Gear[]; loc: (i: number) => Location; machineOnly?: boolean; excluded?: string[]; lang?: 'fr' | 'en'; label: string }

const scenarios: Scenario[] = []
for (const freq of [1, 2, 3, 4, 5, 6]) {
  scenarios.push({ freq, gear: [], loc: () => 'gym', label: `${freq}/sem salle` })
  for (const gear of GEARS) {
    scenarios.push({ freq, gear, loc: () => 'home', label: `${freq}/sem maison [${gear.join(',')}]` })
    scenarios.push({ freq, gear, loc: i => (i % 2 ? 'home' : 'gym'), label: `${freq}/sem alterné [${gear.join(',')}]` })
  }
}
scenarios.push({ freq: 4, gear: [], loc: () => 'gym', machineOnly: true, label: '4/sem salle machines' })
scenarios.push({ freq: 3, gear: ['dumbbell'], loc: i => (i % 2 ? 'home' : 'gym'), excluded: ['Biceps', 'Calves'], label: '3/sem exclusions' })
scenarios.push({ freq: 4, gear: ['dumbbell', 'pullup_bar', 'band'], loc: i => (i % 2 ? 'home' : 'gym'), lang: 'en', label: '4/sem EN' })

function run(sc: Scenario, weeks = 10) {
  let sessions: Session[] = []
  const problems: string[] = []
  const lastHit: Record<string, number> = {}
  const weekly: Record<number, Record<string, number>> = {}
  vi.useFakeTimers()
  if (sc.lang) setLang(sc.lang)
  let i = 0
  for (let w = 0; w < weeks; w++) {
    for (const d of SCHEDULES[sc.freq]) {
      const now = START + (w * 7 + d) * DAY
      vi.setSystemTime(now)
      const location = sc.loc(i++)
      const settings: Settings = {
        weeklyTarget: sc.freq, adaptiveDeload: true, strictRest: true,
        createdAt: new Date(START - DAY).toISOString(),
        location, homeGear: sc.gear, machineOnly: sc.machineOnly, excludedGroups: sc.excluded,
        homeMaxDumbbellKg: 20,
      }
      const s = buildNextSession(sessions, settings)
      if (s.type === 'rest' || s.exercises.length === 0) continue
      const where = `S${w}j${d} ${s.type}`
      const avail = new Set(availableExercises(equipmentContext(settings)).map(e => e.id))
      const ids = s.exercises.map(e => e.id)
      if (new Set(ids).size !== ids.length) problems.push(`${where}: exo en double ${ids}`)
      for (const e of s.exercises) {
        // Salle : une variante poids du corps d'échelle peut remplacer l'exo salle (redescente)
        if (!avail.has(e.id) && !(location !== 'home' && ladderOf(e.id))) problems.push(`${where}: ${e.id} indisponible (${location})`)
        if (sc.excluded?.includes(e.group)) problems.push(`${where}: ${e.id} groupe exclu`)
        if (!(e.sets >= 1 && Number.isInteger(e.sets))) problems.push(`${where}: ${e.id} sets=${e.sets}`)
        if (!/^\d+(-\d+)?$/.test(e.repsTarget)) problems.push(`${where}: ${e.id} reps=${e.repsTarget}`)
        const [lo, hi] = e.repsTarget.split('-').map(Number)
        if (hi !== undefined && lo >= hi) problems.push(`${where}: ${e.id} reps=${e.repsTarget}`)
        if (!(e.restSeconds >= 30 && e.restSeconds <= 300)) problems.push(`${where}: ${e.id} repos=${e.restSeconds}`)
        // Repos cohérent avec la charge : poly lourd (≤ 6 reps) ≥ 150 s, gainage court
        if (e.group !== 'Core' && e.role === 'compound' && e.repUnit === 'reps' && topOfRange(e.repsTarget) <= 6 && e.restSeconds < 150) problems.push(`${where}: ${e.id} ${e.repsTarget} repos ${e.restSeconds}`)
        if (e.group === 'Core' && e.restSeconds > 60) problems.push(`${where}: ${e.id} gainage repos ${e.restSeconds}`)
        if (e.suggestedWeight != null && !(e.suggestedWeight > 0 && Number.isFinite(e.suggestedWeight))) problems.push(`${where}: ${e.id} poids=${e.suggestedWeight}`)
        if (location === 'home' && e.equipment === 'dumbbell' && (e.suggestedWeight ?? 0) > 20) problems.push(`${where}: ${e.id} > haltère max`)
        if (sc.lang === 'en' && /[éèàù]|au lieu|Séance|séries/.test(e.progressionNote ?? '')) problems.push(`${where}: note FR en anglais « ${e.progressionNote} »`)
      }
      if (!s.exercises.some(e => e.group === 'Core')) problems.push(`${where}: pas de gainage`)
      // Plafond par séance ; +2 de marge : capSessionVolume ne retire pas un poly pour ses assistants
      // (ex. ischios 6 séries directes + 4 Bulgarian split squats × 0,5)
      for (const [m, v] of Object.entries(fractionalVolume(s.exercises))) {
        if (v > MAX_SETS_PER_MUSCLE_SESSION + 2) problems.push(`${where}: ${m} ${v} séries dans la séance`)
      }
      const wk = Math.floor((now - START) / (7 * DAY))
      weekly[wk] ??= {}
      for (const [m, v] of Object.entries(fractionalVolume(s.exercises))) weekly[wk][m] = (weekly[wk][m] ?? 0) + v
      for (const g of new Set(s.exercises.filter(e => e.group !== 'Core').map(e => e.group))) {
        if (lastHit[g] !== undefined && now - lastHit[g] < 48 * 3600000) problems.push(`${where}: ${g} retravaillé après ${(now - lastHit[g]) / 3600000} h`)
        lastHit[g] = now
      }
      const top = (r: string) => Number(r.split('-')[1] ?? r)
      sessions = [{
        ...s, date: new Date(now).toISOString(), completed: true,
        loggedExercises: s.exercises.map(e => ({ id: e.id, name: e.name, group: e.group, weight: e.suggestedWeight ?? (e.equipment === 'bodyweight' || e.equipment === 'band' ? null : 20), reps: Array(e.sets).fill(top(e.repsTarget) - 1), rpe: 7.5, notes: '', repsTarget: e.repsTarget })),
      }, ...sessions]
    }
  }
  for (const [wk, vols] of Object.entries(weekly)) for (const [m, v] of Object.entries(vols)) if (v > 16) problems.push(`semaine ${wk}: ${m} ${v} séries`)
  return { problems, sessions }
}

describe('simulation large (10 semaines, toutes combinaisons)', () => {
  for (const sc of scenarios) {
    it(sc.label, () => {
      const { problems, sessions } = run(sc)
      expect(problems.join('\n')).toBe('')
      expect(sessions.length).toBeGreaterThan(0)
    })
  }
})
