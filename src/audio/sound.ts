// Bips synthétisés via Web Audio API (aucun fichier, aucune dépendance).
// iOS : l'AudioContext ne démarre qu'après un geste utilisateur, et il est
// suspendu quand l'app passe en arrière-plan. On le (re)déverrouille au
// premier toucher puis à chaque retour au premier plan.
import { tempoPattern } from './cues'
import type { Cue } from './cues'

type Tone = { freq: number; dur: number; type: OscillatorType; gain: number; freq2?: number }

// Sons courts et secs, dans l'esprit industriel de l'app.
const TONES: Record<Cue, Tone[]> = {
  tick:    [{ freq: 1000, dur: 0.07, type: 'square',   gain: 0.18 }],
  restEnd: [{ freq: 880,  dur: 0.12, type: 'square',   gain: 0.22 },
            { freq: 1320, dur: 0.28, type: 'square',   gain: 0.22 }],
  down:    [{ freq: 440,  dur: 0.09, type: 'triangle', gain: 0.5 }],
  beat:    [{ freq: 660,  dur: 0.04, type: 'triangle', gain: 0.25 }],
  up:      [{ freq: 1100, dur: 0.09, type: 'triangle', gain: 0.5 }],
}

let ctx: AudioContext | null = null
let master: GainNode | null = null
let volume = 0.7
let enabled = true

function getCtx(): AudioContext | null {
  if (ctx) return ctx
  const AC: typeof AudioContext | undefined =
    typeof window !== 'undefined' ? (window.AudioContext || (window as any).webkitAudioContext) : undefined
  if (!AC) return null
  try {
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = volume
    master.connect(ctx.destination)
  } catch {
    ctx = null
  }
  return ctx
}

export function configureSound(opts: { enabled: boolean; volume: number }) {
  enabled = opts.enabled
  volume = opts.volume
  if (master && ctx) master.gain.setValueAtTime(volume, ctx.currentTime)
  if (!enabled) stopMetronome()
}

function unlock() {
  const c = getCtx()
  if (!c) return
  if (c.state !== 'running') c.resume().catch(() => {})
  // Buffer silencieux : nécessaire sur les anciens iOS pour "réveiller" la sortie.
  try {
    const src = c.createBufferSource()
    src.buffer = c.createBuffer(1, 1, 22050)
    src.connect(c.destination)
    src.start(0)
  } catch {}
}

let installed = false
export function installAudioUnlock() {
  if (installed || typeof window === 'undefined') return
  installed = true
  const onGesture = () => unlock()
  window.addEventListener('pointerdown', onGesture, { passive: true })
  window.addEventListener('touchend', onGesture, { passive: true })
  window.addEventListener('keydown', onGesture)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && ctx && ctx.state !== 'running') {
      ctx.resume().catch(() => {})
    }
  })
}

function scheduleCue(cue: Cue, at: number) {
  if (!ctx || !master) return
  let t = at
  for (const tone of TONES[cue]) {
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = tone.type
    osc.frequency.setValueAtTime(tone.freq, t)
    // Enveloppe courte pour éviter les clics.
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(tone.gain, t + 0.005)
    g.gain.exponentialRampToValueAtTime(0.0001, t + tone.dur)
    osc.connect(g)
    g.connect(master)
    osc.start(t)
    osc.stop(t + tone.dur + 0.02)
    t += tone.dur + 0.03
  }
}

export function playCue(cue: Cue) {
  if (!enabled) return
  const c = getCtx()
  if (!c) return
  if (c.state !== 'running') c.resume().catch(() => {})
  scheduleCue(cue, c.currentTime + 0.01)
}

// --- Métronome de tempo (planification anticipée, précise malgré setInterval) ---
let metroTimer: ReturnType<typeof setInterval> | null = null
const metroListeners = new Set<() => void>()
let metroKey: string | null = null

export function metronomeKey() { return metroKey }

export function subscribeMetronome(fn: () => void) {
  metroListeners.add(fn)
  return () => { metroListeners.delete(fn) }
}

function notify() { metroListeners.forEach(fn => fn()) }

export function startMetronome(key: string, down: number, up: number) {
  stopMetronome()
  if (!enabled) return
  const c = getCtx()
  if (!c) return
  if (c.state !== 'running') c.resume().catch(() => {})
  const beats = tempoPattern(down, up)
  const cycle = down + up
  const LOOKAHEAD = 0.25
  let cycleStart = c.currentTime + 0.1
  let idx = 0
  const tick = () => {
    if (!ctx) return
    while (cycleStart + beats[idx].offset < ctx.currentTime + LOOKAHEAD) {
      const at = cycleStart + beats[idx].offset
      if (at >= ctx.currentTime - 0.05) scheduleCue(beats[idx].cue, at)
      idx++
      if (idx >= beats.length) { idx = 0; cycleStart += cycle }
    }
  }
  tick()
  metroTimer = setInterval(tick, 50)
  metroKey = key
  notify()
}

export function stopMetronome() {
  if (metroTimer) clearInterval(metroTimer)
  metroTimer = null
  if (metroKey !== null) { metroKey = null; notify() }
}
