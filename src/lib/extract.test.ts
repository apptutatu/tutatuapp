import { describe, it, expect } from 'vitest'
import { extract, parseMoney, parseDate, parseHour, parseWhatsAppExport, finalPrice } from './extract'

const today = new Date(2026, 11, 7) // lunes 7 dic 2026

describe('parseMoney', () => {
  it('lee formatos chilenos', () => {
    expect(parseMoney('$25.000')).toBe(25000)
    expect(parseMoney('180 lucas')).toBe(180000)
    expect(parseMoney('90 mil')).toBe(90000)
    expect(parseMoney('120k')).toBe(120000)
    expect(parseMoney('$150000')).toBe(150000)
  })
})

describe('fechas y horas', () => {
  it('lee fechas', () => {
    expect(parseDate('el 15 de enero', today)).toBe('2027-01-15')
    expect(parseDate('nos vemos el jueves', today)).toBe('2026-12-10')
    expect(parseDate('mañana', today)).toBe('2026-12-08')
    expect(parseDate('20/12', today)).toBe('2026-12-20')
  })
  it('lee horas', () => {
    expect(parseHour('a las 4')).toBe('16:00')
    expect(parseHour('15:30')).toBe('15:30')
    expect(parseHour('11 am')).toBe('11:00')
    expect(parseHour('a las 3 de la tarde')).toBe('15:00')
  })
})

describe('extract', () => {
  it('saca una cotización completa', () => {
    const ex = extract([
      { from: 'client', text: 'Hola! quiero una golondrina en el antebrazo, como 12 cm, fine line' },
      { from: 'artist', text: 'Hola! el valor sería $120.000, con 10% de descuento por ser tu segundo tatuaje. Para reservar es un abono de $30.000' },
      { from: 'client', text: 'perfecto! puede ser el jueves a las 4?' },
    ], today)
    expect(ex.zone).toBe('antebrazo')
    expect(ex.sizeCm).toBe(12)
    expect(ex.style).toBe('fine line')
    expect(ex.design).toBe('golondrina')
    expect(ex.price).toBe(120000)
    expect(ex.discountPct).toBe(10)
    expect(ex.deposit).toBe(30000)
    expect(ex.date).toBe('2026-12-10')
    expect(ex.hour).toBe('16:00')
    expect(ex.intent).toBe('agendar')
    expect(ex.claimsPaid).toBeUndefined()
  })
  it('detecta que el cliente DICE que pagó, sin confirmarlo', () => {
    const ex = extract([{ from: 'client', text: 'listo, te transferí $25.000 del abono' }], today)
    expect(ex.claimsPaid).toBe(25000)
    expect(ex.intent).toBe('pagar')
  })
  it('lee el diseño en "quiero cotizar una…"', () => {
    expect(extract([{ from: 'client', text: 'Hola! quiero cotizar una golondrina en el antebrazo' }], today).design).toBe('golondrina')
  })
  it('detecta cancelaciones', () => {
    expect(extract([{ from: 'client', text: 'oye al final no voy a poder ir, cancelemos' }], today).intent).toBe('cancelar')
  })
})

describe('parseWhatsAppExport', () => {
  it('lee el formato exportado de WhatsApp', () => {
    const msgs = parseWhatsAppExport('[07/12/26, 15:02] Sofía: hola!\n[07/12/26, 15:03] Alex: hola Sofi\nsegunda línea', ['Alex'])
    expect(msgs).toEqual([
      { from: 'client', text: 'hola!' },
      { from: 'artist', text: 'hola Sofi\nsegunda línea' },
    ])
  })
})

it('finalPrice', () => expect(finalPrice(120000, 10)).toBe(108000))
