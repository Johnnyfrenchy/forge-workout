import { useApp } from '../hooks/useApp'
import type { Location } from '../data/gear'
import { useT } from '../i18n'
import type { MessageKey } from '../i18n'

const OPTIONS: { key: Location; label: MessageKey }[] = [
  { key: 'gym',  label: 'common.gym' },
  { key: 'home', label: 'common.home' },
]

export function LocationToggle() {
  const { settings, updateSettings } = useApp()
  const t = useT()
  const current: Location = settings?.location ?? 'gym'
  return (
    <div className="grid grid-cols-2 gap-2">
      {OPTIONS.map(o => (
        <button
          key={o.key}
          onClick={() => updateSettings({ location: o.key })}
          className={`p-2 border font-mono text-[11px] tracking-widest ${current === o.key ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--bg-3)]' : 'border-[var(--line)] text-[var(--ink-dim)]'}`}
        >
          {current === o.key ? '■ ' : '□ '}{t(o.label)}
        </button>
      ))}
    </div>
  )
}
