// Reglas de negocio de TUTATU, puras (sin red). Las usa el modo demo y
// replican lo que hace la base de datos real (supabase/migrations/0001_init.sql).
import { AUTO_DEFAULT, type Booking, type Client, type DB, type Extraction, type Payment, type Reminder, type Segment } from './types'
import { addDays, clp, todayISO, uid } from './format'
import { finalPrice } from './extract'

export function segmentOf(c: Client, today = todayISO()): Segment {
  if (c.totalSpent >= 500000 || c.sessions >= 5) return 'vip'
  if (c.sessions === 0) return 'nuevo'
  if (c.lastVisit && c.lastVisit < addDays(today, -180)) return 'dormido'
  if (c.sessions >= 3) return 'frecuente'
  return 'activo'
}

export function balanceOf(db: DB, b: Booking) {
  const paid = db.payments.filter((p) => p.bookingId === b.id).reduce((s, p) => s + p.amount, 0)
  const total = finalPrice(b.price, b.discountPct)
  return { total, paid, due: Math.max(0, total - paid) }
}

/** Crea o actualiza la reserva de un cliente con lo que se leyó del chat. */
export function applyExtraction(db: DB, clientId: string, ex: Extraction): Booking {
  let b = db.bookings.find((x) => x.clientId === clientId && ['cotizado', 'por_abonar', 'agendado'].includes(x.status))
  if (!b) {
    b = {
      id: uid(), clientId, title: 'Tatuaje', durationH: 2, price: 0, discountPct: 0,
      deposit: db.artist.depositDefault, status: 'cotizado', createdAt: new Date().toISOString(),
    }
    db.bookings.push(b)
  }
  const parts = [ex.design, ex.zone && `en ${ex.zone}`, ex.sizeCm && `${ex.sizeCm} cm`].filter(Boolean)
  if (parts.length) b.title = parts.join(' · ')
  if (ex.price) b.price = ex.price
  if (ex.discountPct != null) b.discountPct = ex.discountPct
  if (ex.deposit) b.deposit = ex.deposit
  if (ex.date) b.date = ex.date
  if (ex.hour) b.hour = ex.hour
  if (ex.style) b.notes = `Estilo: ${ex.style}`
  if (b.status === 'cotizado' && b.date) b.status = 'por_abonar'
  if (ex.intent === 'cancelar') b.status = 'cancelado'
  if (ex.claimsPaid) {
    // Sólo un aviso. El tatuador decide.
    const kind = b.status === 'agendado' ? 'confirmar_pago' : 'confirmar_abono'
    const c = db.clients.find((x) => x.id === clientId)
    if (!db.notices.some((n) => !n.done && n.action?.refId === b!.id && n.action.kind === kind)) {
      db.notices.unshift({
        id: uid(), at: new Date().toISOString(),
        title: `${c?.name ?? 'Tu cliente'} dice que transfirió ${clp(ex.claimsPaid)}`,
        body: 'Revisa tu banco y confírmalo con un toque. Nada se marca como pagado hasta que tú lo confirmes.',
        action: { kind, refId: b.id },
      })
    }
  }
  return b
}

export const autoOf = (db: DB) => ({ ...AUTO_DEFAULT, ...(db.artist.auto ?? {}) })

function schedule(db: DB, r: Omit<Reminder, 'id' | 'status'>) {
  const c = db.clients.find((x) => x.id === r.clientId)
  if (!c?.consentReminders) return // sin permiso, no se programa nada
  db.reminders.push({ ...r, id: uid(), status: 'programado' })
}

/** Acción manual 1: el tatuador confirma que recibió el abono. */
export function confirmDeposit(db: DB, bookingId: string, amount: number, method: Payment['method'] = 'transferencia') {
  const b = db.bookings.find((x) => x.id === bookingId)
  if (!b) throw new Error('Reserva no encontrada')
  db.payments.push({ id: uid(), bookingId, clientId: b.clientId, kind: 'abono', amount, method, confirmedAt: new Date().toISOString() })
  b.status = 'agendado'
  b.deposit = amount
  if (b.date) {
    const when = b.hour ? ` a las ${b.hour}` : ''
    if (autoOf(db).citaDiaAntes) schedule(db, { clientId: b.clientId, bookingId, kind: 'recordatorio_cita', channel: 'wallet', sendAt: addDays(b.date, -1), text: `Mañana es tu sesión${when}. Llega descansado, comido e hidratado ✨` })
  }
  resolveNotices(db, bookingId, 'confirmar_abono')
}

/** Acción manual 2: el tatuador confirma el pago final y que la sesión se hizo. */
export function confirmSessionPaid(db: DB, bookingId: string, amount: number, method: Payment['method'] = 'transferencia') {
  const b = db.bookings.find((x) => x.id === bookingId)
  if (!b) throw new Error('Reserva no encontrada')
  const c = db.clients.find((x) => x.id === b.clientId)!
  if (amount > 0) db.payments.push({ id: uid(), bookingId, clientId: b.clientId, kind: 'saldo', amount, method, confirmedAt: new Date().toISOString() })
  b.status = 'realizado'
  const day = b.date ?? todayISO()
  const paid = db.payments.filter((p) => p.bookingId === b.id).reduce((s, p) => s + p.amount, 0)
  c.sessions += 1
  c.totalSpent += paid
  c.lastVisit = day
  c.stamps += 1
  const reward = c.stamps >= db.artist.stampsForReward
  schedule(db, { clientId: c.id, bookingId, kind: 'sello', channel: 'wallet', sendAt: day, text: reward ? `¡Completaste tu tarjeta! Ganaste: ${db.artist.rewardText} 🎉` : `Sumaste un sello (${c.stamps}/${db.artist.stampsForReward}) 🖤` })
  const a = autoOf(db)
  if (a.cuidados.on) schedule(db, { clientId: c.id, bookingId, kind: 'cuidados', channel: 'whatsapp', sendAt: addDays(day, a.cuidados.dias), text: a.cuidados.texto })
  if (a.resena.on) schedule(db, { clientId: c.id, bookingId, kind: 'resena', channel: 'whatsapp', sendAt: addDays(day, a.resena.dias), text: '¿Cómo va sanando? Si te gustó, una reseña nos ayuda muchísimo ⭐' })
  if (a.proximo.on) schedule(db, { clientId: c.id, bookingId, kind: 'reactivacion', channel: 'wallet', sendAt: addDays(day, a.proximo.dias), text: a.proximo.texto })
  resolveNotices(db, bookingId, 'confirmar_pago')
  resolveNotices(db, bookingId, 'confirmar_abono')
  return { reward }
}

/** Excepciones. */
export function cancelBooking(db: DB, bookingId: string, refund = 0) {
  const b = db.bookings.find((x) => x.id === bookingId)
  if (!b) return
  if (b.status === 'realizado') throw new Error('Esta sesión ya se realizó')
  b.status = 'cancelado'
  if (refund > 0) db.payments.push({ id: uid(), bookingId, clientId: b.clientId, kind: 'devolucion', amount: -refund, method: 'transferencia', confirmedAt: new Date().toISOString() })
  db.reminders.forEach((r) => { if (r.bookingId === bookingId && r.status === 'programado') r.status = 'cancelado' })
  // Cupo liberado: avisar a quienes aceptaron promociones (si el tatuador lo tiene activado y la cita era futura)
  let avisados = 0
  if (autoOf(db).cupo && b.date && b.date >= todayISO()) {
    const when = `${b.date.split('-').reverse().slice(0, 2).join('/')}${b.hour ? ` a las ${b.hour}` : ''}`
    for (const c of db.clients) {
      if (c.id === b.clientId || !c.consentPromos) continue
      db.reminders.push({ id: uid(), clientId: c.id, kind: 'cupo', channel: 'wallet', sendAt: todayISO(), text: `Se liberó un cupo el ${when}. ¿Lo quieres? Escríbeme 🖤`, status: 'programado' })
      avisados++
    }
    if (avisados) db.notices.unshift({ id: uid(), at: new Date().toISOString(), title: `Avisamos el cupo libre a ${avisados} clientes`, body: 'Les llega a quienes aceptaron recibir avisos. Las respuestas te llegan a tu WhatsApp.' })
  }
  return avisados
}
export function rescheduleBooking(db: DB, bookingId: string, date: string, hour?: string) {
  const b = db.bookings.find((x) => x.id === bookingId)
  if (!b) return
  if (b.status === 'realizado') throw new Error('Esta sesión ya se realizó')
  db.reminders.forEach((r) => { if (r.bookingId === bookingId && r.kind === 'recordatorio_cita' && r.status === 'programado') r.status = 'cancelado' })
  b.date = date; if (hour) b.hour = hour
  if (b.status === 'agendado') {
    schedule(db, { clientId: b.clientId, bookingId, kind: 'recordatorio_cita', channel: 'wallet', sendAt: addDays(date, -1), text: `Mañana es tu sesión${hour ? ` a las ${hour}` : ''} ✨` })
  }
}
export function markNoShow(db: DB, bookingId: string) {
  const b = db.bookings.find((x) => x.id === bookingId)
  if (b) b.status = 'no_asistio'
}

function resolveNotices(db: DB, refId: string, kind: string) {
  db.notices.forEach((n) => { if (n.action?.refId === refId && n.action.kind === kind) n.done = true })
}

/** Resumen del día / semana. */
export function summary(db: DB, from: string, to: string) {
  const inRange = (d?: string) => !!d && d >= from && d <= to
  const income = db.payments.filter((p) => inRange(p.confirmedAt.slice(0, 10))).reduce((s, p) => s + p.amount, 0)
  const sessions = db.bookings.filter((b) => inRange(b.date) && b.status !== 'cancelado')
  const pendingDeposits = db.bookings.filter((b) => b.status === 'por_abonar')
  const done = db.bookings.filter((b) => b.status === 'agendado')
  const due = done.reduce((s, b) => s + balanceOf(db, b).due, 0)
  return { income, sessions, pendingDeposits, due, notices: db.notices.filter((n) => !n.done) }
}

/** Campañas: sólo a quien aceptó promociones y no recibió otra en los últimos `days` días. */
export const CAMPAIGN_MIN_DAYS = 30
export function campaignEligible(db: DB, segment: Segment | 'todos', today = todayISO()) {
  const limit = addDays(today, -CAMPAIGN_MIN_DAYS)
  return db.clients.filter((c) => {
    if (!c.consentPromos) return false
    if (segment !== 'todos' && segmentOf(c, today) !== segment) return false
    return !db.reminders.some((r) => r.clientId === c.id && r.kind === 'reactivacion' && r.status !== 'cancelado' && r.sendAt >= limit)
  })
}
export function scheduleCampaign(db: DB, clientIds: string[], text: string, sendAt = todayISO()) {
  for (const id of clientIds) {
    db.reminders.push({ id: uid(), clientId: id, kind: 'reactivacion', channel: 'wallet', sendAt, text, status: 'programado' })
  }
}
