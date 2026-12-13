import type { AppData, Session } from '../data/constants'

// ── Synchro local ⇄ Firestore, logique pure (testée sans Firebase) ──────────
// Le local reste la source affichée. Chaque écriture locale ajoute une
// opération dans une file d'attente (outbox) persistée ; la file est vidée
// vers Firestore dès que possible. Au chargement, les données cloud sont
// prises comme base puis les opérations encore en attente sont rejouées
// par-dessus : une séance faite hors ligne n'est jamais écrasée.

export type OpKind = 'session' | 'activity' | 'settings' | 'current'

export interface Op {
  kind: OpKind
  /** id de la séance / activité ; '' pour settings et current */
  id: string
  /** Suppression (séance / activité). Pour 'current', la valeur locale fait foi (null = supprimer). */
  del?: boolean
  /** Version : seule l'opération exacte envoyée est retirée de la file */
  v?: number
}

const sameOp = (a: Op, b: Op) => a.kind === b.kind && a.id === b.id

/** Ajoute une opération ; une opération plus ancienne sur le même objet est remplacée. */
let counter = 0
export function enqueue(outbox: readonly Op[], op: Op): Op[] {
  return [...outbox.filter(o => !sameOp(o, op)), { ...op, v: Date.now() * 1000 + (counter++ % 1000) }]
}

/** Retire une opération après écriture réussie, sauf si elle a été remplacée entre-temps. */
export function dequeue(outbox: readonly Op[], op: Op): Op[] {
  return outbox.filter(o => !(sameOp(o, op) && o.v === op.v))
}

export const byDateDesc = <T extends { date: string }>(a: T, b: T) =>
  (b.date || '').localeCompare(a.date || '')

function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  const idx = list.findIndex(x => x.id === item.id)
  if (idx < 0) return [item, ...list]
  const copy = [...list]
  copy[idx] = item
  return copy
}

/** Applique les opérations en attente (valeurs locales) sur une base cloud. */
export function applyOps(cloud: AppData, local: AppData, ops: readonly Op[]): AppData {
  let sessions = [...cloud.sessions]
  let activities = [...(cloud.activities ?? [])]
  let settings = cloud.settings
  let currentSession = cloud.currentSession
  for (const op of ops) {
    if (op.kind === 'session') {
      if (op.del) sessions = sessions.filter(s => s.id !== op.id)
      else {
        const item = local.sessions.find(s => s.id === op.id)
        if (item) sessions = upsert(sessions, item)
      }
    } else if (op.kind === 'activity') {
      if (op.del) activities = activities.filter(a => a.id !== op.id)
      else {
        const item = (local.activities ?? []).find(a => a.id === op.id)
        if (item) activities = upsert(activities, item)
      }
    } else if (op.kind === 'settings') {
      settings = local.settings ?? settings
    } else {
      currentSession = local.currentSession
    }
  }
  return {
    sessions: sessions.sort(byDateDesc),
    activities: activities.sort(byDateDesc),
    settings,
    currentSession,
  }
}

/**
 * Opérations qui envoient vers un compte les données locales qu'il n'a pas
 * encore (1re connexion, changement de compte, 1er lancement de cette version).
 * Séances et activités : union par id, la version cloud gagne en cas de doublon.
 * Réglages et séance en cours : ceux du cloud gagnent s'ils existent.
 */
export function migrationOps(local: AppData, cloud: AppData): Op[] {
  const ops: Op[] = []
  const cloudSess = new Set(cloud.sessions.map(s => s.id))
  for (const s of local.sessions) if (!cloudSess.has(s.id)) ops.push({ kind: 'session', id: s.id })
  const cloudAct = new Set((cloud.activities ?? []).map(a => a.id))
  for (const a of local.activities ?? []) if (!cloudAct.has(a.id)) ops.push({ kind: 'activity', id: a.id })
  if (!cloud.settings && local.settings) ops.push({ kind: 'settings', id: '' })
  if (!cloud.currentSession && local.currentSession) ops.push({ kind: 'current', id: '' })
  return ops
}

export interface Reconciled {
  data: AppData
  /** File d'attente à persister puis envoyer */
  outbox: Op[]
}

/**
 * Fusion au chargement.
 * - migrate = false (même compte) : base cloud + opérations en attente.
 * - migrate = true (autre compte ou pas encore de marqueur) : base cloud +
 *   tout ce que le local a en plus. L'ancienne file est ignorée (elle visait
 *   un autre compte) sauf ses écritures, déjà couvertes par l'union.
 */
export function reconcile(local: AppData, cloud: AppData, outbox: readonly Op[], migrate: boolean): Reconciled {
  const ops = migrate ? migrationOps(local, cloud).reduce<Op[]>(enqueue, []) : [...outbox]
  return { data: applyOps(cloud, local, ops), outbox: ops }
}

/** Retire les champs techniques avant écriture Firestore. */
export function cleanSession(s: Session): Session {
  const { _docId, ...rest } = s
  void _docId
  return rest
}
