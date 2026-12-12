/**
 * Valeur "la plus récente" lue de façon synchrone : deux mises à jour
 * enchaînées avant le re-render partent toutes deux de la valeur à jour
 * (pas d'écrasement par une closure périmée).
 */
export function createLatest<T>(initial: T) {
  let value = initial
  return {
    get: () => value,
    set: (v: T) => { value = v },
    update: (updater: T | ((prev: T) => T)): T => {
      value = typeof updater === 'function' ? (updater as (p: T) => T)(value) : updater
      return value
    },
  }
}
