// Modo demo: todo vive en el navegador (localStorage). Sirve para probar sin backend.
import type { DB } from '../lib/types'
import type { Store } from './store'
import { seed } from './seed'
import * as E from '../lib/engine'
import { extract } from '../lib/extract'
import { uid } from '../lib/format'

import { BRAND, isMimo } from '../brand/brand'
import type { Oficio } from '../lib/oficios'

const KEY = BRAND.storageKey
const ELEGIDO = KEY + '-oficio'

function read(): DB {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw)
  } catch { /* almacenamiento no disponible */ }
  return seed(isMimo ? 'barberia' : 'tatuaje')
}
function write(db: DB) {
  try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* sin almacenamiento: queda en memoria */ }
}

let mem: DB | null = null
const get = () => (mem ??= read())
const commit = (fn: (db: DB) => void): DB => {
  const db: DB = structuredClone(get())
  fn(db)
  mem = db
  write(db)
  return db
}

export const demoStore: Store = {
  mode: 'demo',
  async load() { return get() },
  async updateArtist(patch) { return commit((db) => { Object.assign(db.artist, patch) }) },
  async addClient(name, phone) {
    const id = uid()
    const db = commit((db) => {
      db.clients.push({ id, name, phone, createdAt: new Date().toISOString(), stamps: 0, totalSpent: 0, sessions: 0, consentReminders: true, consentPromos: false, source: 'manual' })
    })
    return { db, clientId: id }
  },
  async addMessages(clientId, msgs, channel = 'whatsapp') {
    return commit((db) => {
      let conv = db.conversations.find((c) => c.clientId === clientId)
      if (!conv) { conv = { id: uid(), clientId, channel, messages: [], updatedAt: '' }; db.conversations.push(conv) }
      const now = new Date().toISOString()
      conv.messages.push(...msgs.map((m) => ({ id: uid(), from: m.from, text: m.text, at: now })))
      conv.updatedAt = now
      // Leemos sólo lo nuevo para no repetir avisos viejos, pero con contexto completo para precio/fecha.
      const ex = extract(conv.messages)
      const exNew = extract(msgs)
      ex.claimsPaid = exNew.claimsPaid
      if (exNew.intent === 'cancelar') ex.intent = 'cancelar'
      conv.extracted = ex
      E.applyExtraction(db, clientId, ex)
    })
  },
  async updateBooking(id, patch) { return commit((db) => { Object.assign(db.bookings.find((b) => b.id === id)!, patch) }) },
  async confirmDeposit(id, amount, method) { return commit((db) => E.confirmDeposit(db, id, amount, method)) },
  async confirmSessionPaid(id, amount, method) {
    let reward = false
    const db = commit((db) => { reward = E.confirmSessionPaid(db, id, amount, method).reward })
    return { db, reward }
  },
  async cancelBooking(id, refund) { return commit((db) => E.cancelBooking(db, id, refund)) },
  async rescheduleBooking(id, date, hour) { return commit((db) => E.rescheduleBooking(db, id, date, hour)) },
  async markNoShow(id) { return commit((db) => E.markNoShow(db, id)) },
  async dismissNotice(id) { return commit((db) => { const n = db.notices.find((x) => x.id === id); if (n) n.done = true }) },
  async scheduleCampaign(ids, text, sendAt, wa) { return commit((db) => E.scheduleCampaign(db, ids, text, sendAt, wa)) },
  async updateClient(id, patch) { return commit((db) => { Object.assign(db.clients.find((c) => c.id === id)!, patch) }) },
  async reset(oficio) {
    mem = seed(oficio ?? mem?.artist.oficio ?? (isMimo ? 'barberia' : 'tatuaje')); write(mem)
    try { localStorage.setItem(ELEGIDO, '1') } catch { /* sin almacenamiento */ }
    return mem
  },
}

/** Modo demo: lo que pasa cuando un cliente te guarda desde el QR. */
export function demoJoin(name: string, phone: string, rem: boolean, promo: boolean) {
  return commit((db) => {
    let c = db.clients.find((x) => x.phone === phone)
    if (!c) {
      c = { id: uid(), name, phone, createdAt: new Date().toISOString(), stamps: 0, totalSpent: 0, sessions: 0, consentReminders: rem, consentPromos: promo, source: 'qr' }
      db.clients.push(c)
    } else { c.consentReminders = rem; c.consentPromos = promo }
    db.notices.unshift({ id: uid(), at: new Date().toISOString(), title: `${name} se unió a tu grupo`, body: 'Con tu QR. Su ficha y su tarjeta ya están listas.', action: { kind: 'ver_cliente', refId: c.id } })
  })
}

/** MIMO demo: la primera vez se elige el oficio para ver la app con sus palabras y avisos. */
export function demoPideOficio() {
  if (!isMimo) return false
  try { return !localStorage.getItem(ELEGIDO) } catch { return false }
}
export type { Oficio }

/** Modo demo: el cliente elige qué avisos recibe, o sale del grupo. */
export function demoPreferencias(phone: string, rem: boolean, promo: boolean, salir = false) {
  return commit((db) => {
    const c = db.clients.find((x) => x.phone === phone)
    if (!c) return
    c.consentReminders = salir ? false : rem
    c.consentPromos = salir ? false : promo
    if (salir) db.notices.unshift({ id: uid(), at: new Date().toISOString(), title: `${c.name} dejó de recibir avisos`, body: 'Lo pidió desde su tarjeta. Su ficha se mantiene.', action: { kind: 'ver_cliente', refId: c.id } })
  })
}
