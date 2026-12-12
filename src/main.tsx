import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/global.css'
import App from './App'
import { setLang, detectLang } from './i18n'
import { installAudioUnlock } from './audio/sound'

// Langue du navigateur jusqu'au chargement des réglages (qui peuvent la fixer)
setLang(detectLang())
installAudioUnlock()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Hors ligne : service worker (build uniquement) + stockage protégé de l'éviction
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(e => console.warn('SW registration failed:', e))
  })
}
navigator.storage?.persist?.().catch(() => {})
