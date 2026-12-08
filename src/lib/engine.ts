// Reglas de negocio de TUTATU, puras (sin red). Las usa el modo demo y
// replican lo que hace la base de datos real (supabase/migrations/0001_init.sql).
import { oficioDe } from './oficios'
import { AUTO_DEFAULT, type Booking, type Client, type DB, type Extraction, type Payment, type Reminder, type Segment } from './types'
import { addDays, addTime, clp, dayOf, todayISO, uid } from './format'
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
      id: uid(), clientId, title: oficioDe(db.artist.oficio).p.Servicios.replace(/s$/, ''), durationH: 2, price: 0, discountPct: 0,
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

export const autoOf = (db: DB): typeof AUTO_DEFAULT => {
  const a = db.artist.auto as Partial<typeof AUTO_DEFAULT> | undefined
  const def = oficioDe(db.artist.oficio).auto
  return { avisos: Array.isArray(a?.avisos) ? a!.avisos : def.avisos, cupo: a?.cupo ?? def.cupo, cupoWa: a?.cupoWa ?? false }
}
const citaISO = (date: string, hour?: string) => `${date}T${hour ?? '12:00'}:00`

/** Programa los avisos del tatuador para un momento (después del tatuaje o antes de la cita). */
function scheduleAvisos(db: DB, momento: 'despues_tatuaje' | 'antes_cita', clientId: string, bookingId: string, base: string) {
  for (const av of autoOf(db).avisos) {
    if (!av.on || av.momento !== momento || !av.texto.trim()) continue
    const n = momento === 'antes_cita' ? -av.cantidad : av.cantidad
    const sendAt = addTime(base, n, av.unidad)
    if (momento === 'antes_cita' && new Date(sendAt) < new Date()) continue
    schedule(db, { clientId, bookingId, kind: 'aviso', channel: av.wa ? 'ambos' : 'wallet', sendAt, text: av.texto, avisoId: av.id })
  }
}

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
    void when
    scheduleAvisos(db, 'antes_cita', b.clientId, bookingId, citaISO(b.date, b.hour))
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
  // Base: el momento en que el tatuador confirma (justo al terminar). Si confirma otro día, se usa la fecha de la sesión.
  const base = day === todayISO() ? new Date().toISOString() : citaISO(day, b.hour)
  scheduleAvisos(db, 'despues_tatuaje', c.id, bookingId, base)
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
  const auto = autoOf(db)
  if (auto.cupo && b.date && b.date >= todayISO()) {
    const when = `${b.date.split('-').reverse().slice(0, 2).join('/')}${b.hour ? ` a las ${b.hour}` : ''}`
    for (const c of db.clients) {
      if (c.id === b.clientId || !c.consentPromos) continue
      db.reminders.push({ id: uid(), clientId: c.id, kind: 'cupo', channel: auto.cupoWa ? 'ambos' : 'wallet', sendAt: new Date().toISOString(), text: `Se liberó un cupo el ${when}. ¿Lo quieres? Escríbeme 🖤`, status: 'programado' })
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
  const antes = new Set(autoOf(db).avisos.filter((a) => a.momento === 'antes_cita').map((a) => a.id))
  db.reminders.forEach((r) => { if (r.bookingId === bookingId && r.status === 'programado' && (r.kind === 'recordatorio_cita' || (r.avisoId && antes.has(r.avisoId)))) r.status = 'cancelado' })
  b.date = date; if (hour) b.hour = hour
  if (b.status === 'agendado') scheduleAvisos(db, 'antes_cita', b.clientId, bookingId, citaISO(date, b.hour))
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
    return !db.reminders.some((r) => r.clientId === c.id && r.kind === 'reactivacion' && r.status !== 'cancelado' && dayOf(r.sendAt) >= limit)
  })
}
export function scheduleCampaign(db: DB, clientIds: string[], text: string, sendAt = new Date().toISOString(), wa = false) {
  for (const id of clientIds) {
    db.reminders.push({ id: uid(), clientId: id, kind: 'reactivacion', channel: wa ? 'ambos' : 'wallet', sendAt, text, status: 'programado' })
  }
}

/** Números del año: ingresos por mes, sesiones, ticket promedio y clientes que volvieron. */
export function yearStats(db: DB, year = new Date().getFullYear()) {
  const months = Array.from({ length: 12 }, () => ({ income: 0, sessions: 0 }))
  for (const p of db.payments) {
    const d = new Date(p.confirmedAt)
    if (d.getFullYear() === year) months[d.getMonth()].income += p.amount
  }
  const done = db.bookings.filter((b) => b.status === 'realizado' && b.date?.startsWith(String(year)))
  for (const b of done) months[Number(b.date!.slice(5, 7)) - 1].sessions++
  const income = months.reduce((s, m) => s + m.income, 0)
  const byClient = new Map<string, number>()
  for (const b of done) byClient.set(b.clientId, (byClient.get(b.clientId) ?? 0) + 1)
  const returning = [...byClient.values()].filter((n) => n >= 2).length + db.clients.filter((c) => c.sessions >= 2 && !byClient.has(c.id)).length
  const upcoming = db.bookings.filter((b) => b.status === 'agendado' && b.date && b.date >= todayISO()).length
  return { year, months, income, sessions: done.length, avg: done.length ? Math.round(income / done.length) : 0, returning, clients: db.clients.length, upcoming }
}
