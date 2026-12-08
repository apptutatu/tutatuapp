import { describe, it, expect } from 'vitest'
import { seed } from '../data/seed'
import * as E from './engine'
import { OFICIOS, OFICIOS_MIMO, palabras } from './oficios'
import { extract } from './extract'

describe('MIMO: un motor para varios oficios', () => {
  it.each(OFICIOS_MIMO)('la demo de %s trae sus propios datos y avisos', (o) => {
    const db = seed(o)
    expect(db.artist.oficio).toBe(o)
    expect(db.artist.auto.avisos.map((a) => a.texto)).toEqual(OFICIOS[o].auto.avisos.map((a) => a.texto))
    expect(JSON.stringify(db).replace(/despues_tatuaje/g, "")).not.toMatch(/tatua|blackwork|fine line/i)
    // Al confirmar la sesión de hoy se programan los avisos de ese oficio
    E.confirmSessionPaid(db, 'b3', OFICIOS[o].demo.c3.price - 10000)
    const textos = db.reminders.filter((r) => r.kind === 'aviso' && r.bookingId === 'b3').map((r) => r.text)
    const esperados = OFICIOS[o].auto.avisos.filter((a) => a.on && a.momento === 'despues_tatuaje').map((a) => a.texto)
    expect(textos).toEqual(esperados)
  })
  it('TUTATU sigue igual: sin oficio es tatuaje', () => {
    const db = seed()
    expect(db.artist.oficio).toBeUndefined()
    expect(palabras(db.artist.oficio).servicios).toBe('tatuajes')
    expect(db.artist.studio).toBe('Lumbre Ink')
  })
  it('el lector reconoce servicios de otros oficios', () => {
    expect(extract([{ from: 'client', text: 'Hola! cuánto sale el fade con barba?' }]).design).toBe('fade con barba')
    expect(extract([{ from: 'client', text: 'quiero agendar esmaltado permanente' }]).design).toBe('esmaltado permanente')
    expect(extract([{ from: 'client', text: 'quiero cotizar un balayage' }]).design).toBe('balayage')
  })
})
