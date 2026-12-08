import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useApp } from '../state'
import { Top } from '../components/Top'
import { Sheet } from '../components/Sheet'
import { I } from '../components/Icons'
import { BookingSheet, StatusPill } from '../components/BookingSheets'
import { campaignEligible, CAMPAIGN_MIN_DAYS, segmentOf } from '../lib/engine'
import { WA_PROMO } from '../lib/costos'
import { clp, initials, prettyDate, waLink, whenText, todayISO } from '../lib/format'
import type { Booking, Segment } from '../lib/types'
import { palabras } from '../lib/oficios'

const SEGS: { k: Segment | 'todos'; t: string }[] = [
  { k: 'todos', t: 'Todos' }, { k: 'nuevo', t: 'Nuevos' }, { k: 'activo', t: 'Activos' },
  { k: 'frecuente', t: 'Frecuentes' }, { k: 'vip', t: 'VIP' }, { k: 'dormido', t: 'Dormidos' },
]

export default function Clientes() {
  const { db } = useApp()
  const [seg, setSeg] = useState<Segment | 'todos'>('todos')
  const [q, setQ] = useState('')
  const [camp, setCamp] = useState(false)
  if (!db) return null
  const list = db.clients
    .filter((c) => seg === 'todos' || segmentOf(c) === seg)
    .filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.totalSpent - a.totalSpent)
  return (
    <main className="app">
      <Top />
      <h1>Tu grupo de clientes</h1>
      <div className="kpis" style={{ marginTop: 14 }}>
        <div className="card"><span className="small mute">Clientes</span><span className="big">{db.clients.length}</span></div>
        <div className="card li"><span className="small mute">Reciben tus avisos</span><span className="big">{db.clients.filter((c) => c.consentReminders).length}</span></div>
      </div>
      <input style={{ marginTop: 14 }} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre" aria-label="Buscar cliente" />
      <div className="seg" style={{ margin: '12px 0' }}>{SEGS.map((s) => <button key={s.k} className={seg === s.k ? 'on' : ''} onClick={() => setSeg(s.k)}>{s.t}</button>)}</div>
      <button className="btn or full" onClick={() => setCamp(true)}>Enviar aviso a {SEGS.find((s) => s.k === seg)!.t.toLowerCase()}</button>
      <div className="sec">{list.length} {list.length === 1 ? 'cliente' : 'clientes'}</div>
      {list.length === 0 ? <div className="card line empty">Nadie en este grupo.</div> : (
        <div className="list">
          {list.map((c) => (
            <Link key={c.id} to={`/clientes/${c.id}`} className="item" style={{ textDecoration: 'none' }}>
              <span className="av">{initials(c.name)}</span>
              <span className="grow"><span className="t">{c.name}</span><span className="s">{c.sessions} sesiones · {clp(c.totalSpent)} · {c.stamps}/{db.artist.stampsForReward} sellos</span></span>
              <span className="pill">{segmentOf(c)}</span>
            </Link>
          ))}
        </div>
      )}
      {camp && <CampaignSheet seg={seg} onClose={() => setCamp(false)} />}
    </main>
  )
}

function CampaignSheet({ seg, onClose }: { seg: Segment | 'todos'; onClose: () => void }) {
  const { db, run } = useApp()
  const [text, setText] = useState(seg === 'dormido' ? `¡Hace rato no te vemos! Este mes tienes 15% en tu próximo ${palabras(db?.artist.oficio).servicio} 🖤` : 'Abrí agenda para el próximo mes. ¿Te guardo un espacio? ✨')
  const [fecha, setFecha] = useState(todayISO())
  const [hora, setHora] = useState('12:00')
  const [wa, setWa] = useState(false)
  const ok = campaignEligible(db!, seg)
  const total = db!.clients.filter((c) => seg === 'todos' || segmentOf(c) === seg).length
  return (
    <Sheet onClose={onClose} label="Enviar aviso">
      <h2>Enviar aviso</h2>
      <p className="mute small">Un descuento, agenda nueva o un flash: lo escribes tú. Les llega como notificación de su tarjeta (gratis) solo a quienes aceptaron avisos y no recibieron otro en los últimos {CAMPAIGN_MIN_DAYS} días.</p>
      <div className="card li"><span className="big">{ok.length} de {total}</span><span className="small mute">lo recibirán en su tarjeta · $0</span></div>
      <label>Mensaje<textarea value={text} maxLength={160} onChange={(e) => setText(e.target.value)} style={{ minHeight: 90 }} /></label>
      <div className="kpis"><label>Día<input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} /></label><label>Hora<input type="time" value={hora} onChange={(e) => setHora(e.target.value)} /></label></div>
      <label className="row" style={{ color: 'var(--bone)', fontWeight: 600, alignItems: 'flex-start' }}><input type="checkbox" style={{ width: 22, flex: 'none' }} checked={wa} onChange={(e) => setWa(e.target.checked)} /><span>También por WhatsApp<span className="small mute" style={{ display: 'block', fontWeight: 400 }}>≈{clp(WA_PROMO)} por persona, ≈{clp(WA_PROMO * ok.length)} en total. Lo cobra Meta a la tarjeta de tu WhatsApp Business.</span></span></label>
      <button className="btn or full" disabled={!ok.length || !text.trim() || !fecha} onClick={async () => { await run((s) => s.scheduleCampaign(ok.map((c) => c.id), text.trim(), new Date(`${fecha}T${hora}:00`).toISOString(), wa), `Aviso programado para ${ok.length}`); onClose() }}>Enviar</button>
    </Sheet>
  )
}

export function ClienteDetail() {
  const { id } = useParams()
  const { db, run } = useApp()
  const [edit, setEdit] = useState<Booking | null>(null)
  if (!db) return null
  const c = db.clients.find((x) => x.id === id)
  if (!c) return <main className="app"><Link to="/clientes" className="btn ghost sm">{I.back} Volver</Link><p className="empty">No encontré este cliente.</p></main>
  const bs = db.bookings.filter((b) => b.clientId === c.id).reverse()
  const rs = db.reminders.filter((r) => r.clientId === c.id).slice(-6).reverse()
  const goal = db.artist.stampsForReward
  return (
    <main className="app">
      <div className="top"><Link to="/clientes" className="btn ghost sm">{I.back} Clientes</Link><Link to={`/chats/${c.id}`} className="btn ghost sm">Chat</Link></div>
      <div className="row"><span className="av or" style={{ width: 60, height: 60, fontSize: 20 }}>{initials(c.name)}</span><div><h1 style={{ fontSize: 26 }}>{c.name}</h1><span className="pill">{segmentOf(c)}</span></div></div>
      <div className="card or" style={{ marginTop: 16 }}>
        <div className="row between"><b>Tarjeta de sellos</b><span className="small">{c.stamps}/{goal}</span></div>
        <div className="stamps">{Array.from({ length: goal }, (_, i) => <i key={i} className={i < Math.min(c.stamps, goal) ? 'on' : ''} />)}</div>
        <span className="small mute">Premio: {db.artist.rewardText}</span>
      </div>
      <div className="kpis" style={{ marginTop: 12 }}>
        <div className="card"><span className="small mute">Gastado</span><span className="big">{clp(c.totalSpent)}</span></div>
        <div className="card"><span className="small mute">Sesiones</span><span className="big">{c.sessions}</span></div>
      </div>
      {c.phone && <a className="btn wa full" style={{ marginTop: 12 }} href={waLink(c.phone)} target="_blank" rel="noreferrer">{I.wa} Abrir en WhatsApp</a>}

      <div className="sec">Permisos</div>
      <div className="card">
        <div className="row between"><span>Recordatorios</span><span className={`pill ${c.consentReminders ? 'ok' : ''}`}>{c.consentReminders ? 'Aceptó' : 'No'}</span></div>
        <div className="row between"><span>Promociones</span><span className={`pill ${c.consentPromos ? 'ok' : ''}`}>{c.consentPromos ? 'Aceptó' : 'No'}</span></div>
        <span className="tiny mute">Los permisos los da tu cliente al guardarte desde tu QR o link. No se pueden activar por él.</span>
      </div>

      <div className="sec">{palabras(db?.artist.oficio).Servicios}</div>
      {bs.length === 0 ? <div className="card line empty">Sin reservas.</div> : <div className="list">{bs.map((b) => (
        <button key={b.id} className="item" onClick={() => setEdit(b)}>
          <span className="grow"><span className="t">{b.title}</span><span className="s">{prettyDate(b.date)} · {b.price ? clp(b.price) : 'sin precio'}</span></span>
          <StatusPill s={b.status} />
        </button>))}</div>}

      <div className="sec">Avisos que recibió</div>
      <div className="card">{rs.length === 0 ? <span className="mute small">Ninguno todavía.</span> : rs.map((r) => (
        <div key={r.id} className="small"><span className={`pill ${r.status === 'enviado' ? 'ok' : r.status === 'cancelado' || r.status === 'error' ? 'bad' : ''}`}>{r.status === 'sin_tarjeta' ? 'sin tarjeta' : r.status}</span> {whenText(r.sendAt)} · {r.text}</div>))}</div>

      <div className="sec">Notas</div>
      <textarea defaultValue={c.notes} placeholder="Alergias a cremas, referencias, lo que quieras recordar…" style={{ minHeight: 90 }}
        onBlur={(e) => e.target.value !== (c.notes ?? '') && run((s) => s.updateClient(c.id, { notes: e.target.value }), 'Nota guardada')} />
      {edit && <BookingSheet booking={edit} onClose={() => setEdit(null)} />}
    </main>
  )
}
