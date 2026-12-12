import { useState } from 'react'
import { useApp } from '../hooks/useApp'
import { store } from '../storage/store'
import { GearPicker } from '../components/GearPicker'
import { LocationToggle } from '../components/LocationToggle'
import { LanguageToggle } from '../components/LanguageToggle'
import { AccountPanel } from '../components/AccountPanel'
import { useT, useLang } from '../i18n'
import { resolveSound, tempoLabel } from '../audio/cues'
import type { SoundSettings } from '../audio/cues'
import { playCue } from '../audio/sound'

export function SettingsScreen() {
  const { settings, updateSettings, sessions, activities, isFirebase } = useApp()
  const t = useT()
  const lang = useLang()
  const [showDebug, setShowDebug] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)

  const resetApp = () => {
    store.clearLocal()
    window.location.reload()
  }

  if (!settings) return null

  const snd = resolveSound(settings.sound)
  const setSound = (patch: Partial<SoundSettings>) => updateSettings({ sound: { ...snd, ...patch } })
  const testSound = () => {
    playCue('tick')
    setTimeout(() => playCue('restEnd'), 400)
  }

  const exportData = () => {
    const data = { settings, sessions, activities, exportedAt: new Date().toISOString() }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `forge_export_${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="p-4 max-w-screen-md mx-auto pb-safe">
      <div className="font-mono text-[10px] text-[var(--ink-dim)] tracking-widest mb-4">{t('cfg.header')}</div>

      <div className="card p-4 mb-4">
        <div className="font-display text-sm mb-2">{t('acc.title')}</div>
        <AccountPanel />
      </div>

      <div className="card p-4 mb-4">
        <div className="font-display text-sm mb-1">{t('lang.title')}</div>
        <div className="font-mono text-[10px] text-[var(--ink-dim)] mb-3">{t('lang.hint')}</div>
        <LanguageToggle value={lang} onChange={l => updateSettings({ language: l })} />
      </div>

      <div className="card p-4 mb-4">
        <div className="font-display text-sm mb-3">{t('cfg.weekly')}</div>
        <div className="grid grid-cols-4 gap-2">
          {[2, 3, 4, 5].map(n => (
            <button
              key={n}
              onClick={() => updateSettings({ weeklyTarget: n })}
              className={`p-3 border ${settings.weeklyTarget === n ? 'border-[var(--accent)] bg-[var(--bg-3)]' : 'border-[var(--line)]'}`}
            >
              <div className="font-display text-xl">{n}</div>
              <div className="font-mono text-[9px] text-[var(--ink-dim)] mt-1">{t('cfg.perWeek')}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="card p-4 mb-4">
        <div className="font-display text-sm mb-3">{t('cfg.rules')}</div>
        <label className="flex items-center justify-between py-3 border-b border-[var(--line)]">
          <div className="flex-1 pr-4">
            <div className="text-sm">{t('cfg.deload')}</div>
            <div className="font-mono text-[10px] text-[var(--ink-dim)] mt-0.5">{t('cfg.deloadHint')}</div>
          </div>
          <input
            type="checkbox"
            checked={settings.adaptiveDeload}
            onChange={e => updateSettings({ adaptiveDeload: e.target.checked })}
            className="accent-[var(--accent)] w-5 h-5"
          />
        </label>
        <label className="flex items-center justify-between py-3 border-b border-[var(--line)]">
          <div className="flex-1 pr-4">
            <div className="text-sm">{t('cfg.strictRest')}</div>
            <div className="font-mono text-[10px] text-[var(--ink-dim)] mt-0.5">{t('cfg.strictRestHint')}</div>
          </div>
          <input
            type="checkbox"
            checked={settings.strictRest}
            onChange={e => updateSettings({ strictRest: e.target.checked })}
            className="accent-[var(--accent)] w-5 h-5"
          />
        </label>
        <label className="flex items-center justify-between py-3">
          <div className="flex-1 pr-4">
            <div className="text-sm">{t('cfg.machineOnly')}</div>
            <div className="font-mono text-[10px] text-[var(--ink-dim)] mt-0.5">{t('cfg.machineOnlyHint')}</div>
          </div>
          <input
            type="checkbox"
            checked={settings.machineOnly ?? false}
            onChange={e => updateSettings({ machineOnly: e.target.checked })}
            className="accent-[var(--accent)] w-5 h-5"
          />
        </label>
      </div>

      <div className="card p-4 mb-4">
        <div className="font-display text-sm mb-1">{t('snd.title')}</div>
        <div className="font-mono text-[10px] text-[var(--ink-dim)] mb-2">{t('snd.iosHint')}</div>
        <label className="flex items-center justify-between py-3 border-b border-[var(--line)]">
          <div className="flex-1 pr-4">
            <div className="text-sm">{t('snd.restBeeps')}</div>
            <div className="font-mono text-[10px] text-[var(--ink-dim)] mt-0.5">{t('snd.restBeepsHint')}</div>
          </div>
          <input
            type="checkbox"
            checked={snd.enabled}
            onChange={e => setSound({ enabled: e.target.checked })}
            className="accent-[var(--accent)] w-5 h-5"
          />
        </label>
        <div className={`py-3 border-b border-[var(--line)] ${snd.enabled ? '' : 'opacity-40 pointer-events-none'}`}>
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm">{t('snd.volume')}</div>
            <div className="font-mono text-[10px] text-[var(--ink-dim)]">{Math.round(snd.volume * 100)}%</div>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="range" min="0.1" max="1" step="0.1"
              value={snd.volume}
              onChange={e => setSound({ volume: parseFloat(e.target.value) })}
              className="flex-1 accent-[var(--accent)]"
            />
            <button onClick={testSound} className="btn btn-ghost text-[10px] px-3 py-1">{t('snd.test')}</button>
          </div>
        </div>
        <label className={`flex items-center justify-between py-3 ${snd.enabled ? '' : 'opacity-40 pointer-events-none'}`}>
          <div className="flex-1 pr-4">
            <div className="text-sm">{t('snd.metronome')}</div>
            <div className="font-mono text-[10px] text-[var(--ink-dim)] mt-0.5">{t('snd.metronomeHint')}</div>
          </div>
          <input
            type="checkbox"
            checked={snd.tempoEnabled}
            onChange={e => setSound({ tempoEnabled: e.target.checked })}
            className="accent-[var(--accent)] w-5 h-5"
          />
        </label>
        {snd.enabled && snd.tempoEnabled && (
          <div className="grid grid-cols-4 gap-2 mt-1">
            {([[2, 1], [3, 1], [4, 1], [3, 2]] as const).map(([down, up]) => {
              const active = snd.tempoDown === down && snd.tempoUp === up
              return (
                <button
                  key={`${down}-${up}`}
                  onClick={() => setSound({ tempoDown: down, tempoUp: up })}
                  className={`p-2 border ${active ? 'border-[var(--accent)] bg-[var(--bg-3)]' : 'border-[var(--line)]'}`}
                >
                  <div className="font-display text-sm">{tempoLabel(down, up)}</div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      <div className="card p-4 mb-4">
        <div className="font-display text-sm mb-1">{t('cfg.location')}</div>
        <div className="font-mono text-[10px] text-[var(--ink-dim)] mb-3">{t('cfg.locationHint')}</div>
        <LocationToggle />
        <div className="font-mono text-[10px] text-[var(--ink-dim)] tracking-widest mt-4 mb-2">{t('cfg.homeGear')}</div>
        <GearPicker
          gear={settings.homeGear || []}
          maxDumbbellKg={settings.homeMaxDumbbellKg}
          onChange={patch => updateSettings(patch)}
        />
      </div>

      <div className="card p-4 mb-4">
        <div className="font-display text-sm mb-1">{t('cfg.excluded')}</div>
        <div className="font-mono text-[10px] text-[var(--ink-dim)] mb-3">{t('cfg.excludedHint')}</div>
        <div className="grid grid-cols-2 gap-1.5">
          {['Chest','Back','Shoulders','Triceps','Biceps','Quads','Hamstrings','Glutes','Calves'].map(g => {
            const excluded = (settings.excludedGroups || []).includes(g)
            return (
              <button
                key={g}
                onClick={() => {
                  const current = settings.excludedGroups || []
                  updateSettings({ excludedGroups: excluded ? current.filter(x => x !== g) : [...current, g] })
                }}
                className={`p-2 border text-left font-mono text-[10px] transition-colors ${excluded ? 'border-[var(--danger)] text-[var(--danger)]' : 'border-[var(--line)] text-[var(--ink-dim)]'}`}
              >
                {excluded ? '✕ ' : '+ '}{g.toUpperCase()}
              </button>
            )
          })}
        </div>
      </div>

      <div className="card p-4 mb-4">
        <div className="font-display text-sm mb-3">{t('cfg.data')}</div>
        <div className="font-mono text-[10px] text-[var(--ink-dim)] tracking-widest mb-3">
          <div>{t('cfg.storage', { firebase: isFirebase })}</div>
          <div className="mt-0.5">{t('cfg.sessions', { n: sessions.filter(s => s.completed).length })}</div>
        </div>
        <button onClick={exportData} className="btn btn-ghost w-full mb-2 text-xs">{t('cfg.export')}</button>
        <button onClick={() => setShowDebug(!showDebug)} className="btn btn-ghost w-full mb-2 text-xs">
          {t('cfg.debug', { shown: showDebug })}
        </button>
        {!confirmReset ? (
          <button
            onClick={() => setConfirmReset(true)}
            className="btn btn-ghost w-full text-xs text-[var(--danger)] border-[var(--danger)]"
          >
            {t('cfg.reset')}
          </button>
        ) : (
          <div className="border border-[var(--danger)] p-3 rounded">
            <div className="font-mono text-[10px] text-[var(--danger)] mb-2 text-center">
              {t('cfg.resetConfirm')}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmReset(false)}
                className="btn btn-ghost flex-1 text-xs"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={resetApp}
                className="flex-1 p-2 border border-[var(--danger)] bg-[var(--danger)] text-black font-mono text-xs font-bold"
              >
                {t('common.confirm')}
              </button>
            </div>
          </div>
        )}
      </div>

      {showDebug && (
        <div className="card p-3 mb-4 font-mono text-[10px] overflow-auto">
          <pre className="whitespace-pre-wrap break-all">{JSON.stringify({ settings, sessions: sessions.slice(0, 3) }, null, 2)}</pre>
        </div>
      )}

      <div className="text-center font-mono text-[10px] text-[var(--ink-low)] tracking-widest mt-8">
        {t('cfg.footer')}
      </div>
    </div>
  )
}
