import { useState, useSyncExternalStore } from 'react'
import { store } from '../storage/store'
import { useApp } from '../hooks/useApp'
import { useT, type MessageKey } from '../i18n'
import { ConfirmModal } from './ConfirmModal'

type Mode = 'signUp' | 'signIn'

const ERRORS: Record<string, MessageKey> = {
  'auth/invalid-email': 'acc.err.email',
  'auth/missing-email': 'acc.err.email',
  'auth/weak-password': 'acc.err.weak',
  'auth/missing-password': 'acc.err.weak',
  'auth/email-already-in-use': 'acc.err.exists',
  'auth/credential-already-in-use': 'acc.err.exists',
  'auth/invalid-credential': 'acc.err.wrong',
  'auth/invalid-login-credentials': 'acc.err.wrong',
  'auth/wrong-password': 'acc.err.wrong',
  'auth/user-not-found': 'acc.err.wrong',
  'auth/network-request-failed': 'acc.err.network',
  'auth/popup-closed-by-user': 'acc.err.popup',
  'auth/cancelled-popup-request': 'acc.err.popup',
  'auth/popup-blocked': 'acc.err.popup',
  'auth/account-exists-with-different-credential': 'acc.err.otherMethod',
  'auth/operation-not-allowed': 'acc.err.disabled',
  'auth/admin-restricted-operation': 'acc.err.disabled',
  'auth/unauthorized-domain': 'acc.err.domain',
  'auth/too-many-requests': 'acc.err.tooMany',
}

function codeOf(e: unknown): string {
  return typeof e === 'object' && e && 'code' in e ? String((e as { code: unknown }).code) : 'unknown'
}

/** Carte compte : création / connexion (email ou Google), état de synchro, déconnexion. */
export function AccountPanel({ defaultMode = 'signUp' }: { defaultMode?: Mode }) {
  const t = useT()
  const { reloadFromAccount, signOut } = useApp()
  const sync = useSyncExternalStore(store.subscribe, store.getSnapshot)
  const [mode, setMode] = useState<Mode>(defaultMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [confirmOut, setConfirmOut] = useState(false)

  if (!sync.enabled) {
    return <div className="font-mono text-[10px] text-[var(--ink-dim)]">{t('acc.unavailable')}</div>
  }

  const run = async (fn: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    setInfo(null)
    try {
      await fn()
    } catch (e) {
      const code = codeOf(e)
      const key = ERRORS[code]
      setError(key ? t(key as 'acc.err.email') : t('acc.err.generic', { code: code.replace('auth/', '') }))
    } finally {
      setBusy(false)
    }
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const mail = email.trim()
    void run(async () => {
      if (mode === 'signUp') await store.signUpEmail(mail, password)
      else await store.signInEmail(mail, password)
      setPassword('')
      await reloadFromAccount()
    })
  }

  const google = () => run(async () => {
    await store.signInGoogle()
    await reloadFromAccount()
  })

  const forgot = () => run(async () => {
    await store.resetPassword(email.trim())
    setInfo(t('acc.resetSent'))
  })

  const doSignOut = () => {
    setConfirmOut(false)
    void run(async () => {
      if (await signOut() === 'pending') setError(t('acc.signOutPending'))
    })
  }

  const acc = sync.account

  if (acc && !acc.anonymous) {
    return (
      <div>
        <div className="font-mono text-[10px] text-[var(--accent)] tracking-widest break-all">
          {t('acc.signedAs', { email: acc.email ?? (acc.provider === 'google' ? 'Google' : '—') })}
        </div>
        <div className="font-mono text-[10px] text-[var(--ink-dim)] mt-1">{t('acc.syncedHint')}</div>
        <div className={`font-mono text-[10px] tracking-widest mt-2 ${sync.pending ? 'text-[var(--warn)]' : 'text-[var(--ink-dim)]'}`}>
          {sync.pending ? t('acc.pending', { n: sync.pending }) : t('acc.synced')}
        </div>
        {error && <div className="font-mono text-[10px] text-[var(--danger)] mt-2">{error}</div>}
        <button onClick={() => setConfirmOut(true)} disabled={busy} className="btn btn-ghost w-full mt-3 text-xs">
          {t('acc.signOut')}
        </button>
        {confirmOut && (
          <ConfirmModal
            title={t('acc.signOutTitle')}
            body={t('acc.signOutBody')}
            confirmLabel={t('acc.signOut')}
            onConfirm={doSignOut}
            onCancel={() => setConfirmOut(false)}
          />
        )}
      </div>
    )
  }

  const input = 'w-full p-2 bg-[var(--bg-3)] border border-[var(--line)] text-[var(--ink)] text-base'

  return (
    <div>
      <div className="font-mono text-[10px] text-[var(--ink-dim)] mb-3">{t('acc.guestHint')}</div>
      <div className="grid grid-cols-2 gap-2 mb-3">
        {(['signUp', 'signIn'] as const).map(m => (
          <button
            key={m}
            type="button"
            onClick={() => { setMode(m); setError(null); setInfo(null) }}
            className={`p-2 border font-mono text-[10px] tracking-widest ${mode === m ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--bg-3)]' : 'border-[var(--line)] text-[var(--ink-dim)]'}`}
          >
            {t(m === 'signUp' ? 'acc.modeSignUp' : 'acc.modeSignIn')}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="space-y-2">
        <input
          type="email" inputMode="email" autoComplete="email" required
          placeholder={t('acc.email')} aria-label={t('acc.email')}
          value={email} onChange={e => setEmail(e.target.value)}
          className={input}
        />
        <input
          type="password" required minLength={6}
          autoComplete={mode === 'signUp' ? 'new-password' : 'current-password'}
          placeholder={t('acc.password')} aria-label={t('acc.password')}
          value={password} onChange={e => setPassword(e.target.value)}
          className={input}
        />
        <button type="submit" disabled={busy} className="btn btn-primary w-full text-xs">
          {t(mode === 'signUp' ? 'acc.submitSignUp' : 'acc.submitSignIn')}
        </button>
      </form>
      {mode === 'signIn' && (
        <button type="button" onClick={forgot} disabled={busy} className="font-mono text-[10px] text-[var(--ink-dim)] underline mt-2">
          {t('acc.forgot')}
        </button>
      )}
      {error && <div className="font-mono text-[10px] text-[var(--danger)] mt-2">{error}</div>}
      {info && <div className="font-mono text-[10px] text-[var(--accent)] mt-2">{info}</div>}
      <div className="font-mono text-[10px] text-[var(--ink-low)] text-center tracking-widest my-3">{t('acc.or')}</div>
      <button type="button" onClick={google} disabled={busy} className="btn btn-ghost w-full text-xs">
        {t('acc.google')}
      </button>
    </div>
  )
}
