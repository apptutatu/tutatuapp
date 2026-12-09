// Modo real: datos en Supabase. Las reglas viven en la base de datos (0001_init.sql).
import { oficioDe } from '../lib/oficios'
import { type Artist, type Booking, type DB, type Notice } from '../lib/types'
import type { Store } from './store'
import { supabase } from '../lib/supabase'

const sb = () => {
  if (!supabase) throw new Error('Supabase no está configurado')
  return supabase
}
function ok<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message)
  return r.data
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const toArtist = (a: any): Artist => ({
  id: a.id, slug: a.slug, name: a.name, studio: a.studio, city: a.city, whatsapp: a.whatsapp,
  instagram: a.instagram ?? undefined, bio: a.bio ?? undefined, plan: a.plan,
  depositDefault: a.deposit_default, stampsForReward: a.stamps_for_reward, rewardText: a.reward_text,
  auto: { ...oficioDe(a.oficio).auto, ...(a.auto ?? {}) },
  ...(a.oficio && a.oficio !== 'tatuaje' ? { oficio: a.oficio } : {}),
  planStatus: a.plan_status ?? 'activo', planHasta: a.plan_hasta ?? undefined, cardBrand: a.card_brand ?? undefined, cardLast4: a.card_last4 ?? undefined,
})
const toBooking = (b: any): Booking => ({
  id: b.id, clientId: b.client_id, title: b.title, date: b.date ?? undefined, hour: b.hour ?? undefined,
  durationH: Number(b.duration_h), price: b.price, discountPct: b.discount_pct, deposit: b.deposit,
  status: b.status, createdAt: b.created_at, notes: b.notes ?? undefined,
})

async function load(): Promise<DB> {
  const s = sb()
  const { data: u } = await s.auth.getUser()
  if (!u.user) throw new Error('NO_SESSION')
  const art = ok(await s.from('artists').select('*').maybeSingle())
  if (!art) throw new Error('NO_ARTIST')
  const [clients, convs, msgs, bookings, payments, reminders, notices] = await Promise.all([
    s.from('clients').select('*').order('created_at'),
    s.from('conversations').select('*'),
    s.from('messages').select('*').order('at').limit(5000),
    s.from('bookings').select('*').order('created_at'),
    s.from('payments').select('*'),
    s.from('reminders').select('*').order('send_at'),
    s.from('notices').select('*').order('at', { ascending: false }).limit(100),
  ]).then((rs) => rs.map((r) => ok(r as any) as any[]))
  return {
    v: 1,
    artist: toArtist(art),
    clients: clients.map((c) => ({
      id: c.id, name: c.name, phone: c.phone ?? undefined, instagram: c.instagram ?? undefined, createdAt: c.created_at,
      stamps: c.stamps, totalSpent: c.total_spent, sessions: c.sessions, lastVisit: c.last_visit ?? undefined,
      notes: c.notes ?? undefined, consentReminders: c.consent_reminders, consentPromos: c.consent_promos, source: c.source,
    })),
    conversations: convs.map((v) => ({
      id: v.id, clientId: v.client_id, channel: v.channel, updatedAt: v.updated_at, extracted: v.extracted ?? undefined,
      messages: msgs.filter((m) => m.conversation_id === v.id).map((m) => ({ id: m.id, from: m.sender, text: m.text, at: m.at })),
    })),
    bookings: bookings.map(toBooking),
    payments: payments.map((p) => ({ id: p.id, bookingId: p.booking_id, clientId: p.client_id, kind: p.kind, amount: p.amount, method: p.method, confirmedAt: p.confirmed_at })),
    reminders: reminders.map((r) => ({ id: r.id, clientId: r.client_id, bookingId: r.booking_id ?? undefined, kind: r.kind, sendAt: r.send_at, avisoId: r.aviso_id ?? undefined, text: r.text, status: r.status, channel: r.channel })),
    notices: notices.map((n): Notice => ({ id: n.id, at: n.at, title: n.title, body: n.body, action: n.action ?? undefined, done: n.done })),
  }
}

export const supabaseStore: Store = {
  mode: 'real',
  load,
  async updateArtist(p) {
    const row: any = {}
    if (p.slug !== undefined) row.slug = p.slug
    if (p.name !== undefined) row.name = p.name
    if (p.studio !== undefined) row.studio = p.studio
    if (p.city !== undefined) row.city = p.city
    if (p.whatsapp !== undefined) row.whatsapp = p.whatsapp
    if (p.instagram !== undefined) row.instagram = p.instagram
    if (p.bio !== undefined) row.bio = p.bio
    if (p.depositDefault !== undefined) row.deposit_default = p.depositDefault
    if (p.stampsForReward !== undefined) row.stamps_for_reward = p.stampsForReward
    if (p.oficio !== undefined) row.oficio = p.oficio
    if (p.rewardText !== undefined) row.reward_text = p.rewardText
    if (p.auto !== undefined) row.auto = p.auto
    ok(await sb().from('artists').update(row).not('id', 'is', null))
    return load()
  },
  async addClient(name, phone) {
    const db = await load()
    const c = ok(await sb().from('clients').insert({ artist_id: db.artist.id, name, phone, source: 'manual', consent_reminders: false }).select('id').single())
    return { db: await load(), clientId: (c as any).id }
  },
  async addMessages(clientId, msgs, channel = 'whatsapp') {
    const s = sb()
    const art = ok(await s.from('artists').select('id').single()) as any
    let conv = ok(await s.from('conversations').select('id').eq('client_id', clientId).maybeSingle()) as any
    if (!conv) conv = ok(await s.from('conversations').insert({ artist_id: art.id, client_id: clientId, channel }).select('id').single())
    ok(await s.from('messages').insert(msgs.map((m) => ({ conversation_id: conv.id, artist_id: art.id, sender: m.from, text: m.text }))))
    // La función `extract` lee la conversación con IA (o reglas) y actualiza la reserva.
    const r = await s.functions.invoke('extract', { body: { conversationId: conv.id, newCount: msgs.length } })
    if (r.error) console.warn('extract falló, la conversación quedó guardada igual', r.error)
    return load()
  },
  async updateBooking(id, p) {
    const row: any = {}
    if (p.title !== undefined) row.title = p.title
    if (p.date !== undefined) row.date = p.date || null
    if (p.hour !== undefined) row.hour = p.hour || null
    if (p.price !== undefined) row.price = p.price
    if (p.discountPct !== undefined) row.discount_pct = p.discountPct
    if (p.deposit !== undefined) row.deposit = p.deposit
    if (p.durationH !== undefined) row.duration_h = p.durationH
    if (p.notes !== undefined) row.notes = p.notes
    if (p.status !== undefined && ['cotizado', 'por_abonar'].includes(p.status)) row.status = p.status
    ok(await sb().from('bookings').update(row).eq('id', id))
    return load()
  },
  async confirmDeposit(id, amount, method = 'transferencia') {
    ok(await sb().rpc('confirm_deposit', { p_booking: id, p_amount: amount, p_method: method }))
    return load()
  },
  async confirmSessionPaid(id, amount, method = 'transferencia') {
    const reward = ok(await sb().rpc('confirm_session_paid', { p_booking: id, p_amount: amount, p_method: method })) as boolean
    return { db: await load(), reward }
  },
  async cancelBooking(id, refund) { ok(await sb().rpc('cancel_booking', { p_booking: id, p_refund: refund })); return load() },
  async rescheduleBooking(id, date, hour) { ok(await sb().rpc('reschedule_booking', { p_booking: id, p_date: date, p_hour: hour ?? null })); return load() },
  async markNoShow(id) { ok(await sb().from('bookings').update({ status: 'no_asistio' }).eq('id', id)); return load() },
  async scheduleCampaign(ids, text, sendAt, wa) {
    const art = ok(await sb().from('artists').select('id').single()) as any
    const when = sendAt ?? new Date().toISOString()
    if (ids.length) ok(await sb().from('reminders').insert(ids.map((id) => ({ artist_id: art.id, client_id: id, kind: 'reactivacion', channel: wa ? 'ambos' : 'wallet', send_at: when, text }))))
    return load()
  },
  async updateClient(id, p) { ok(await sb().from('clients').update(p).eq('id', id)); return load() },
  async dismissNotice(id) { ok(await sb().from('notices').update({ done: true }).eq('id', id)); return load() },
}
