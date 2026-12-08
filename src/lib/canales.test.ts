import { describe, it, expect } from 'vitest'
import { seed } from '../data/seed'
import * as E from './engine'
import { costoMensual, WA_PROMO, WA_UTIL } from './costos'
import { AUTO_DEFAULT } from './types'

describe('tarjeta primero, WhatsApp opcional', () => {
  it('por defecto los avisos salen solo por la tarjeta', () => {
    const db = seed()
    E.confirmSessionPaid(db, 'b3', 140000)
    const avisos = db.reminders.filter((r) => r.kind === 'aviso' && r.bookingId === 'b3')
    expect(avisos.length).toBeGreaterThan(0)
    expect(avisos.every((r) => r.channel === 'wallet')).toBe(true)
  })
  it('si el tatuador activa WhatsApp en un aviso, sale por ambos', () => {
    const db = seed()
    db.artist.auto = { ...AUTO_DEFAULT, avisos: AUTO_DEFAULT.avisos.map((a) => (a.id === 'a2' ? { ...a, wa: true } : a)) }
    E.confirmSessionPaid(db, 'b3', 140000)
    const a2 = db.reminders.find((r) => r.avisoId === 'a2' && r.bookingId === 'b3')
    const a1 = db.reminders.find((r) => r.avisoId === 'a1' && r.bookingId === 'b3')
    expect(a2?.channel).toBe('ambos')
    expect(a1?.channel).toBe('wallet')
  })
  it('campaña solo por WhatsApp si se pide', () => {
    const db = seed()
    E.scheduleCampaign(db, ['c1'], 'hola')
    E.scheduleCampaign(db, ['c2'], 'hola', undefined, true)
    expect(db.reminders.find((r) => r.clientId === 'c1' && r.kind === 'reactivacion')?.channel).toBe('wallet')
    expect(db.reminders.find((r) => r.clientId === 'c2' && r.kind === 'reactivacion')?.channel).toBe('ambos')
  })
  it('estima el costo mensual de WhatsApp', () => {
    const sin = costoMensual(AUTO_DEFAULT, 10)
    expect(sin.total).toBe(0)
    const con = costoMensual({ ...AUTO_DEFAULT, avisos: AUTO_DEFAULT.avisos.map((a) => ({ ...a, wa: true })) }, 10)
    expect(con.porCliente).toBe(WA_UTIL * 3 + WA_PROMO)
    expect(con.total).toBe((WA_UTIL * 3 + WA_PROMO) * 10)
  })
})
