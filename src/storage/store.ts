import { STORAGE_KEY } from '../data/constants'
import {
  FIREBASE_ENABLED, initFirebase,
  signInAnonymously, onAuthStateChanged, signOut,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail,
  EmailAuthProvider, GoogleAuthProvider, linkWithCredential, linkWithPopup,
  signInWithPopup, signInWithCredential,
  doc, setDoc, getDoc, collection, getDocs, query, orderBy, deleteDoc,
  type User,
} from './firebase'
import type { Session, Settings, AppData } from '../data/constants'
import type { Activity } from '../data/sports'
import type { Auth } from 'firebase/auth'
import type { Firestore } from 'firebase/firestore'
import { enqueue, dequeue, reconcile, cleanSession, byDateDesc, type Op } from './sync'

const OUTBOX_KEY = 'forge_outbox_v1'
/** uid du compte dont le localStorage est le miroir */
const SYNC_UID_KEY = 'forge_sync_uid'

export interface Account {
  uid: string
  email: string | null
  /** Compte invité (anonyme) : données sur cet appareil uniquement */
  anonymous: boolean
  provider: 'password' | 'google' | null
}

export interface SyncSnapshot {
  enabled: boolean
  account: Account | null
  /** Écritures pas encore envoyées au cloud */
  pending: number
}

const EMPTY: AppData = { sessions: [], settings: null, currentSession: null, activities: [] }

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((res, rej) => {
    const id = setTimeout(() => rej(new Error('timeout')), ms)
    p.then(v => { clearTimeout(id); res(v) }, e => { clearTimeout(id); rej(e) })
  })
}

/** false seulement si le navigateur sait qu'il est hors ligne */
function online(): boolean {
  return typeof navigator === 'undefined' || navigator.onLine !== false
}

function errCode(e: unknown): string {
  return typeof e === 'object' && e && 'code' in e ? String((e as { code: unknown }).code) : ''
}

export class Store {
  private uid: string | null = null
  private auth: Auth | null = null
  private fs: Firestore | null = null
  private _firebaseOn = false
  private flushing: Promise<void> = Promise.resolve()
  private listeners = new Set<() => void>()
  private snap: SyncSnapshot = { enabled: FIREBASE_ENABLED, account: null, pending: 0 }

  private initing: Promise<void> | null = null

  /** Idempotent ; peut être relancé au retour du réseau si le 1er essai a échoué. */
  init(): Promise<void> {
    if (!FIREBASE_ENABLED || this._firebaseOn) return Promise.resolve()
    this.initing ??= this.doInit().finally(() => { this.initing = null })
    return this.initing
  }

  private async doInit(): Promise<void> {
    try {
      const { auth, fs } = initFirebase()
      this.auth = auth
      this.fs = fs
      // 1er état d'auth (session persistée) ; anonyme seulement s'il n'y a personne.
      // signInAnonymously sur un compte email/Google le remplacerait.
      const existing = await new Promise<User | null>(res => {
        const off = onAuthStateChanged(auth, u => { off(); res(u) })
      })
      const user = existing ?? (await signInAnonymously(auth)).user
      this.uid = user.uid
      this._firebaseOn = true
      if (typeof window !== 'undefined') {
        window.addEventListener('online', () => { void this.flush() })
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') void this.flush()
        })
      }
    } catch (e) {
      console.warn('Firebase init failed, using localStorage only:', e)
      this._firebaseOn = false
    }
    this.emit()
  }

  // ── Abonnement (compte + file d'attente) pour l'UI ────────────────────────
  subscribe = (l: () => void): (() => void) => {
    this.listeners.add(l)
    return () => { this.listeners.delete(l) }
  }
  getSnapshot = (): SyncSnapshot => this.snap

  private emit(): void {
    const u = this.auth?.currentUser ?? null
    const pid = u?.providerData[0]?.providerId
    this.snap = {
      enabled: FIREBASE_ENABLED,
      account: u ? {
        uid: u.uid,
        email: u.email,
        anonymous: u.isAnonymous,
        provider: pid === 'password' ? 'password' : pid === 'google.com' ? 'google' : null,
      } : null,
      pending: this.readOutbox().length,
    }
    this.listeners.forEach(l => l())
  }

  // ── localStorage ──────────────────────────────────────────────────────────
  private readLocal(): AppData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? JSON.parse(raw) : { ...EMPTY }
    } catch {
      return { ...EMPTY }
    }
  }

  private writeLocal(data: AppData): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch (e) { console.warn(e) }
  }

  private readOutbox(): Op[] {
    try {
      const raw = localStorage.getItem(OUTBOX_KEY)
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  }

  private writeOutbox(ops: Op[]): void {
    try {
      localStorage.setItem(OUTBOX_KEY, JSON.stringify(ops))
    } catch (e) { console.warn(e) }
  }

  // ── Chargement + fusion ───────────────────────────────────────────────────
  private async fetchCloud(fs: Firestore, uid: string): Promise<AppData> {
    const [userSnap, sessSnap, curSnap, actSnap] = await Promise.all([
      getDoc(doc(fs, `users/${uid}`)),
      getDocs(query(collection(fs, `users/${uid}/sessions`), orderBy('date', 'desc'))),
      getDoc(doc(fs, `users/${uid}/state/current`)),
      getDocs(query(collection(fs, `users/${uid}/activities`), orderBy('date', 'desc'))),
    ])
    const settings = userSnap.exists() ? ((userSnap.data() as { settings?: Settings }).settings ?? null) : null
    const sessions: Session[] = []
    sessSnap.forEach(d => sessions.push(d.data() as Session))
    const activities: Activity[] = []
    actSnap.forEach(d => activities.push(d.data() as Activity))
    const currentSession = curSnap.exists() ? (curSnap.data() as Session) : null
    return { sessions, settings, currentSession, activities }
  }

  /** Données de l'appareil, sans réseau (démarrage instantané, hors ligne). */
  loadLocal(): AppData {
    return this.readLocal()
  }

  async loadAll(): Promise<AppData> {
    const local = this.readLocal()
    if (!this._firebaseOn || !this.fs || !this.uid || !online()) return local
    const uid = this.uid
    try {
      const cloud = await withTimeout(this.fetchCloud(this.fs, uid), 10000)
      if (this.uid !== uid) return this.readLocal()
      // Pas de marqueur (1er lancement de cette version) ou autre compte :
      // on envoie au compte tout ce que l'appareil a en plus.
      const migrate = localStorage.getItem(SYNC_UID_KEY) !== uid
      const fresh = this.readLocal()
      const { data, outbox } = reconcile(fresh, cloud, this.readOutbox(), migrate)
      this.writeLocal(data)
      this.writeOutbox(outbox)
      localStorage.setItem(SYNC_UID_KEY, uid)
      this.emit()
      void this.flush()
      return data
    } catch (e) {
      console.warn('Firestore load failed, using local:', e)
      return local
    }
  }

  // ── Envoi de la file d'attente ────────────────────────────────────────────
  flush(): Promise<void> {
    this.flushing = this.flushing.then(() => this.doFlush()).catch(e => console.warn(e))
    return this.flushing
  }

  private async doFlush(): Promise<void> {
    if (!this._firebaseOn || !this.fs || !this.uid || !online()) return
    const fs = this.fs
    const uid = this.uid
    // On n'écrit dans un compte que si le local est bien son miroir
    if (localStorage.getItem(SYNC_UID_KEY) !== uid) return
    for (const op of this.readOutbox()) {
      if (this.uid !== uid) return
      // Sans persistance Firestore, setDoc hors ligne ne rend jamais la main :
      // on abandonne au bout de 20 s, l'op reste dans la file pour le prochain essai.
      await withTimeout(this.pushOp(fs, uid, op, this.readLocal()), 20000)
      this.writeOutbox(dequeue(this.readOutbox(), op))
      this.emit()
    }
  }

  private async pushOp(fs: Firestore, uid: string, op: Op, local: AppData): Promise<void> {
    const base = `users/${uid}`
    if (op.kind === 'session') {
      const ref = doc(fs, `${base}/sessions/${op.id}`)
      const item = local.sessions.find(s => s.id === op.id)
      if (op.del) await deleteDoc(ref)
      else if (item) await setDoc(ref, cleanSession(item))
    } else if (op.kind === 'activity') {
      const ref = doc(fs, `${base}/activities/${op.id}`)
      const item = (local.activities ?? []).find(a => a.id === op.id)
      if (op.del) await deleteDoc(ref)
      else if (item) await setDoc(ref, item)
    } else if (op.kind === 'settings') {
      if (local.settings) await setDoc(doc(fs, base), { settings: local.settings }, { merge: true })
    } else {
      const ref = doc(fs, `${base}/state/current`)
      if (local.currentSession) await setDoc(ref, cleanSession(local.currentSession))
      else await deleteDoc(ref)
    }
  }

  private queue(op: Op): void {
    if (!FIREBASE_ENABLED) return
    this.writeOutbox(enqueue(this.readOutbox(), op))
    this.emit()
    void this.flush()
  }

  // ── Écritures (local immédiat, cloud en arrière-plan) ─────────────────────
  async saveSettings(settings: Settings): Promise<void> {
    const local = this.readLocal()
    local.settings = settings
    this.writeLocal(local)
    this.queue({ kind: 'settings', id: '' })
  }

  async saveSession(session: Session): Promise<void> {
    const local = this.readLocal()
    const idx = local.sessions.findIndex(s => s.id === session.id)
    if (idx >= 0) local.sessions[idx] = session
    else local.sessions.unshift(session)
    // Date modifiée depuis l'historique : on garde l'ordre récent → ancien
    if (idx >= 0) local.sessions.sort(byDateDesc)
    this.writeLocal(local)
    this.queue({ kind: 'session', id: session.id })
  }

  async deleteSession(sessionId: string): Promise<void> {
    const local = this.readLocal()
    local.sessions = local.sessions.filter(s => s.id !== sessionId)
    this.writeLocal(local)
    this.queue({ kind: 'session', id: sessionId, del: true })
  }

  async saveActivity(activity: Activity): Promise<void> {
    const local = this.readLocal()
    local.activities = [activity, ...(local.activities ?? []).filter(a => a.id !== activity.id)]
    this.writeLocal(local)
    this.queue({ kind: 'activity', id: activity.id })
  }

  async deleteActivity(id: string): Promise<void> {
    const local = this.readLocal()
    local.activities = (local.activities ?? []).filter(a => a.id !== id)
    this.writeLocal(local)
    this.queue({ kind: 'activity', id, del: true })
  }

  async saveCurrentSession(session: Session | null): Promise<void> {
    const local = this.readLocal()
    local.currentSession = session
    this.writeLocal(local)
    this.queue({ kind: 'current', id: '' })
  }

  // ── Compte ────────────────────────────────────────────────────────────────
  private async requireAuth(): Promise<Auth> {
    if (!this._firebaseOn) await this.init()
    if (!this.auth || !this._firebaseOn) throw Object.assign(new Error('offline'), { code: 'auth/network-request-failed' })
    return this.auth
  }

  private afterAuth(auth: Auth): void {
    this.uid = auth.currentUser?.uid ?? this.uid
    this.emit()
  }

  /** Crée un compte email. Depuis le compte invité, le même uid est conservé (données gardées). */
  async signUpEmail(email: string, password: string): Promise<void> {
    const auth = await this.requireAuth()
    const cur = auth.currentUser
    if (cur?.isAnonymous) await linkWithCredential(cur, EmailAuthProvider.credential(email, password))
    else await createUserWithEmailAndPassword(auth, email, password)
    // linkWithCredential ne déclenche pas toujours de nouvel état : rafraîchir l'email
    await auth.currentUser?.reload()
    this.afterAuth(auth)
  }

  async signInEmail(email: string, password: string): Promise<void> {
    const auth = await this.requireAuth()
    await signInWithEmailAndPassword(auth, email, password)
    this.afterAuth(auth)
  }

  /** Google en popup (le redirect est cassé sur Safari quand authDomain ≠ domaine de l'app). */
  async signInGoogle(): Promise<void> {
    const auth = await this.requireAuth()
    const provider = new GoogleAuthProvider()
    provider.setCustomParameters({ prompt: 'select_account' })
    const cur = auth.currentUser
    if (cur?.isAnonymous) {
      try {
        await linkWithPopup(cur, provider)
      } catch (e) {
        // Compte Google déjà utilisé : on s'y connecte, la fusion se fait au chargement
        if (errCode(e) !== 'auth/credential-already-in-use') throw e
        const cred = GoogleAuthProvider.credentialFromError(e as never)
        if (!cred) throw e
        await signInWithCredential(auth, cred)
      }
    } else {
      await signInWithPopup(auth, provider)
    }
    this.afterAuth(auth)
  }

  async resetPassword(email: string): Promise<void> {
    const auth = await this.requireAuth()
    await sendPasswordResetEmail(auth, email)
  }

  /**
   * Déconnexion : vide les données de cet appareil (elles restent dans le compte)
   * et repart en invité. Refusée s'il reste des écritures non envoyées.
   */
  async signOutAndClear(): Promise<'ok' | 'pending'> {
    const auth = await this.requireAuth()
    await withTimeout(this.flush(), 8000).catch(() => undefined)
    if (this.readOutbox().length > 0) return 'pending'
    await signOut(auth)
    localStorage.removeItem(STORAGE_KEY)
    localStorage.removeItem(OUTBOX_KEY)
    localStorage.removeItem(SYNC_UID_KEY)
    try {
      const user = (await signInAnonymously(auth)).user
      this.uid = user.uid
      localStorage.setItem(SYNC_UID_KEY, user.uid)
    } catch (e) {
      console.warn('Anonymous sign-in failed after sign-out:', e)
      this.uid = null
      this._firebaseOn = false
    }
    this.emit()
    return 'ok'
  }

  /** Efface les données locales de l'appareil (bouton RESET). */
  clearLocal(): void {
    localStorage.removeItem(STORAGE_KEY)
    localStorage.removeItem(OUTBOX_KEY)
    localStorage.removeItem(SYNC_UID_KEY)
  }

  isFirebase(): boolean { return this._firebaseOn }
  getUid(): string | null { return this.uid }
}

export const store = new Store()
