// Asistente: respuestas rápidas sobre tu negocio, calculadas con tus datos (sin IA, sin costo).
import { Link } from 'react-router-dom'
import { useState } from 'react'
import { useApp } from '../state'
import { I } from '../components/Icons'
import { balanceOf, segmentOf } from '../lib/engine'
import { addDays, clp, todayISO } from '../lib/format'
import { BRAND } from '../brand/brand'

export default function Asistente() {
  const { db } = useApp()
  const [q, setQ] = useState<string | null>(null)
  if (!db) return null
  const t = todayISO()
  const month = t.slice(0, 7)
  const name = (id: string) => db.clients.find((c) => c.id === id)?.name ?? 'Cliente'
  const QS: Record<string, () => string> = {
    '¿Cuánto gané este mes?': () => {
      const p = db.payments.filter((x) => x.confirmedAt.slice(0, 7) === month)
      return `Llevas ${clp(p.reduce((s, x) => s + x.amount, 0))} confirmados este mes, en ${new Set(p.map((x) => x.bookingId)).size} reservas.`
    },
    '¿Quién me debe?': () => {
      const d = db.bookings.filter((b) => b.status === 'agendado').map((b) => ({ b, due: balanceOf(db, b).due })).filter((x) => x.due > 0)
      return d.length ? d.map((x) => `${name(x.b.clientId)}: ${clp(x.due)} (${x.b.date ?? 'sin fecha'})`).join('\n') : 'Nadie te debe saldo de citas agendadas.'
    },
    '¿Quién no ha pagado el abono?': () => {
      const d = db.bookings.filter((b) => b.status === 'por_abonar')
      return d.length ? d.map((b) => `${name(b.clientId)}: ${clp(b.deposit)} para ${b.date ?? 'sin fecha'}`).join('\n') : 'Todos los abonos al día.'
    },
    '¿A quién debería reactivar?': () => {
      const d = db.clients.filter((c) => segmentOf(c) === 'dormido')
      return d.length ? `Hace más de 6 meses que no vienen: ${d.map((c) => c.name).join(', ')}. Desde Clientes → Dormidos puedes mandarles una campaña.` : 'No tienes clientes dormidos 🙌'
    },
    '¿Cómo viene mi semana?': () => {
      const w = db.bookings.filter((b) => b.date && b.date >= t && b.date <= addDays(t, 6) && b.status === 'agendado')
      return `Tienes ${w.length} sesiones en los próximos 7 días, con ${clp(w.reduce((s, b) => s + balanceOf(db, b).due, 0))} por cobrar.`
    },
    '¿Quiénes son mis mejores clientes?': () =>
      [...db.clients].sort((a, b) => b.totalSpent - a.totalSpent).slice(0, 3).map((c, i) => `${i + 1}. ${c.name} · ${clp(c.totalSpent)} · ${c.sessions} sesiones`).join('\n'),
  }
  return (
    <main className="app">
      <div className="top"><Link to="/" className="btn ghost sm">{I.back} Hoy</Link></div>
      <h1>Pregúntale a {BRAND.name}</h1>
      <div className="stack" style={{ marginTop: 16 }}>
        {Object.keys(QS).map((k) => <button key={k} className={`card tap ${q === k ? 'li' : ''}`} onClick={() => setQ(k)}><b>{k}</b>{q === k && <span style={{ whiteSpace: 'pre-line' }}>{QS[k]()}</span>}</button>)}
      </div>
    </main>
  )
}
