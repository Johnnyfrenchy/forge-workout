import { Fragment, useState, useSyncExternalStore } from 'react'
import { useApp } from '../hooks/useApp'
import { Logo } from '../components/Logo'
import type { Settings } from '../data/constants'
import type { Gear, Location } from '../data/gear'
import { GearPicker } from '../components/GearPicker'
import { LanguageToggle } from '../components/LanguageToggle'
import { AccountPanel } from '../components/AccountPanel'
import { FIREBASE_ENABLED } from '../storage/firebase'
import { store } from '../storage/store'
import { useT, useLang, setLang } from '../i18n'

export function Onboarding() {
  const { completeOnboarding } = useApp()
  const t = useT()
  const lang = useLang()
  const [step, setStep] = useState(0)
  const sync = useSyncExternalStore(store.subscribe, store.getSnapshot)
  const signedIn = !!sync.account && !sync.account.anonymous
  const [data, setData] = useState<{
    weeklyTarget: number
    adaptiveDeload: boolean
    strictRest: boolean
    location: Location
    homeGear: Gear[]
    homeMaxDumbbellKg?: number
  }>({ weeklyTarget: 4, adaptiveDeload: true, strictRest: true, location: 'gym', homeGear: [] })

  const finish = () => completeOnboarding({
    ...data,
    language: lang,
    createdAt: new Date().toISOString(),
  } as Settings)

  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col">
      <div className="flex-1 flex flex-col justify-center px-6 py-8 max-w-md mx-auto w-full">
        <div className="anim-fade-up">
          <Logo />
          <div className="mt-1 font-mono text-[10px] text-[var(--ink-dim)] tracking-widest">{t('onb.subtitle')}</div>
        </div>

        <div className="mt-10 anim-fade-up">
          {step === 0 && (
            <>
              <div className="font-mono text-[10px] text-[var(--accent)] tracking-widest mb-3">{t('onb.step', { n: 1 })}</div>
              <h1 className="font-display text-4xl leading-tight">{lines(t('onb.s0.title'))}</h1>
              <p className="mt-6 text-[var(--ink-dim)] text-sm leading-relaxed">
                {t('onb.s0.body1')}<br/>
                {t('onb.s0.body2')}
              </p>
              <div className="mt-8">
                <LanguageToggle value={lang} onChange={setLang} />
              </div>
              {FIREBASE_ENABLED ? (
                <>
                  <div className="card p-4 mt-4"><AccountPanel /></div>
                  {signedIn ? (
                    <button onClick={() => setStep(1)} className="btn btn-primary w-full mt-4">{t('onb.s0.start')}</button>
                  ) : (
                    <button
                      onClick={() => setStep(1)}
                      className="w-full mt-4 py-2 font-mono text-[10px] tracking-widest text-[var(--ink-dim)] underline"
                    >
                      {t('onb.skipAccount')}
                    </button>
                  )}
                </>
              ) : (
                <div className="mt-4">
                  <button onClick={() => setStep(1)} className="btn btn-primary w-full">{t('onb.s0.start')}</button>
                </div>
              )}
            </>
          )}

          {step === 1 && (
            <>
              <div className="font-mono text-[10px] text-[var(--accent)] tracking-widest mb-3">{t('onb.step', { n: 2 })}</div>
              <h1 className="font-display text-3xl leading-tight">{lines(t('onb.s1.title'))}</h1>
              <p className="mt-3 text-[var(--ink-dim)] text-sm">{t('onb.s1.body')}</p>
              <div className="mt-6 grid grid-cols-2 gap-3">
                {[2, 3, 4, 5].map(n => (
                  <button
                    key={n}
                    onClick={() => setData(d => ({ ...d, weeklyTarget: n }))}
                    className={`p-5 border ${data.weeklyTarget === n ? 'border-[var(--accent)] bg-[var(--bg-2)]' : 'border-[var(--line)] bg-[var(--bg-2)]'}`}
                  >
                    <div className="font-display text-3xl">{n}</div>
                    <div className="font-mono text-[10px] text-[var(--ink-dim)] mt-1 tracking-widest">
                      {n === 2 ? 'FULL BODY' : n === 5 ? 'PPL' : 'UPPER/LOWER'}
                    </div>
                  </button>
                ))}
              </div>
              <div className="mt-8 flex gap-2">
                <button onClick={() => setStep(0)} className="btn btn-ghost flex-1">{t('common.back')}</button>
                <button onClick={() => setStep(2)} className="btn btn-primary flex-1">{t('common.next')}</button>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="font-mono text-[10px] text-[var(--accent)] tracking-widest mb-3">{t('onb.step', { n: 3 })}</div>
              <h1 className="font-display text-3xl leading-tight">{lines(t('onb.s2.title'))}</h1>
              <p className="mt-3 text-[var(--ink-dim)] text-sm">{t('onb.s2.body')}</p>
              <div className="mt-6 grid grid-cols-2 gap-2">
                {([['gym', t('common.gym')], ['home', t('common.home')]] as const).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setData(d => ({ ...d, location: key }))}
                    className={`p-3 border font-mono text-[11px] tracking-widest ${data.location === key ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--bg-2)]' : 'border-[var(--line)] text-[var(--ink-dim)] bg-[var(--bg-2)]'}`}
                  >
                    {data.location === key ? '■ ' : '□ '}{label}
                  </button>
                ))}
              </div>
              <div className="font-mono text-[10px] text-[var(--ink-dim)] tracking-widest mt-2 mb-4">{t('onb.s2.location')}</div>
              <GearPicker
                gear={data.homeGear}
                maxDumbbellKg={data.homeMaxDumbbellKg}
                onChange={patch => setData(d => ({ ...d, ...patch }))}
              />
              <div className="mt-8 flex gap-2">
                <button onClick={() => setStep(1)} className="btn btn-ghost flex-1">{t('common.back')}</button>
                <button onClick={() => setStep(3)} className="btn btn-primary flex-1">{t('common.next')}</button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="font-mono text-[10px] text-[var(--accent)] tracking-widest mb-3">{t('onb.step', { n: 4 })}</div>
              <h1 className="font-display text-3xl leading-tight">{lines(t('onb.s3.title'))}</h1>
              <div className="mt-6 space-y-3">
                <label className="flex items-start gap-3 p-4 card cursor-pointer">
                  <input
                    type="checkbox"
                    checked={data.adaptiveDeload}
                    onChange={e => setData(d => ({ ...d, adaptiveDeload: e.target.checked }))}
                    className="mt-1 accent-[var(--accent)] w-4 h-4"
                  />
                  <div className="flex-1">
                    <div className="font-display">{t('cfg.deload')}</div>
                    <div className="font-mono text-[11px] text-[var(--ink-dim)] mt-1">
                      {t('onb.s3.deloadBody')}
                    </div>
                  </div>
                </label>
                <label className="flex items-start gap-3 p-4 card cursor-pointer">
                  <input
                    type="checkbox"
                    checked={data.strictRest}
                    onChange={e => setData(d => ({ ...d, strictRest: e.target.checked }))}
                    className="mt-1 accent-[var(--accent)] w-4 h-4"
                  />
                  <div className="flex-1">
                    <div className="font-display">{t('cfg.strictRest')}</div>
                    <div className="font-mono text-[11px] text-[var(--ink-dim)] mt-1">
                      {t('onb.s3.restBody')}
                    </div>
                  </div>
                </label>
              </div>
              <div className="mt-8 flex gap-2">
                <button onClick={() => setStep(2)} className="btn btn-ghost flex-1">{t('common.back')}</button>
                <button onClick={finish} className="btn btn-primary flex-1">{t('onb.finish')}</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

/** Titre multi-ligne : "\n" du dictionnaire → <br/> */
function lines(text: string) {
  return text.split('\n').map((line, i) => (
    <Fragment key={i}>{i > 0 && <br/>}{line}</Fragment>
  ))
}
