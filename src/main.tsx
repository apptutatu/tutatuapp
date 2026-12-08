import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import '@fontsource/unbounded/600.css'
import '@fontsource/unbounded/700.css'
import '@fontsource/manrope/400.css'
import '@fontsource/manrope/600.css'
import '@fontsource/manrope/800.css'
import './styles.css'
import { BRAND } from './brand/brand'

document.documentElement.dataset.brand = BRAND.id

// GitHub Pages: una ruta profunda de MIMO llega por el 404 de TUTATU, que la guarda y nos manda acá.
try {
  const r = sessionStorage.getItem('spa-redirect')
  if (r) { sessionStorage.removeItem('spa-redirect'); if (r.startsWith(import.meta.env.BASE_URL)) history.replaceState(null, '', r) }
} catch { /* sin almacenamiento */ }

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}))
}
