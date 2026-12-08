// Datos de ejemplo para el modo demo. Todo es ficticio.
import { AUTO_DEFAULT, type DB } from '../lib/types'
import { addDays, todayISO } from '../lib/format'

// Historial de ejemplo para que "Tu año" tenga números (todo ficticio)
function history(t: string) {
  const y = Number(t.slice(0, 4)), m = Number(t.slice(5, 7))
  const rows: [string, string, number, number][] = [ // cliente, diseño, precio, meses atrás
    ['c3', 'Manga blackwork · sesión 1', 150000, 10], ['c4', 'Golondrina en tobillo', 70000, 9], ['c3', 'Manga blackwork · sesión 2', 150000, 8],
    ['c4', 'Flores en antebrazo', 90000, 7], ['c3', 'Manga blackwork · sesión 3', 110000, 5], ['c1', 'Luna fine line', 90000, 2],
    ['c3', 'Manga blackwork · sesión 4', 110000, 1],
  ]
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

export function seed(): DB {
  const t = todayISO()
  const now = Date.now()
  const ago = (min: number) => new Date(now - min * 60000).toISOString()
  const h = history(t)
  return {
    v: 1,
    artist: {
      id: 'demo-artist', slug: 'lumbre-ink', name: 'Alex', studio: 'Lumbre Ink', city: 'Santiago',
      whatsapp: '56900000000', instagram: 'lumbre.ink', bio: 'Fine line y blackwork. Agenda abierta.',
      plan: 'free', depositDefault: 25000, stampsForReward: 5, rewardText: '20% en tu próximo tatuaje', auto: AUTO_DEFAULT,
    },
    clients: [
      { id: 'c1', name: 'Valentina R.', phone: '56911111111', createdAt: ago(60 * 24 * 40), stamps: 1, totalSpent: 90000, sessions: 1, lastVisit: addDays(t, -60), consentReminders: true, consentPromos: true, source: 'qr' },
      { id: 'c2', name: 'Sofía M.', phone: '56922222222', createdAt: ago(60 * 3), stamps: 0, totalSpent: 0, sessions: 0, consentReminders: true, consentPromos: false, source: 'whatsapp' },
      { id: 'c3', name: 'Matías P.', phone: '56933333333', createdAt: ago(60 * 24 * 300), stamps: 4, totalSpent: 520000, sessions: 4, lastVisit: addDays(t, -20), consentReminders: true, consentPromos: true, source: 'link' },
      { id: 'c4', name: 'Cami T.', phone: '56944444444', createdAt: ago(60 * 24 * 400), stamps: 2, totalSpent: 160000, sessions: 2, lastVisit: addDays(t, -220), consentReminders: true, consentPromos: true, source: 'qr' },
    ],
    conversations: [
      { id: 'v1', clientId: 'c1', channel: 'whatsapp', updatedAt: ago(4), messages: [
        { id: 'm1', from: 'client', text: 'Holaa! quiero agendar la luna que hablamos, en la muñeca, fine line', at: ago(90) },
        { id: 'm2', from: 'artist', text: 'Hola Vale! El valor es $70.000. Para reservar es un abono de $25.000', at: ago(80) },
        { id: 'm3', from: 'client', text: 'perfecto, puede ser el jueves a las 4?', at: ago(30) },
        { id: 'm4', from: 'artist', text: 'Dale, te dejo el jueves a las 16:00 ✨', at: ago(20) },
        { id: 'm5', from: 'client', text: 'listo! te transferí $25.000', at: ago(4) },
      ] },
      { id: 'v2', clientId: 'c2', channel: 'whatsapp', updatedAt: ago(15), extracted: { design: 'golondrina', zone: 'antebrazo', sizeCm: 12, style: 'fine line', intent: 'cotizar', confidence: 0.57, source: 'reglas' }, messages: [
        { id: 'm6', from: 'client', text: 'Hola! quiero cotizar una golondrina en el antebrazo, como 12 cm', at: ago(16) },
        { id: 'm7', from: 'client', text: 'algo fine line, te mando referencia', at: ago(15) },
      ] },
      { id: 'v3', clientId: 'c3', channel: 'whatsapp', updatedAt: ago(60 * 26), messages: [
        { id: 'm8', from: 'artist', text: 'Matías! nos vemos hoy a las 12:00 para terminar la manga', at: ago(60 * 26) },
        { id: 'm9', from: 'client', text: 'Vamos! 🔥', at: ago(60 * 25) },
      ] },
    ],
    bookings: [
      ...h.bookings,
      { id: 'b1', clientId: 'c1', title: 'luna · en muñeca', date: addDays(t, 3), hour: '16:00', durationH: 1, price: 70000, discountPct: 0, deposit: 25000, status: 'por_abonar', createdAt: ago(80), notes: 'Estilo: fine line' },
      { id: 'b2', clientId: 'c2', title: 'golondrina · en antebrazo · 12 cm', durationH: 2, price: 0, discountPct: 0, deposit: 25000, status: 'cotizado', createdAt: ago(15), notes: 'Estilo: fine line' },
      { id: 'b3', clientId: 'c3', title: 'Manga blackwork · sesión 5', date: t, hour: '12:00', durationH: 4, price: 180000, discountPct: 0, deposit: 40000, status: 'agendado', createdAt: ago(60 * 24 * 10) },
    ],
    payments: [
      ...h.payments,
      { id: 'p1', bookingId: 'b3', clientId: 'c3', kind: 'abono', amount: 40000, method: 'transferencia', confirmedAt: ago(60 * 24 * 9) },
    ],
    reminders: [
      { id: 'r1', clientId: 'c3', bookingId: 'b3', kind: 'recordatorio_cita', channel: 'wallet', sendAt: addDays(t, -1), text: 'Mañana es tu sesión a las 12:00 ✨', status: 'enviado' },
      { id: 'r2', clientId: 'c4', kind: 'reactivacion', channel: 'wallet', sendAt: t, text: '¿Se viene el próximo? Tienes prioridad en la agenda 👀', status: 'programado' },
    ],
    notices: [
      { id: 'n1', at: ago(4), title: 'Valentina R. dice que transfirió $25.000', body: 'Revisa tu banco y confírmalo con un toque. Nada se marca como pagado hasta que tú lo confirmes.', action: { kind: 'confirmar_abono', refId: 'b1' } },
      { id: 'n2', at: ago(15), title: 'Nueva cotización de Sofía M.', body: 'Golondrina en antebrazo, 12 cm, fine line. Ya la anoté.', action: { kind: 'ver_chat', refId: 'v2' } },
    ],
  }
}
