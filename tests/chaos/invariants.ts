// Invariants vérifiés sur chaque séance produite par l'algo.
import type { Session, Settings } from '../../src/data/constants'
import { ALL_EXERCISES } from '../../src/data/library'
import { isAvailable } from '../../src/data/gear'
import { ladderOf } from '../../src/data/ladders'
import type { EquipmentContext } from '../../src/data/gear'
import type { Activity } from '../../src/data/sports'
import { activityHoursEquivalent, activityWeekVolume } from '../../src/algo/activities'
import { fractionalVolume, MAX_SETS_PER_MUSCLE_SESSION, WEEKLY_SETS_TARGET } from '../../src/algo/volume'
import { estimateMinutes } from '../../src/algo/checkIn'
import { HOUR, DAY } from './gen'

export interface Violation { rule: string; detail: string }

const BAD_TEXT = /NaN|undefined|null|Infinity|\{\w+\}|\[object/

/** Date valide et passée (référence indépendante de l'algo). */
export function validPast(s: Session, now: number): number | null {
  const t = new Date(s.date as unknown as string).getTime()
  return Number.isFinite(t) && t <= now ? t : null
}

/** Groupes travaillés par une séance de l'historique, d'après ses exos s'ils existent. */
function groupsOf(s: Session): string[] {
  const fromEx = Array.isArray(s.exercises) ? s.exercises.map(e => e?.group).filter((g): g is string => typeof g === 'string') : []
  const mg = Array.isArray(s.muscleGroups) ? s.muscleGroups : []
  return [...new Set([...mg, ...fromEx])]
}

/** Heures depuis le dernier travail d'un groupe, séances futures/corrompues ignorées. */
export function refHoursSince(sessions: readonly Session[], g: string, now: number, activities: readonly Activity[] = []): number {
  let last = -Infinity
  for (const s of sessions) {
    if (s?.completed !== true) continue
    const t = validPast(s, now)
    if (t !== null && t > last && groupsOf(s).includes(g)) last = t
  }
  const lift = last === -Infinity ? Infinity : (now - last) / HOUR
  return Math.min(lift, activityHoursEquivalent(activities, g, now))
}

/** Volume fractionnaire des séances terminées et valides sur 7 j glissants. */
export function refRollingVolume(sessions: readonly Session[], now: number, activities: readonly Activity[] = []): Record<string, number> {
  const out: Record<string, number> = { ...activityWeekVolume(activities, now) }
  for (const s of sessions) {
    if (s?.completed !== true || !Array.isArray(s.exercises)) continue
    const t = validPast(s, now)
    if (t === null || t < now - 7 * DAY + HOUR) continue
    const exs = s.exercises.filter(e => e && Number.isFinite(e.sets) && ALL_EXERCISES.some(d => d.id === e.id))
    for (const [g, v] of Object.entries(fractionalVolume(exs))) out[g] = (out[g] ?? 0) + v
  }
  return out
}

export interface CheckOpts {
  settings: Settings
  ctx: EquipmentContext
  history: readonly Session[]
  activities: readonly Activity[]
  now: number
  checkIn?: { energy: string; minutes: number | null }
  /** Séance choisie par l'utilisateur (type forcé) : pas de contrôle 48 h ni de séance non vide */
  forced?: boolean
}

export function checkSession(out: Session, o: CheckOpts): Violation[] {
  const v: Violation[] = []
  const add = (rule: string, detail: string) => v.push({ rule, detail })

  for (const [k, val] of Object.entries({ type: out.type, note: out.note ?? '', name: out.name ?? '', id: out.id })) {
    if (typeof val !== 'string') add('texte-type', `${k}=${String(val)}`)
    else if (BAD_TEXT.test(val)) add('texte-pourri', `${k}="${val}"`)
  }
  if (!Number.isFinite(new Date(out.date).getTime())) add('date-séance', out.date)
  if (!Array.isArray(out.exercises)) { add('exos-absents', String(out.exercises)); return v }

  const ids = new Set<string>()
  const excluded = o.settings.excludedGroups ?? []
  for (const e of out.exercises) {
    const where = `${e.id}`
    if (ids.has(e.id)) add('doublon', where)
    ids.add(e.id)
    if (!Number.isInteger(e.sets) || e.sets < 1 || e.sets > 6) add('sets', `${where} sets=${e.sets}`)
    if (!Number.isFinite(e.restSeconds) || e.restSeconds < 30 || e.restSeconds > 300) add('repos-exo', `${where} rest=${e.restSeconds}`)
    if (!Number.isFinite(e.rpeTarget) || e.rpeTarget < 5.5 || e.rpeTarget > 10) add('rpe-cible', `${where} rpe=${e.rpeTarget}`)
    const m = /^(\d+)(?:-(\d+))?$/.exec(e.repsTarget ?? '')
    if (!m) add('reps-format', `${where} "${e.repsTarget}"`)
    else if (Number(m[1]) < 1 || (m[2] !== undefined && Number(m[2]) < Number(m[1]))) add('reps-bornes', `${where} "${e.repsTarget}"`)
    if (e.suggestedWeight !== null && e.suggestedWeight !== undefined) {
      if (!Number.isFinite(e.suggestedWeight) || e.suggestedWeight <= 0) add('charge-invalide', `${where} ${e.suggestedWeight}`)
      else if (e.suggestedWeight > 400) add('charge-absurde', `${where} ${e.suggestedWeight} kg`)
    }
    if (o.ctx.location === 'home' && o.ctx.maxDumbbellKg && o.ctx.maxDumbbellKg > 0 && e.equipment === 'dumbbell'
      && e.suggestedWeight != null && e.suggestedWeight > o.ctx.maxDumbbellKg) add('haltère-max', `${where} ${e.suggestedWeight} > ${o.ctx.maxDumbbellKg}`)
    for (const txt of [e.progressionNote ?? '', e.name ?? '']) if (BAD_TEXT.test(txt)) add('texte-pourri', `${where}: "${txt}"`)
    const def = ALL_EXERCISES.find(d => d.id === e.id)
    if (!def) add('exo-inconnu', where)
    // Salle : les crans poids du corps d'une échelle (même « maison ») servent à redescendre
    else if (!isAvailable(def, o.ctx) && !(o.ctx.location !== 'home' && ladderOf(def.id))) add('matériel', `${where} (${o.ctx.location ?? 'gym'}, gear=${(o.ctx.homeGear ?? []).join('+')})`)
    if (excluded.includes(e.group)) add('groupe-exclu', `${where} ${e.group}`)
  }

  if (o.checkIn?.minutes != null && out.exercises.length > 3 && estimateMinutes(out.exercises) > Math.max(o.checkIn.minutes, 0)) {
    add('durée', `${estimateMinutes(out.exercises)} min > ${o.checkIn.minutes} (${out.exercises.length} exos)`)
  }

  const vol = fractionalVolume(out.exercises)
  const week = refRollingVolume(o.history, o.now, o.activities)
  for (const [g, x] of Object.entries(vol)) {
    if (x > MAX_SETS_PER_MUSCLE_SESSION + 2) add('volume-séance', `${g} ${x}`)
    // Séries directes : budget 12/sem (+4 de tolérance : minimum 2 séries par exo + assistances).
    // Choix assumé : les assistances des polys (0,5) ne sont pas plafonnées, un muscle « plein »
    // reçoit encore du volume indirect (fessiers via squat/SDT) sans qu'on coupe les squats.
    const direct = out.exercises.filter(e => e.group === g).reduce((n, e) => n + e.sets, 0)
    const total = (week[g] ?? 0) + x
    if (direct > 0 && total > WEEKLY_SETS_TARGET + 4) add('volume-7j', `${g} ${week[g]?.toFixed(1)}+${x} (direct ${direct})`)
  }

  if (o.forced) return v

  const main = out.exercises.filter(e => e.group !== 'Core')
  if (out.type !== 'rest' && main.length === 0) add('séance-vide', `${out.type} (${out.exercises.map(e => e.id).join(',')})`)

  if (o.settings.strictRest) {
    for (const g of new Set(main.map(e => e.group))) {
      const h = refHoursSince(o.history, g, o.now, o.activities)
      if (h < 48) add('repos-48h', `${g} retravaillé après ${h.toFixed(1)} h (${out.type})`)
    }
  }
  return v
}
