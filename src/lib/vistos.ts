// Notificaciones leídas: se recuerda la última vez que se abrió la campanita (en este navegador).
import { BRAND } from '../brand/brand'
import type { Notice } from './types'

const KEY = BRAND.storageKey + '-vistos'
export function ultimaVista(): string {
  try { return localStorage.getItem(KEY) ?? '' } catch { return '' }
}
export function marcarVistas() {
  try { localStorage.setItem(KEY, new Date().toISOString()) } catch { /* sin almacenamiento */ }
}
export const sinLeer = (ns: Notice[]) => { const v = ultimaVista(); return ns.filter((n) => n.at > v).length }
