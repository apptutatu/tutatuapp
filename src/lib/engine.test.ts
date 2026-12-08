import { describe, it, expect } from 'vitest'
import { seed } from '../data/seed'
import * as E from './engine'
import { extract } from './extract'

describe('reglas de negocio', () => {
  it('un "te transferí" en el chat NO crea pagos, sólo un aviso', () => {
    const db = seed()
    const before = db.payments.length
    E.applyExtraction(db, 'c2', extract([{ from: 'client', text: 'te transferí $30.000 del abono' }]))
    expect(db.payments.length).toBe(before)
    expect(db.notices[0].title).toContain('dice que transfirió')
  })
  it('confirmar abono agenda y programa el recordatorio del día antes', () => {
    const db = seed()
    E.confirmDeposit(db, 'b1', 25000)
    expect(db.bookings.find((b) => b.id === 'b1')!.status).toBe('agendado')
    expect(db.reminders.filter((r) => r.bookingId === 'b1').length).toBe(1)
    expect(db.notices.find((n) => n.id === 'n1')!.done).toBe(true)
  })
  it('confirmar pago final suma historial, sello y seguimiento; premio al completar', () => {
    const db = seed()
    const c = db.clients.find((x) => x.id === 'c3')!
    const { reward } = E.confirmSessionPaid(db, 'b3', 140000)
    expect(c.sessions).toBe(5)
    expect(c.stamps).toBe(5)
    expect(c.totalSpent).toBe(520000 + 180000)
    expect(reward).toBe(true)
    expect(E.balanceOf(db, db.bookings.find((b) => b.id === 'b3')!).due).toBe(0)
  })
  it('sin consentimiento no se programa nada', () => {
    const db = seed()
    db.clients.find((x) => x.id === 'c1')!.consentReminders = false
    E.confirmDeposit(db, 'b1', 25000)
    expect(db.reminders.filter((r) => r.bookingId === 'b1').length).toBe(0)
  })
  it('los mensajes después del tatuaje siguen lo que eligió el tatuador', () => {
    const db = seed()
    E.confirmSessionPaid(db, 'b3', 140000)
    const kinds = db.reminders.filter((r) => r.bookingId === 'b3' && r.status === 'programado').map((r) => r.kind).sort()
    expect(kinds).toEqual(['cuidados', 'reactivacion', 'sello'])
    const db2 = seed()
    db2.artist.auto = { ...db2.artist.auto, cuidados: { ...db2.artist.auto.cuidados, on: false }, proximo: { ...db2.artist.auto.proximo, dias: 45 } }
    E.confirmSessionPaid(db2, 'b3', 140000)
    const rs = db2.reminders.filter((r) => r.bookingId === 'b3' && r.status === 'programado')
    expect(rs.some((r) => r.kind === 'cuidados')).toBe(false)
    const prox = rs.find((r) => r.kind === 'reactivacion')!
    const diff = (new Date(prox.sendAt).getTime() - new Date(db2.bookings.find((b) => b.id === 'b3')!.date!).getTime()) / 864e5
    expect(diff).toBe(45)
  })
  it('al cancelar una cita futura avisa el cupo solo a quienes aceptaron avisos', () => {
    const db = seed()
    const n = E.cancelBooking(db, 'b1', 0)
    const cupos = db.reminders.filter((r) => r.kind === 'cupo')
    expect(n).toBe(cupos.length)
    expect(cupos.every((r) => db.clients.find((c) => c.id === r.clientId)!.consentPromos)).toBe(true)
    expect(cupos.some((r) => r.clientId === 'c1')).toBe(false) // no a quien canceló
  })
  it('cancelar con devolución descuenta y apaga recordatorios', () => {
    const db = seed()
    E.cancelBooking(db, 'b3', 40000)
    expect(db.payments.filter((p) => p.bookingId === 'b3').reduce((s, p) => s + p.amount, 0)).toBe(0)
  })
  it('campañas respetan permisos y frecuencia', () => {
    const db = seed()
    const first = E.campaignEligible(db, 'todos').map((c) => c.id)
    expect(first).not.toContain('c2') // no aceptó promos
    expect(first).not.toContain('c4') // ya tiene una reactivación reciente
    E.scheduleCampaign(db, first, 'hola')
    expect(E.campaignEligible(db, 'todos').length).toBe(0)
  })
})
