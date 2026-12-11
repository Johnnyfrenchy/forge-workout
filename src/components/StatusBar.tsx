import { useApp } from '../hooks/useApp'
import { computeFrequency } from '../algo/frequency'
import { useT } from '../i18n'

export function StatusBar() {
  const { sessions, isFirebase } = useApp()
  const t = useT()
  const freq = computeFrequency(sessions, 14)
  return (
    <div className="font-mono text-[10px] text-[var(--ink-dim)] flex items-center gap-3 flex-wrap">
      <span className="flex items-center gap-1">
        <span className={`w-1.5 h-1.5 ${isFirebase ? 'bg-[var(--accent)]' : 'bg-[var(--warn)]'}`}></span>
        {t(isFirebase ? 'status.sync' : 'status.local')}
      </span>
      <span>{t('status.freq', { freq: freq.toFixed(1) })}</span>
      <span>{t('status.sessions', { n: sessions.filter(s => s.completed).length })}</span>
    </div>
  )
}
