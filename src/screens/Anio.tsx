// Tu año en números: lo arma la app sola con lo que anotó de los chats y lo que confirmaste.
import { Link } from 'react-router-dom'
import { useApp } from '../state'
import { I } from '../components/Icons'
import { yearStats } from '../lib/engine'
import { clp, prettyDate, todayISO } from '../lib/format'
import { palabras } from '../lib/oficios'

const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

export default function Anio() {
  const { db } = useApp()
  const p = palabras(db?.artist.oficio)
  if (!db) return null
  const st = yearStats(db)
  const max = Math.max(1, ...st.months.map((m) => m.income))
  const thisMonth = new Date().getMonth()
  const name = (id: string) => db.clients.find((c) => c.id === id)?.name ?? 'Cliente'
  const next = db.bookings.filter((b) => b.status === 'agendado' && b.date && b.date >= todayISO()).sort((a, b) => (a.date! + (a.hour ?? '')).localeCompare(b.date! + (b.hour ?? ''))).slice(0, 5)
  const top = [...db.clients].sort((a, b) => b.totalSpent - a.totalSpent).slice(0, 3)
  return (
    <main className="app">
      <div className="top"><Link to="/" className="btn ghost sm">{I.back} Hoy</Link></div>
      <h1>Tu {st.year}</h1>
      <p className="mute" style={{ marginTop: 6 }}>Se arma solo con lo que anotó la app de tus chats y los pagos que confirmaste.</p>

      <div className="kpis" style={{ marginTop: 16 }}>
        <div className="card li"><span className="small mute">Ingresos del año</span><span className="big">{clp(st.income)}</span></div>
        <div className="card"><span className="small mute">{p.Servicios} hechos</span><span className="big">{st.sessions}</span></div>
        <div className="card"><span className="small mute">Ticket promedio</span><span className="big">{clp(st.avg)}</span></div>
        <div className="card"><span className="small mute">Clientes que volvieron</span><span className="big">{st.returning}</span></div>
      </div>

      <div className="sec">Ingresos por mes</div>
      <div className="card" role="img" aria-label={`Ingresos por mes de ${st.year}`}>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 160 }}>
          {st.months.map((m, i) => (
            <div key={i} title={`${MES[i]}: ${clp(m.income)}`} style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%' }}>
              <div style={{ height: `${Math.round((m.income / max) * 100)}%`, minHeight: m.income ? 4 : 0, background: i === thisMonth ? 'var(--or)' : 'var(--li)', borderRadius: '6px 6px 2px 2px' }} />
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 6 }}>{MES.map((m) => <span key={m} className="tiny mute" style={{ flex: 1, textAlign: 'center' }}>{m}</span>)}</div>
        <span className="small mute">En naranjo, el mes actual. Mejor mes: {MES[st.months.findIndex((m) => m.income === max)]} ({clp(max)}).</span>
      </div>

      <div className="sec">Lo que viene en tu agenda</div>
      {next.length === 0 ? <div className="card line empty">No hay citas agendadas.</div> : (
        <div className="list">{next.map((b) => (
          <Link key={b.id} to={`/clientes/${b.clientId}`} className="item" style={{ textDecoration: 'none' }}>
            <span className="grow"><span className="t">{name(b.clientId)}</span><span className="s">{b.title}</span></span>
            <span className="pill">{prettyDate(b.date)}{b.hour ? ` · ${b.hour}` : ''}</span>
          </Link>))}</div>
      )}

      <div className="sec">Tus clientes que más vuelven</div>
      <div className="list">{top.map((c) => (
        <Link key={c.id} to={`/clientes/${c.id}`} className="item" style={{ textDecoration: 'none' }}>
          <span className="grow"><span className="t">{c.name}</span><span className="s">{c.sessions} {p.servicios} · {clp(c.totalSpent)}</span></span>
        </Link>))}</div>
    </main>
  )
}
