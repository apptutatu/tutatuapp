import type { Aviso, AutoMessages, DB } from './types'
import { yearStats } from './engine'

/**
 * Costo aproximado de WhatsApp (lo cobra Meta directo a la tarjeta del tatuador, no TUTATU).
 * Valores en pesos chilenos, aproximados (dólar a $950). La notificación de la tarjeta (Wallet) es gratis.
 * Desde el 1/10/2026 Meta cobra cada mensaje de plantilla, también dentro de la ventana de 24 h.
 */
export const WA_UTIL = 22 // cuidados, recordatorio de cita
export const WA_PROMO = 97 // "¿se viene el próximo?", cupo libre, descuentos

/** Meta suele contar como promoción lo que invita a volver a comprar. */
/** "¿Se viene el próximo?", "toca el retoque": lo que sale una semana o más después invita a volver. */
export const esPromo = (a: Pick<Aviso, 'momento' | 'unidad' | 'cantidad'>) =>
  a.momento === 'despues_tatuaje' && (a.unidad === 'meses' || (a.unidad === 'dias' && a.cantidad >= 7))
export const costoAviso = (a: Pick<Aviso, 'momento' | 'unidad' | 'cantidad'>) => (esPromo(a) ? WA_PROMO : WA_UTIL)

/** Tatuajes al mes: promedio de los meses con sesiones; si hay poca historia, 8 (el tatuador lo puede cambiar). */
export function tatuajesAlMes(db: DB) {
  const m = yearStats(db).months.filter((x) => x.sessions > 0)
  const prom = m.length ? Math.round(m.reduce((s, x) => s + x.sessions, 0) / m.length) : 0
  return prom >= 4 ? prom : 8
}

/** Estimación mensual de lo que le cobraría Meta por los avisos con WhatsApp activado. */
export function costoMensual(auto: AutoMessages, porMes: number) {
  const porCliente = auto.avisos.filter((a) => a.on && a.wa && a.texto.trim()).reduce((s, a) => s + costoAviso(a), 0)
  return { porCliente, total: porCliente * porMes }
}
