import { LANGS, useT } from '../i18n'
import type { Lang } from '../i18n'

/** Choix FR / EN / PT, même style que le sélecteur Salle / Maison. */
export function LanguageToggle({ value, onChange }: { value: Lang; onChange: (lang: Lang) => void }) {
  const t = useT()
  return (
    <div className="grid grid-cols-3 gap-2">
      {LANGS.map(l => (
        <button
          key={l}
          type="button"
          onClick={() => onChange(l)}
          className={`p-2 border font-mono text-[11px] tracking-widest ${value === l ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--bg-3)]' : 'border-[var(--line)] text-[var(--ink-dim)]'}`}
        >
          {value === l ? '■ ' : '□ '}{t(`lang.${l}`)}
        </button>
      ))}
    </div>
  )
}
