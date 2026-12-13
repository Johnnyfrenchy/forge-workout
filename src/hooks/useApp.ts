import { useState, useEffect, useMemo, useCallback, useRef, createContext, useContext } from 'react'
import { createLatest } from './latestState'
import { store } from '../storage/store'
import { byDateDesc } from '../storage/sync'
import type { Session, Settings, AppData } from '../data/constants'
import type { Activity } from '../data/sports'
import { setLang, detectLang } from '../i18n'
import { configureSound } from '../audio/sound'
import { resolveSound } from '../audio/cues'

export interface AppContextValue {
  bootState: 'loading' | 'needsOnboarding' | 'ready'
  sessions: Session[]
  /** Séances hors muscu */
  activities: Activity[]
  settings: Settings | null
  currentSession: Session | null
  tab: string
  setTab: (tab: string) => void
  completeOnboarding: (newSettings: Settings) => Promise<void>
  updateSettings: (patch: Partial<Settings>) => Promise<void>
  startSession: (session: Session) => Promise<void>
  updateCurrentSession: (updater: Session | ((cs: Session) => Session)) => Promise<void>
  finishSession: (finalSession: Session) => Promise<void>
  discardCurrentSession: () => Promise<void>
  deleteSession: (id: string) => Promise<void>
  /** Modifie une séance terminée (depuis l'historique) ; synchro comme une nouvelle écriture */
  updateSession: (session: Session) => Promise<void>
  addActivity: (activity: Activity) => Promise<void>
  deleteActivity: (id: string) => Promise<void>
  isFirebase: boolean
  /** Après connexion / création de compte : recharge et fusionne les données du compte */
  reloadFromAccount: () => Promise<void>
  /** Déconnexion : 'pending' si des données ne sont pas encore envoyées */
  signOut: () => Promise<'ok' | 'pending'>
}

export const AppContext = createContext<AppContextValue | null>(null)

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}

export function useAppState() {
  const [bootState, setBootState] = useState<'loading' | 'needsOnboarding' | 'ready'>('loading')
  const [sessions, setSessions] = useState<Session[]>([])
  const [activities, setActivities] = useState<Activity[]>([])
  const [settings, setSettingsState] = useState<Settings | null>(null)
  const settingsRef = useRef(createLatest<Settings | null>(null))
  const setSettings = useCallback((v: Settings | null) => { settingsRef.current.set(v); setSettingsState(v) }, [])
  const [currentSession, setCurrentSessionState] = useState<Session | null>(null)
  const sessionRef = useRef(createLatest<Session | null>(null))
  const setCurrentSession = useCallback((v: Session | null) => { sessionRef.current.set(v); setCurrentSessionState(v) }, [])
  const [tab, setTab] = useState('today')

  const booted = useRef(false)
  const applyData = useCallback((data: AppData) => {
    setSessions(data.sessions || [])
    setActivities(data.activities || [])
    setCurrentSession(data.currentSession || null)
    if (!data.settings) {
      setSettings(null)
      setBootState('needsOnboarding')
    } else {
      setLang(data.settings.language ?? detectLang())
      setSettings(data.settings)
      setBootState('ready')
      // Séance en cours retrouvée au lancement (app fermée ou tuée) : on y retourne
      if (!booted.current && data.currentSession) setTab('active')
    }
    if (data.settings) booted.current = true
  }, [])

  useEffect(() => {
    ;(async () => {
      // Démarrage immédiat sur les données de l'appareil (hors ligne, réseau lent),
      // puis fusion avec le compte quand le cloud répond.
      const local = store.loadLocal()
      if (local.settings) applyData(local)
      await store.init()
      applyData(await store.loadAll())
    })()
    // Firebase n'a pas pu démarrer hors ligne : on réessaie au retour du réseau
    const onOnline = async () => {
      if (store.isFirebase()) return
      await store.init()
      if (store.isFirebase()) applyData(await store.loadAll())
    }
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [applyData])

  const reloadFromAccount = useCallback(async () => {
    applyData(await store.loadAll())
  }, [applyData])

  const signOut = useCallback(async () => {
    const res = await store.signOutAndClear()
    if (res === 'ok') {
      setTab('today')
      applyData(await store.loadAll())
    }
    return res
  }, [applyData])

  useEffect(() => {
    const snd = resolveSound(settings?.sound)
    configureSound({ enabled: snd.enabled })
  }, [settings?.sound])

  const completeOnboarding = useCallback(async (newSettings: Settings) => {
    if (newSettings.language) setLang(newSettings.language)
    await store.saveSettings(newSettings)
    setSettings(newSettings)
    setBootState('ready')
  }, [])

  const updateSettings = useCallback(async (patch: Partial<Settings>) => {
    const next = settingsRef.current.update(prev => ({ ...prev!, ...patch }))!
    if (patch.language) setLang(patch.language)
    setSettings(next)
    await store.saveSettings(next)
  }, [])

  const startSession = useCallback(async (session: Session) => {
    setCurrentSession(session)
    await store.saveCurrentSession(session)
    setTab('active')
  }, [])

  const updateCurrentSession = useCallback(async (updater: Session | ((cs: Session) => Session)) => {
    const next = sessionRef.current.update(prev => (typeof updater === 'function' ? updater(prev!) : updater))!
    setCurrentSession(next)
    await store.saveCurrentSession(next)
  }, [])

  const finishSession = useCallback(async (finalSession: Session) => {
    const completed = { ...finalSession, completed: true, completedAt: new Date().toISOString() }
    await store.saveSession(completed)
    await store.saveCurrentSession(null)
    setSessions(prev => {
      const idx = prev.findIndex(s => s.id === completed.id)
      if (idx >= 0) {
        const copy = [...prev]
        copy[idx] = completed
        return copy
      }
      return [completed, ...prev]
    })
    setCurrentSession(null)
    setTab('today')
  }, [])

  const discardCurrentSession = useCallback(async () => {
    await store.saveCurrentSession(null)
    setCurrentSession(null)
    setTab('today')
  }, [])

  const deleteSession = useCallback(async (id: string) => {
    await store.deleteSession(id)
    setSessions(prev => prev.filter(s => s.id !== id))
  }, [])

  const updateSession = useCallback(async (session: Session) => {
    await store.saveSession(session)
    setSessions(prev => [session, ...prev.filter(s => s.id !== session.id)].sort(byDateDesc))
  }, [])

  const addActivity = useCallback(async (activity: Activity) => {
    await store.saveActivity(activity)
    setActivities(prev => [activity, ...prev.filter(a => a.id !== activity.id)])
  }, [])

  const deleteActivity = useCallback(async (id: string) => {
    await store.deleteActivity(id)
    setActivities(prev => prev.filter(a => a.id !== id))
  }, [])

  const value = useMemo<AppContextValue>(() => ({
    bootState, sessions, activities, settings, currentSession, tab, setTab,
    completeOnboarding, updateSettings,
    startSession, updateCurrentSession, finishSession, discardCurrentSession,
    deleteSession, updateSession, addActivity, deleteActivity,
    isFirebase: store.isFirebase(),
    reloadFromAccount, signOut,
  }), [reloadFromAccount, signOut, bootState, sessions, activities, settings, currentSession, tab,
      completeOnboarding, updateSettings, startSession, updateCurrentSession,
      finishSession, discardCurrentSession, deleteSession, updateSession, addActivity, deleteActivity])

  return value
}
