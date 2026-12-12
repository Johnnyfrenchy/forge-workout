/// <reference types="vitest" />
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

/** Fichiers de public/ (polices, icônes, manifest), en URL absolues */
function publicFiles(dir: string, root = dir): string[] {
  return readdirSync(dir).flatMap(name => {
    const p = join(dir, name)
    return statSync(p).isDirectory() ? publicFiles(p, root) : ['/' + relative(root, p).split(sep).join('/')]
  })
}

/**
 * Génère /sw.js depuis sw/sw.js avec la liste du build à pré-cacher.
 * Sans dépendance (pas de vite-plugin-pwa / Workbox) : ~60 lignes suffisent ici.
 */
function serviceWorker(): Plugin {
  return {
    name: 'forge-sw',
    apply: 'build',
    generateBundle(_, bundle) {
      const urls = [
        '/index.html',
        ...Object.keys(bundle).filter(f => !f.endsWith('.map')).map(f => '/' + f),
        ...publicFiles('public'),
      ].filter((u, i, a) => a.indexOf(u) === i).sort()
      const tpl = readFileSync('sw/sw.js', 'utf8')
      const version = createHash('sha256').update(tpl + urls.join('\n')).digest('hex').slice(0, 12)
      const src = tpl
        .replace('__VERSION__', version)
        .replace('__PRECACHE__', JSON.stringify(urls))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: src })
    },
  }
}

export default defineConfig({
  plugins: [react(), serviceWorker()],
  test: {
    environment: 'node',
    globals: true,
  },
})
