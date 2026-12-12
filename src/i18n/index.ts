import { useSyncExternalStore } from 'react'
import { fr } from './fr'
import { en } from './en'
import { pt } from './pt'

// ── Module i18n maison, sans dépendance ─────────────────────────────────────
// - fr.ts est la référence : en.ts doit avoir exactement les mêmes clés et
//   les mêmes paramètres (vérifié par le type Messages). Idem pour pt.ts
//   (portugais européen, pt-PT).
// - La langue courante est un état global (lu aussi par l'algo, qui produit
//   les notes de progression) ; les composants s'y abonnent via useT().

export type Lang = 'fr' | 'en' | 'pt'
export const LANGS: readonly Lang[] = ['fr', 'en', 'pt']

type Widen<T> = T extends (p: infer P) => string ? (p: P) => string : string
export type Messages = { [K in keyof typeof fr]: Widen<(typeof fr)[K]> }
export type MessageKey = keyof Messages
type Args<K extends MessageKey> = Messages[K] extends (p: infer P) => string ? [params: P] : []

const DICTS: Record<Lang, Messages> = { fr, en, pt }

/** Langue du navigateur : la 1re langue gérée (FR/EN/PT) trouvée ; anglais si aucune, français sans info. */
export function detectLang(languages?: readonly string[]): Lang {
  const list = languages ?? (typeof navigator !== 'undefined'
    ? (navigator.languages?.length ? navigator.languages : [navigator.language])
    : [])
  for (const l of list) {
    const code = (l || '').toLowerCase().slice(0, 2)
    if ((LANGS as readonly string[]).includes(code)) return code as Lang
  }
  return list.length ? 'en' : 'fr'
}

let current: Lang = 'fr'
const listeners = new Set<() => void>()

export function getLang(): Lang {
  return current
}

export function setLang(lang: Lang): void {
  if (lang === current) return
  current = lang
  if (typeof document !== 'undefined') document.documentElement.lang = lang
  listeners.forEach(l => l())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

/** Traduit une clé dans la langue courante (ou `lang` si fourni). */
export function t<K extends MessageKey>(key: K, ...args: Args<K>): string {
  return translate(current, key, ...args)
}

export function translate<K extends MessageKey>(lang: Lang, key: K, ...args: Args<K>): string {
  const msg = DICTS[lang][key] as string | ((p: unknown) => string)
  return typeof msg === 'function' ? msg((args as unknown[])[0]) : msg
}

/** Locale BCP 47 pour les dates. */
export function dateLocale(lang: Lang = current): string {
  return lang === 'fr' ? 'fr-FR' : lang === 'pt' ? 'pt-PT' : 'en-GB'
}

/** Langue courante, réactive (re-render au changement). */
export function useLang(): Lang {
  return useSyncExternalStore(subscribe, getLang, getLang)
}

/** `t` réactif : le composant se re-rend quand la langue change. */
export function useT(): typeof t {
  useLang()
  return t
}

/**
 * Titre de séance affiché dans la langue courante. Les séances déjà enregistrées
 * gardent le libellé de leur langue d'origine (« · Maison », « Reprise Full Body »).
 */
export function localizeSessionType(type: string): string {
  let out = type
  for (const l of LANGS) {
    out = out.replace(DICTS[l]['session.comeback'], t('session.comeback'))
    const suffix = DICTS[l]['session.homeSuffix']
    if (out.endsWith(suffix)) out = out.slice(0, -suffix.length) + t('session.homeSuffix')
  }
  return out
}

/** Consigne d'exo traduite (clé `cue.<id>`), sinon le texte de la bibliothèque. */
export function exerciseCue(id: string, fallback?: string): string {
  const key = `cue.${id}`
  return key in DICTS[current] ? (DICTS[current] as Record<string, unknown>)[key] as string : fallback ?? ''
}

export interface ExerciseGuideText { muscles: string; setup: string; how: string; tips: string; avoid: string }

/** Fiche exercice traduite (clés `guide.<id>.*`), null si l'exo n'en a pas. */
export function exerciseGuide(id: string): ExerciseGuideText | null {
  const d = DICTS[current] as Record<string, unknown>
  const get = (f: keyof ExerciseGuideText) => d[`guide.${id}.${f}`]
  const muscles = get('muscles')
  if (typeof muscles !== 'string') return null
  return { muscles, setup: get('setup') as string, how: get('how') as string, tips: get('tips') as string, avoid: get('avoid') as string }
}
