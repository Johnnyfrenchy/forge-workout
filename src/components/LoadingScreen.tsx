import { Logo } from './Logo'

export function LoadingScreen() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-grid">
      <div className="anim-fade-up flex flex-col items-center text-center">
        <div className="anim-fill"><Logo /></div>
        <div className="loader-track mt-5"></div>
        <div className="mt-3 font-mono text-xs text-[var(--ink-dim)] tracking-widest">
          LOADING PROTOCOL<span className="anim-blink">_</span>
        </div>
      </div>
    </div>
  )
}
