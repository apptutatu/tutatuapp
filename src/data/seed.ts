// Datos de ejemplo para el modo demo. Todo es ficticio.
import type { DB } from '../lib/types'
import { oficioDe, type Oficio } from '../lib/oficios'
import { addDays, clp, todayISO } from '../lib/format'

// Historial de ejemplo para que "Tu año" tenga números (todo ficticio)
function history(t: string, rows: [string, string, number, number][]) {
  const y = Number(t.slice(0, 4)), m = Number(t.slice(5, 7))
  const bookings: DB['bookings'] = []; const payments: DB['payments'] = []
  rows.forEach(([cid, title, price, back], i) => {
    const d = new Date(y, m - 1 - back, 10 + i)
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    bookings.push({ id: 'h' + i, clientId: cid, title, date, hour: '15:00', durationH: 3, price, discountPct: 0, deposit: 30000, status: 'realizado', createdAt: d.toISOString() })
    payments.push({ id: 'ph' + i, bookingId: 'h' + i, clientId: cid, kind: 'abono', amount: 30000, method: 'transferencia', confirmedAt: new Date(d.getTime() - 7 * 864e5).toISOString() })
    payments.push({ id: 'ps' + i, bookingId: 'h' + i, clientId: cid, kind: 'saldo', amount: price - 30000, method: 'transferencia', confirmedAt: d.toISOString() })
  })
  return { bookings, payments }
}

export function seed(oficio: Oficio = 'tatuaje'): DB {
  const o = oficioDe(oficio), d = o.demo
  const t = todayISO()
  const now = Date.now()
  const ago = (min: number) => new Date(now - min * 60000).toISOString()
  const h = history(t, d.historia)
  const tot = (cid: string) => {
    const r = d.historia.filter((x) => x[0] === cid)
    return { stamps: Math.min(r.length, 5), totalSpent: r.reduce((a, x) => a + x[2], 0), sessions: r.length }
  }
  return {
    v: 1,
    artist: {
      id: 'demo-artist', slug: d.slug, name: d.name, studio: d.studio, city: 'Santiago',
      whatsapp: '56900000000', instagram: d.instagram, bio: d.bio,
      plan: 'free', depositDefault: d.deposit, stampsForReward: 5, rewardText: o.p.premio, auto: structuredClone(o.auto), waConectado: true,
      ...(oficio === 'tatuaje' ? {} : { oficio }),
    },
    clients: [
      { id: 'c1', name: 'Valentina R.', phone: '56911111111', createdAt: ago(60 * 24 * 40), ...tot('c1'), lastVisit: addDays(t, -60), consentReminders: true, consentPromos: true, source: 'qr' },
      { id: 'c2', name: 'Sofía M.', phone: '56922222222', createdAt: ago(60 * 3), stamps: 0, totalSpent: 0, sessions: 0, consentReminders: true, consentPromos: false, source: 'whatsapp' },
      { id: 'c3', name: 'Matías P.', phone: '56933333333', createdAt: ago(60 * 24 * 300), ...tot('c3'), lastVisit: addDays(t, -20), consentReminders: true, consentPromos: true, source: 'link' },
      { id: 'c4', name: 'Cami T.', phone: '56944444444', createdAt: ago(60 * 24 * 400), ...tot('c4'), lastVisit: addDays(t, -220), consentReminders: true, consentPromos: true, source: 'qr' },
    ],
    conversations: [
      { id: 'v1', clientId: 'c1', channel: 'whatsapp', updatedAt: ago(4), messages: [
        { id: 'm1', from: 'client', text: d.c1.msgs[0], at: ago(90) },
        { id: 'm2', from: 'artist', text: d.c1.msgs[1], at: ago(80) },
        { id: 'm3', from: 'client', text: d.c1.msgs[2], at: ago(30) },
        { id: 'm4', from: 'artist', text: d.c1.msgs[3], at: ago(20) },
        { id: 'm5', from: 'client', text: d.c1.msgs[4], at: ago(4) },
      ] },
      { id: 'v2', clientId: 'c2', channel: 'whatsapp', updatedAt: ago(15), extracted: oficio === 'tatuaje' ? { design: 'golondrina', zone: 'antebrazo', sizeCm: 12, style: 'fine line', intent: 'cotizar', confidence: 0.57, source: 'reglas' } : { design: d.c2.design, intent: 'cotizar', confidence: 0.5, source: 'reglas' }, messages: [
        { id: 'm6', from: 'client', text: d.c2.msgs[0], at: ago(16) },
        { id: 'm7', from: 'client', text: d.c2.msgs[1], at: ago(15) },
      ] },
      { id: 'v3', clientId: 'c3', channel: 'whatsapp', updatedAt: ago(60 * 26), messages: [
        { id: 'm8', from: 'artist', text: d.c3.msgs[0], at: ago(60 * 26) },
        { id: 'm9', from: 'client', text: d.c3.msgs[1], at: ago(60 * 25) },
      ] },
    ],
    bookings: [
      ...h.bookings,
      { id: 'b1', clientId: 'c1', title: d.c1.title, date: addDays(t, 3), hour: '16:00', durationH: 1, price: d.c1.price, discountPct: 0, deposit: d.deposit, status: 'por_abonar', createdAt: ago(80), ...(d.c1.notes ? { notes: d.c1.notes } : {}) },
      { id: 'b2', clientId: 'c2', title: d.c2.title, durationH: 2, price: 0, discountPct: 0, deposit: d.deposit, status: 'cotizado', createdAt: ago(15), ...(oficio === 'tatuaje' ? { notes: 'Estilo: fine line' } : {}) },
      { id: 'b3', clientId: 'c3', title: d.c3.title, date: t, hour: '12:00', durationH: d.c3.hours, price: d.c3.price, discountPct: 0, deposit: Math.min(40000, Math.round(d.c3.price / 4 / 1000) * 1000), status: 'agendado', createdAt: ago(60 * 24 * 10) },
    ],
    payments: [
      ...h.payments,
      { id: 'p1', bookingId: 'b3', clientId: 'c3', kind: 'abono', amount: Math.min(40000, Math.round(d.c3.price / 4 / 1000) * 1000), method: 'transferencia', confirmedAt: ago(60 * 24 * 9) },
    ],
    reminders: [
      { id: 'r1', clientId: 'c3', bookingId: 'b3', kind: 'recordatorio_cita', channel: 'wallet', sendAt: addDays(t, -1), text: `Mañana te espero a las 12:00 ✨`, status: 'enviado' },
      { id: 'r2', clientId: 'c4', kind: 'reactivacion', channel: 'wallet', sendAt: t, text: d.reactivar, status: 'programado' },
    ],
    notices: [
      { id: 'n1', at: ago(4), title: `Valentina R. dice que transfirió ${clp(d.deposit)}`, body: 'Revisa tu banco y confírmalo con un toque. Nada se marca como pagado hasta que tú lo confirmes.', action: { kind: 'confirmar_abono', refId: 'b1' } },
      { id: 'n2', at: ago(15), title: 'Nueva cotización de Sofía M.', body: d.c2.aviso, action: { kind: 'ver_chat', refId: 'v2' } },
    ],
  }
}
