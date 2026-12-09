import { useState } from 'react'
import { useApp } from '../state'
import { Top } from '../components/Top'
import { BookingSheet, StatusPill } from '../components/BookingSheets'
import { Ad } from '../components/Ad'
import { addDays, clp, prettyDate, todayISO } from '../lib/format'
import { balanceOf } from '../lib/engine'
import type { Booking } from '../lib/types'

export default function Agenda() {
  const { db } = useApp()
  const [edit, setEdit] = useState<Booking | null>(null)
  const [past, setPast] = useState(false)
  if (!db) return null
  const t = todayISO()
  const name = (id: string) => db.clients.find((c) => c.id === id)?.name ?? 'Cliente'
  const live = db.bookings.filter((b) => past ? (b.date && b.date < t) || ['realizado', 'cancelado', 'no_asistio'].includes(b.status) : !['realizado', 'cancelado', 'no_asistio'].includes(b.status))
  const noDate = live.filter((b) => !b.date)
  const byDay = new Map<string, Booking[]>()
  live.filter((b) => b.date).sort((a, b) => past ? b.date!.localeCompare(a.date!) : (a.date! + (a.hour ?? '')).localeCompare(b.date! + (b.hour ?? '')))
    .forEach((b) => byDay.set(b.date!, [...(byDay.get(b.date!) ?? []), b]))
  const week = Array.from({ length: 7 }, (_, i) => addDays(t, i))

  const Row = ({ b }: { b: Booking }) => (
    <button className="item" onClick={() => setEdit(b)}>
      <span className="av li" style={{ fontSize: 12 }}>{b.hour ?? '—'}</span>
      <span className="grow"><span className="t">{name(b.clientId)}</span><span className="s">{b.title} · {b.price ? clp(balanceOf(db, b).due) + ' por cobrar' : 'sin precio'}</span></span>
      <StatusPill s={b.status} />
    </button>
  )

  return (
    <main className="app">
      <Top />
      <h1>Agenda</h1>
      <div className="seg" role="group" tabIndex={0} aria-label="Filtro" style={{ margin: '14px 0' }}>
        {week.map((d) => {
          const n = db.bookings.filter((b) => b.date === d && b.status === 'agendado').length
          return <span key={d} className="pill" style={{ flexDirection: 'column', padding: '8px 12px', background: n ? 'var(--or)' : undefined, color: n ? 'var(--ink)' : undefined }}><b>{prettyDate(d).split(' ')[0]}</b><span className="tiny">{n ? `${n} ses.` : 'libre'}</span></span>
        })}
      </div>
      <div className="seg" role="group" tabIndex={0} aria-label="Filtro"><button className={!past ? 'on' : ''} onClick={() => setPast(false)}>Próximas</button><button className={past ? 'on' : ''} onClick={() => setPast(true)}>Historial</button></div>

      {!past && noDate.length > 0 && <>
        <div className="sec">Cotizaciones sin fecha</div>
        <div className="list">{noDate.map((b) => <Row key={b.id} b={b} />)}</div>
      </>}
      {[...byDay.entries()].map(([d, bs]) => (
        <div key={d} className="day" style={{ marginTop: 18 }}>
          <h3>{prettyDate(d)}</h3>
          <div className="list">{bs.map((b) => <Row key={b.id} b={b} />)}</div>
        </div>
      ))}
      {byDay.size === 0 && noDate.length === 0 && <div className="card line empty" style={{ marginTop: 18 }}>{past ? 'Aún no hay historial.' : 'Agenda libre. Las citas aparecen solas cuando se acuerdan por WhatsApp.'}</div>}
      <div style={{ marginTop: 18 }}><Ad slot="agenda-1" /></div>
      {edit && <BookingSheet booking={edit} onClose={() => setEdit(null)} />}
    </main>
  )
}
