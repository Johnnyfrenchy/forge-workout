import { useApp } from '../hooks/useApp'
import { useT } from '../i18n'
import type { MessageKey } from '../i18n'

const TABS: { id: string; label: MessageKey; letter: string; badge?: boolean }[] = [
  { id: 'today',    label: 'nav.today',    letter: 'T' },
  { id: 'active',   label: 'nav.live',     letter: 'L', badge: true },
  { id: 'history',  label: 'nav.history',  letter: 'H' },
  { id: 'stats',    label: 'nav.stats',    letter: 'S' },
  { id: 'settings', label: 'nav.settings', letter: 'C' },
]

export function BottomNav() {
  const { tab, setTab, currentSession } = useApp()
  const t = useT()
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 bg-[var(--bg-2)] border-t border-[var(--line-bright)]">
      <div className="max-w-screen-md mx-auto flex">
        {TABS.map(tab_ => (
          <button
            key={tab_.id}
            onClick={() => setTab(tab_.id)}
            className={`nav-tab flex-1 py-3 border-t-2 border-transparent ${tab === tab_.id ? 'tab-active' : 'text-[var(--ink-dim)]'}`}
          >
            <div className="nav-letter font-display text-sm">{tab_.letter}</div>
            <div className="font-mono text-[9px] mt-0.5 tracking-widest">{t(tab_.label)}</div>
            {tab_.badge && currentSession && (
              <span className="absolute top-1.5 right-1/3 w-1.5 h-1.5 bg-[var(--accent)] pulse-accent"></span>
            )}
          </button>
        ))}
      </div>
      <div style={{ height: 'env(safe-area-inset-bottom)' }}></div>
    </nav>
  )
}
