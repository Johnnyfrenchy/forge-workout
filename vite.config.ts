/// <reference types="vitest" />
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  const buildId = (env.VERCEL_GIT_COMMIT_SHA || 'local').slice(0, 7)
  return {
    plugins: [react()],
    define: { __BUILD_ID__: JSON.stringify(buildId) },
    test: {
      environment: 'node',
      globals: true,
    },
  }
})
