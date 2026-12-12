// Générateur pseudo-aléatoire reproductible (mulberry32), sans dépendance.

export interface Rng {
  seed: number
  /** [0, 1[ */
  next(): number
  int(min: number, max: number): number
  float(min: number, max: number): number
  bool(p?: number): boolean
  pick<T>(arr: readonly T[]): T
  subset<T>(arr: readonly T[], p?: number): T[]
  shuffle<T>(arr: readonly T[]): T[]
}

export function makeRng(seed: number): Rng {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const rng: Rng = {
    seed,
    next,
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    float: (min, max) => min + next() * (max - min),
    bool: (p = 0.5) => next() < p,
    pick: arr => arr[Math.floor(next() * arr.length)],
    subset: (arr, p = 0.5) => arr.filter(() => next() < p),
    shuffle: arr => {
      const out = [...arr]
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1))
        ;[out[i], out[j]] = [out[j], out[i]]
      }
      return out
    },
  }
  return rng
}

/** Graine de base : CHAOS_SEED (reproduire un échec) sinon fixe. Nb de runs : CHAOS_RUNS. */
export function chaosConfig(defaultRuns: number): { base: number; runs: number } {
  const env = typeof process !== 'undefined' ? process.env : {}
  const base = env.CHAOS_SEED ? Number(env.CHAOS_SEED) : 20261212
  const runs = env.CHAOS_SEED && !env.CHAOS_RUNS ? 1 : Number(env.CHAOS_RUNS ?? defaultRuns)
  return { base, runs }
}
