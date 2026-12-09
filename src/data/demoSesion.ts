// Modo demo: recuerda en qué parte va la persona (fuera, en los primeros pasos o dentro de la app).
import { BRAND } from '../brand/brand'

export type DemoSesion = 'fuera' | 'pasos' | 'dentro'
const KEY = BRAND.storageKey + '-sesion'

export function demoSesion(): DemoSesion {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'pasos' || v === 'dentro' ? v : 'fuera'
  } catch { return 'dentro' } // sin almacenamiento: directo a la demo
}

export function setDemoSesion(v: DemoSesion) {
  try { localStorage.setItem(KEY, v) } catch { /* sin almacenamiento */ }
}
