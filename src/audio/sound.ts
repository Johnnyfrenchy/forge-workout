// Bips synthétisés via Web Audio API (aucun fichier, aucune dépendance).
// iOS : l'AudioContext ne démarre qu'après un geste utilisateur, et il est
// suspendu quand l'app passe en arrière-plan. On le (re)déverrouille au
// premier toucher puis à chaque retour au premier plan.

type Tone = { freq: number; dur: number; type: OscillatorType; gain: number }

// Sonnerie de fin de repos : deux notes sèches, dans l'esprit industriel de l'app.
const RING: Tone[] = [
  { freq: 880,  dur: 0.12, type: 'square', gain: 0.22 },
  { freq: 1320, dur: 0.28, type: 'square', gain: 0.22 },
]

let ctx: AudioContext | null = null
let master: GainNode | null = null
const volume = 0.7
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

export function configureSound(opts: { enabled: boolean }) {
  enabled = opts.enabled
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

function scheduleRing(at: number) {
  if (!ctx || !master) return
  let t = at
  for (const tone of RING) {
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

export function playRestEnd() {
  if (!enabled) return
  const c = getCtx()
  if (!c) return
  if (c.state !== 'running') c.resume().catch(() => {})
  scheduleRing(c.currentTime + 0.01)
}
