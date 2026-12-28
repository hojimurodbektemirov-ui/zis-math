import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'katex/dist/katex.min.css'
import '@fontsource-variable/rubik/index.css'
import '@fontsource/dela-gothic-one/latin.css'
import '@fontsource/dela-gothic-one/cyrillic.css'
import './index.css'
import './lib/snow.ts'
import App from './App.tsx'
import { applyTheme, getTheme } from './lib/theme'

applyTheme(getTheme())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Oflayn rejim va telefonga o‘rnatish (PWA) — faqat tayyor saytda
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}) })
}
