import { vi } from 'vitest'
import { buildNextSession } from '../../src/algo/sessionBuilder'
import type { Session, Settings } from '../../src/data/constants'
import type { Gear, Location } from '../../src/data/gear'
import { isoWeekKey } from '../../src/algo/deload'
import type { Activity, Intensity, SportId } from '../../src/data/sports'
import { activityRecoveryHours } from '../../src/algo/activities'

/** Activité hors muscu planifiée : jour (0 = lundi S1) + heures de décalage par rapport à 18 h */
export interface SimActivity { day: number; hourOffset?: number; sport: SportId; minutes: number; intensity: Intensity }

export const MAIN = ['Chest', 'Back', 'Shoulders', 'Quads', 'Hamstrings', 'Glutes', 'Triceps', 'Biceps', 'Calves'] as const

import { ASSISTS as ASSIST } from '../../src/algo/volume'

export interface Day { day: number; location: Location }
export interface SimResult {
  sessions: Session[]
  /** semaine ISO → muscle → séries dures (fractionnaires) */
  weekly: Record<string, Record<string, number>>
  /** semaine ISO → muscle → nb de séances qui l'ont travaillé en direct */
  hits: Record<string, Record<string, number>>
  /** violations 48 h : [muscle, heures] */
  restViolations: [string, number][]
}

const START = new Date('2026-01-05T18:00:00Z').getTime() // lundi
const DAY = 86400000

export function simulate(days: Day[], base: Partial<Settings>, homeGear: Gear[] = ['dumbbell', 'pullup_bar', 'band'], acts: SimActivity[] = []): SimResult {
  let sessions: Session[] = []
  const weekly: SimResult['weekly'] = {}
  const hits: SimResult['hits'] = {}
  const lastHit: Record<string, number> = {}
  const restViolations: [string, number][] = []
  const allActs: Activity[] = acts.map((a, i) => ({
    id: `a${i}`, date: new Date(START + a.day * DAY + (a.hourOffset ?? 0) * 3600000).toISOString(),
    sport: a.sport, minutes: a.minutes, intensity: a.intensity,
  }))
  vi.useFakeTimers()
  try {
    for (const d of days) {
      const now = START + d.day * DAY
      vi.setSystemTime(now)
      const settings: Settings = {
        weeklyTarget: 3, adaptiveDeload: true, strictRest: true,
        createdAt: new Date(START - DAY).toISOString(),
        ...base, location: d.location, homeGear,
      }
      const activities = allActs.filter(a => new Date(a.date).getTime() <= now)
      const s = buildNextSession(sessions, settings, { activities })
      if (s.type === 'rest' || s.exercises.length === 0) continue
      const done: Session = {
        ...s, date: new Date(now).toISOString(), completed: true,
        loggedExercises: s.exercises.map(e => {
          const top = Number(e.repsTarget.split('-')[1] ?? e.repsTarget)
          return { id: e.id, name: e.name, group: e.group, weight: e.suggestedWeight ?? (e.equipment === 'bodyweight' || e.equipment === 'band' ? null : 20), reps: Array(e.sets).fill(top - 1), rpe: 7.5, notes: '' }
        }),
      }
      sessions = [done, ...sessions] // le store renvoie récent → ancien
      const wk = isoWeekKey(new Date(now))
      weekly[wk] ??= {}; hits[wk] ??= {}
      const direct = new Set<string>()
      for (const e of s.exercises) {
        if (e.group === 'Core') continue
        weekly[wk][e.group] = (weekly[wk][e.group] ?? 0) + e.sets
        direct.add(e.group)
        if (e.role === 'compound') for (const a of ASSIST[e.group] ?? []) weekly[wk][a] = (weekly[wk][a] ?? 0) + e.sets * 0.5
      }
      for (const g of direct) {
        hits[wk][g] = (hits[wk][g] ?? 0) + 1
        if (lastHit[g] !== undefined && now - lastHit[g] < 48 * 3600000) restViolations.push([g, (now - lastHit[g]) / 3600000])
        lastHit[g] = now
        // Récup imposée par une activité hors muscu
        for (const a of activities) {
          const since = (now - new Date(a.date).getTime()) / 3600000
          if (since < activityRecoveryHours(a, g)) restViolations.push([`${g}<${a.sport}`, since])
        }
      }
    }
  } finally {
    vi.useRealTimers()
  }
  return { sessions, weekly, hits, restViolations }
}

/** Planning : jours de la semaine (0 = lundi) répétés sur n semaines, lieu par séance. */
export function plan(weeks: number, weekDays: number[], loc: (i: number) => Location): Day[] {
  const out: Day[] = []
  let i = 0
  for (let w = 0; w < weeks; w++) for (const d of weekDays) out.push({ day: w * 7 + d, location: loc(i++) })
  return out
}

export function table(r: SimResult, fromWeek = 0): string {
  const weeks = Object.keys(r.weekly).sort().slice(fromWeek)
  const head = 'muscle'.padEnd(11) + weeks.map(w => w.slice(-3).padStart(9)).join('')
  const rows = MAIN.map(m => m.padEnd(11) + weeks.map(w => `${(r.weekly[w][m] ?? 0).toFixed(1)}/${r.hits[w][m] ?? 0}x`.padStart(9)).join(''))
  return [head, ...rows].join('\n')
}
