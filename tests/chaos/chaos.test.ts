// Crash-test de l'algo : historiques et réglages aléatoires, absurdes ou corrompus.
// Reproductible : CHAOS_SEED=<graine> npx vitest run tests/chaos   (CHAOS_RUNS=<n> pour en lancer plus)
import { describe, it, expect, vi, afterAll } from 'vitest'
import { makeRng, chaosConfig } from './rng'
import type { Rng } from './rng'
import {
  randomHistory, corrupt, randomSettings, randomActivities, randomCheckIn, randomLog,
  NOW_CANDIDATES, TIMEZONES, LANGS, DAY, HOUR,
} from './gen'
import { checkSession, refHoursSince, refRollingVolume } from './invariants'
import { WEEKLY_SETS_TARGET } from '../../src/algo/volume'
import type { Violation } from './invariants'
import { buildNextSession, buildSessionFromType, equipmentContext, estimateDuration } from '../../src/algo/sessionBuilder'
import { buildExerciseEntry } from '../../src/algo/exerciseSelector'
import { loadStep } from '../../src/algo/progression'
import { shouldProposeDeload } from '../../src/algo/deload'
import { detectMesocycle, pickSplit } from '../../src/algo/frequency'
import { groupsForFocus } from '../../src/algo/sessionPicker'
import { SESSION_TYPES } from '../../src/data/sessionTypes'
import { availableExercises } from '../../src/data/library'
import { GEAR_LIST } from '../../src/data/gear'
import type { Gear } from '../../src/data/gear'
import { setLang } from '../../src/i18n'
import type { Session, Settings, LoggedExercise } from '../../src/data/constants'
import type { Activity } from '../../src/data/sports'

const ORIGINAL_TZ = process.env.TZ
afterAll(() => { process.env.TZ = ORIGINAL_TZ; vi.useRealTimers(); setLang('fr') })

interface Report { count: Record<string, number>; examples: Record<string, string[]> }
const newReport = (): Report => ({ count: {}, examples: {} })
function record(r: Report, seed: number, vs: Violation[], where: string) {
  for (const x of vs) {
    r.count[x.rule] = (r.count[x.rule] ?? 0) + 1
    const ex = (r.examples[x.rule] ??= [])
    if (ex.length < 3) ex.push(`seed ${seed} ${where}: ${x.detail}`)
  }
}
function summary(r: Report): string {
  return Object.entries(r.count).sort((a, b) => b[1] - a[1])
    .map(([k, n]) => `  ${k} ×${n}\n${r.examples[k].map(e => `    ${e}`).join('\n')}`).join('\n')
}

function setNow(t: number) { vi.useFakeTimers(); vi.setSystemTime(t) }
function guard(r: Report, seed: number, where: string, fn: () => void) {
  try { fn() } catch (e) { record(r, seed, [{ rule: 'CRASH', detail: (e as Error).stack?.split('\n').slice(0, 3).join(' | ') ?? String(e) }], where) }
}

/** Séance « rest » alors qu'un groupe du split est reposé et faisable : bug. */
function restUnjustified(out: Session, history: readonly Session[], settings: Settings, acts: readonly Activity[], now: number): Violation[] {
  if (out.type !== 'rest') return []
  const ctx = equipmentContext(settings)
  const avail = availableExercises(ctx)
  const week = refRollingVolume(history, now, acts)
  const groups = new Set(Object.values(SESSION_TYPES).filter(t => t.split === out.split).flatMap(t => [...groupsForFocus(t.focus)]))
  const fresh = [...groups].filter(g => !(settings.excludedGroups ?? []).includes(g)
    && avail.some(e => e.group === g)
    && refHoursSince(history, g, now, acts) >= 48
    && (week[g] ?? 0) <= WEEKLY_SETS_TARGET - 1) // budget hebdo du muscle pas encore atteint
  return fresh.length ? [{ rule: 'repos-injustifié', detail: `${out.split}: ${fresh.join(',')} reposés` }] : []
}

// ── 1. Photos instantanées : un historique chaotique, toutes les entrées de l'algo ──────────

describe('chaos : instantanés', () => {
  it('aucun crash, NaN, matériel interdit, repos 48 h ou volume hors bornes', () => {
    const { base, runs } = chaosConfig(1500)
    const rep = newReport()
    for (let k = 0; k < runs; k++) {
      const seed = base + k
      const rng = makeRng(seed)
      process.env.TZ = rng.pick(TIMEZONES)
      const now = rng.bool(0.6) ? rng.pick(NOW_CANDIDATES) : rng.pick(NOW_CANDIDATES) + rng.float(-30, 30) * DAY
      setNow(now)
      setLang(rng.pick(LANGS))
      const clean = randomHistory(rng, now)
      const corrupted = rng.bool(0.3)
      const history = corrupted ? corrupt(rng, clean) : clean
      const settings = randomSettings(rng, now)
      const activities = randomActivities(rng, now)
      const checkIn = randomCheckIn(rng)
      const ctx = equipmentContext(settings)
      const tag = corrupted ? 'corrompu' : 'propre'

      guard(rep, seed, `next/${tag}`, () => {
        const deload = shouldProposeDeload(history, settings)
        const out = buildNextSession(history, settings, { activities, checkIn, acceptDeload: rng.bool(), deload: rng.bool(0.1), recovery: rng.pick(['good', 'medium', 'poor'] as const) })
        record(rep, seed, checkSession(out, { settings, ctx, history, activities, now, checkIn }), `next/${tag}`)
        record(rep, seed, restUnjustified(out, history, settings, activities, now), `next/${tag}`)
        const d = estimateDuration(out)
        if (!Number.isFinite(d) || d < 0) record(rep, seed, [{ rule: 'durée-NaN', detail: String(d) }], 'duration')
        void deload
      })
      guard(rep, seed, `forced/${tag}`, () => {
        const key = rng.pick(Object.keys(SESSION_TYPES))
        const out = buildSessionFromType(key, history, 'good', rng.bool(0.2), ctx, settings.excludedGroups ?? [], checkIn, activities)
        record(rep, seed, checkSession(out, { settings, ctx, history, activities, now, checkIn, forced: true }), `forced ${key}/${tag}`)
      })
      guard(rep, seed, `meso/${tag}`, () => {
        const m = detectMesocycle(history)
        if (!Number.isFinite(m.weeks)) record(rep, seed, [{ rule: 'méso-NaN', detail: String(m.weeks) }], 'meso')
        pickSplit(history, settings.weeklyTarget, settings)
      })
    }
    const s = summary(rep)
    if (s) console.log(`chaos instantanés (${runs} graines depuis ${base}) :\n${s}`)
    expect(rep.count, s).toEqual({})
  })
})

// ── 2. Vie d'un utilisateur chaotique sur des mois ────────────────────────────────────────

function userLogs(rng: Rng, s: Session): LoggedExercise[] {
  return s.exercises.filter(e => !e.skipped).map(e => {
    if (rng.bool(0.05)) return randomLog(rng, e.id, e.group, e.sets) // saisie n'importe comment
    const top = Number(e.repsTarget.split('-')[1] ?? e.repsTarget)
    const low = Number(e.repsTarget.split('-')[0])
    const strong = rng.bool(0.6)
    const reps = Array.from({ length: e.sets }, () => (strong ? top : Math.max(1, low + rng.int(-2, 1))))
    const unloaded = e.equipment === 'bodyweight' || e.equipment === 'band' || e.group === 'Core'
    const weight = unloaded ? null : (e.suggestedWeight ?? rng.pick([10, 20, 40, 60]))
    // Signal TROP FACILE / TROP DUR en masse (échelles), parfois à contre-sens des reps
    const feel = rng.bool(0.2) ? rng.pick(['easy', 'hard'] as const) : undefined
    return { id: e.id, name: e.name, group: e.group, weight, reps, rpe: rng.bool(0.15) ? null : (strong ? rng.pick([7, 7.5, 8]) : rng.pick([8.5, 9, 10])), notes: '', repsTarget: e.repsTarget, ...(feel ? { feel } : {}) }
  })
}

describe('chaos : vie simulée', () => {
  it('des mois de séances irrégulières restent cohérents', () => {
    const { base, runs } = chaosConfig(120)
    const rep = newReport()
    for (let k = 0; k < runs; k++) {
      const seed = base + 100000 + k
      const rng = makeRng(seed)
      process.env.TZ = rng.pick(TIMEZONES)
      let now = rng.pick(NOW_CANDIDATES) - 200 * DAY
      const settings: Settings = { ...randomSettings(rng, now), createdAt: new Date(now - DAY).toISOString(), excludedGroups: rng.bool(0.8) ? [] : [rng.pick(['Calves', 'Biceps', 'Chest', 'Quads'])] }
      if (settings.weeklyTarget < 1) settings.weeklyTarget = 3
      if (rng.bool(0.5)) settings.homeMaxDumbbellKg = undefined
      setLang(settings.language ?? 'fr')
      let perWeek = rng.int(1, 7)
      let history: Session[] = []
      const activities: Activity[] = []
      const steps = rng.int(30, 120)
      for (let i = 0; i < steps; i++) {
        // Temps qui passe : même jour, rythme normal, pause de 6 mois
        const r = rng.next()
        now += r < 0.1 ? rng.float(0.5, 5) * HOUR : r < 0.13 ? rng.float(100, 200) * DAY : r < 0.18 ? rng.float(14, 40) * DAY : (7 / perWeek) * DAY * rng.float(0.6, 1.4)
        setNow(now)
        if (rng.bool(0.05)) perWeek = rng.int(1, 7)
        if (rng.bool(0.15)) settings.location = settings.location === 'home' ? 'gym' : 'home'
        if (rng.bool(0.05)) settings.homeGear = rng.subset(GEAR_LIST) as Gear[]
        if (rng.bool(0.04)) settings.weeklyTarget = rng.int(1, 7)
        if (rng.bool(0.03)) setLang(rng.pick(LANGS))
        if (rng.bool(0.2)) activities.unshift({ id: `a${i}`, date: new Date(now - rng.float(1, 30) * HOUR).toISOString(), sport: rng.pick(['run', 'bike', 'climb', 'swim', 'hike', 'team', 'yoga'] as const), minutes: rng.pick([20, 45, 90, 180]), intensity: rng.pick(['easy', 'moderate', 'hard'] as const) })
        const checkIn = randomCheckIn(rng)
        const ctx = equipmentContext(settings)
        const where = `étape ${i}`
        let out: Session | null = null
        guard(rep, seed, where, () => {
          const forcedKey = rng.bool(0.08) ? rng.pick(Object.keys(SESSION_TYPES)) : null
          out = forcedKey
            ? buildSessionFromType(forcedKey, history, 'good', false, ctx, settings.excludedGroups ?? [], checkIn, activities)
            : buildNextSession(history, settings, { activities, checkIn, acceptDeload: rng.bool(0.7) })
          const vs = checkSession(out, { settings, ctx, history, activities, now, checkIn, forced: !!forcedKey })
          if (process.env.CHAOS_DEBUG && vs.length) console.log('DEBUG', seed, where, forcedKey, JSON.stringify(out.exercises.map(e => [e.id, e.group, e.role, e.sets, e.progressionNote?.slice(0, 40)])))
          record(rep, seed, vs, where)
          if (!forcedKey) record(rep, seed, restUnjustified(out, history, settings, activities, now), where)
          record(rep, seed, progressionChecks(out), where)
        })
        const s = out as Session | null
        if (!s || s.type === 'rest' || s.exercises.length === 0) continue
        // L'utilisateur fait (ou pas) la séance : passe des exos, en remplace, abandonne
        let exs = s.exercises.map(e => (rng.bool(0.1) ? { ...e, skipped: true } : e))
        if (rng.bool(0.15)) {
          const idx = rng.int(0, exs.length - 1)
          const alts = availableExercises(ctx).filter(d => d.group === exs[idx].group && !exs.some(e => e.id === d.id))
          if (alts.length) guard(rep, seed, `${where} swap`, () => {
            const alt = rng.pick(alts)
            exs = exs.map((e, j) => (j === idx ? { ...buildExerciseEntry(alt, (s.style as 'heavy' | 'hyper') || 'hyper', history, s.focus || 'upper', s.location === 'home', settings.homeMaxDumbbellKg), swapped: true } : e))
          })
        }
        if (rng.bool(0.05)) continue // abandon : séance jamais terminée
        const done: Session = { ...s, exercises: exs, completed: true, completedAt: new Date(now + HOUR).toISOString(), muscleGroups: [...new Set(exs.map(e => e.group))] }
        done.loggedExercises = userLogs(rng, done)
        history = [done, ...history]
        guard(rep, seed, `${where} deload`, () => { shouldProposeDeload(history, settings); detectMesocycle(history) })
      }
    }
    const s = summary(rep)
    if (s) console.log(`chaos vie simulée (${runs} graines) :\n${s}`)
    expect(rep.count, s).toEqual({})
  })
})

/** Progression : pas de saut de charge, pas de baisse sans raison (reprise, deload, plafond haltères). */
function progressionChecks(out: Session): Violation[] {
  const v: Violation[] = []
  for (const e of out.exercises) {
    const last = e.lastSession
    if (!last || last.weight == null || !(last.weight > 0) || last.weight > 400 || e.suggestedWeight == null) continue
    if (e.recoveryAdjusted || e.deloadAdjusted) continue
    // Un seul palier du matériel à la fois (barre 2,5, haltères 2-2,5, machine 5, kettlebell 4)
    if (e.suggestedWeight > last.weight + loadStep(e.equipment, last.weight)) v.push({ rule: 'progression-saut', detail: `${e.id} ${last.weight} → ${e.suggestedWeight}` })
    if (e.suggestedWeight < last.weight && !(e.equipment === 'dumbbell' && out.location === 'home')) v.push({ rule: 'progression-baisse', detail: `${e.id} ${last.weight} → ${e.suggestedWeight}` })
  }
  return v
}
