import { Logo } from './Logo'
import { useT } from '../i18n'

export function LoadingScreen() {
  const t = useT()
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-grid">
      <div className="anim-fade-up flex flex-col items-center text-center">
        <div className="anim-fill"><Logo /></div>
        <div className="loader-track mt-5"></div>
        <div className="mt-3 font-mono text-xs text-[var(--ink-dim)] tracking-widest">
          {t('common.loading')}<span className="anim-blink">_</span>
        </div>
      </div>
    </div>
  )
}
