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
import type { Booking, Client, Segment } from '../lib/types'
import { palabras } from '../lib/oficios'

const SEGS: { k: Segment | 'todos'; t: string }[] = [
  { k: 'todos', t: 'Todos' }, { k: 'nuevo', t: 'Nuevos' }, { k: 'activo', t: 'Activos' },
  { k: 'frecuente', t: 'Frecuentes' }, { k: 'vip', t: 'VIP' }, { k: 'dormido', t: 'Dormidos' },
]

/** Sellos de la tarjeta, como en la billetera. */
export function Sellos({ n, goal }: { n: number; goal: number }) {
  return <div className="stamps" role="img" aria-label={`${Math.min(n, goal)} de ${goal} sellos`}>{Array.from({ length: goal }, (_, i) => <i key={i} className={i < Math.min(n, goal) ? 'on' : ''} />)}</div>
}
const PILA = 6 // tarjetas visibles antes de abrir la pila
const ultimaVez = (c: Client) => {
  const d = c.lastVisit ?? c.createdAt
  const dias = Math.floor((Date.now() - new Date(d).getTime()) / 86400000)
  if (!c.lastVisit && dias < 3) return 'Nuevo'
  if (dias < 30) return 'Este mes'
  const m = Math.round(dias / 30)
  return m === 1 ? 'Hace 1 mes' : `Hace ${m} meses`
}

/** Grupo vacío: invitación a compartir el QR. */
export function GrupoVacio() {
  return (
    <div className="card or" style={{ gap: 12, padding: 22 }}>
      <h2>Tu grupo está listo</h2>
      <p className="small">Aún no se une nadie. Comparte tu QR o tu link y tus clientes aparecen aquí solos, con su tarjeta.</p>
      <Link to="/perfil" className="btn ink sm" style={{ justifySelf: 'start' }}>Compartir mi QR</Link>
    </div>
  )
}

export default function Clientes() {
  const { db } = useApp()
  const [seg, setSeg] = useState<Segment | 'todos'>('todos')
  const [q, setQ] = useState('')
  const [camp, setCamp] = useState(false)
  const [abierta, setAbierta] = useState(false)
  if (!db) return null
  const list = db.clients
    .filter((c) => seg === 'todos' || segmentOf(c) === seg)
    .filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.totalSpent - a.totalSpent)
  return (
    <main className="app">
      <Top />
      <div className="row between" style={{ alignItems: 'flex-end' }}>
        <div><span className="small mute">Tu grupo</span><h1>Clientes</h1></div>
        <span className="thin" style={{ fontSize: 52 }}>{db.clients.length}</span>
      </div>
      <p className="small mute" style={{ marginTop: 6 }}>{db.clients.filter((c) => c.consentReminders).length} reciben tus avisos. Cada cliente que se une queda guardado como una tarjeta.</p>
      <input style={{ marginTop: 14 }} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre" aria-label="Buscar cliente" />
      <div className="seg" role="group" tabIndex={0} aria-label="Filtro" style={{ margin: '12px 0' }}>{SEGS.map((s) => <button key={s.k} className={seg === s.k ? 'on' : ''} onClick={() => setSeg(s.k)}>{s.t}</button>)}</div>
      <button className="btn or full" onClick={() => setCamp(true)}>Enviar aviso a {SEGS.find((s) => s.k === seg)!.t.toLowerCase()}</button>
      <div className="sec">{list.length} {list.length === 1 ? 'cliente' : 'clientes'}</div>
      {db.clients.length === 0 ? <GrupoVacio /> : list.length === 0 ? <div className="card line empty">Nadie en este grupo.</div> : (
        <>
        <div className={`wstack ${abierta ? 'abierta' : ''}`}>
          {(abierta ? list : list.slice(0, PILA)).map((c, i) => (
            <Link key={c.id} to={`/clientes/${c.id}`} className={`wc g${(i % 5) + 1}`} style={{ zIndex: i }}>
              <div className="wc-top"><span className="wc-name">{c.name}</span><span className="wc-sub">{ultimaVez(c)}</span></div>
              <div className="row between" style={{ alignItems: 'flex-end' }}>
                <span className="wc-sub">{c.sessions} {c.sessions === 1 ? palabras(db.artist.oficio).servicio : palabras(db.artist.oficio).servicios} · {clp(c.totalSpent)}</span>
                <Sellos n={c.stamps} goal={db.artist.stampsForReward} />
              </div>
            </Link>
          ))}
        </div>
        {list.length > PILA && <button className="btn ghost full" style={{ marginTop: 14 }} aria-expanded={abierta} onClick={() => setAbierta(!abierta)}>{abierta ? 'Juntar las tarjetas' : `Ver las ${list.length} tarjetas`}</button>}
        </>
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
  const nuevo = c.source === 'qr' && Date.now() - new Date(c.createdAt).getTime() < 3 * 86400000
  return (
    <main className="app">
      <div className="top"><Link to="/clientes" className="btn ghost sm">{I.back} Clientes</Link><Link to={`/chats/${c.id}`} className="btn ghost sm">Chat</Link></div>
      <div className="wc g1 big-card">
        <div className="wc-top"><span className="wc-name" style={{ fontSize: 22 }}>{c.name}</span><span className="wc-sub">{nuevo ? 'Nuevo en tu grupo' : `Desde ${new Date(c.createdAt).toLocaleDateString('es-CL', { month: 'short', year: 'numeric' })}`}</span></div>
        <div className="row" style={{ gap: 26 }}>
          <div><span className="wc-sub">{palabras(db.artist.oficio).Servicios}</span><div className="thin" style={{ fontSize: 32 }}>{c.sessions}</div></div>
          <div><span className="wc-sub">Pagó</span><div className="thin" style={{ fontSize: 32 }}>{clp(c.totalSpent)}</div></div>
        </div>
        <div className="row between" style={{ alignItems: 'flex-end' }}><span className="wc-sub">{Math.min(c.stamps, goal)} de {goal} sellos · {db.artist.rewardText}</span><Sellos n={c.stamps} goal={goal} /></div>
      </div>
      {nuevo && <div className="card" style={{ marginTop: 12, borderColor: 'var(--li)' }}><b className="small" style={{ color: 'var(--li)' }}>Su ficha se creó sola</b><span className="small mute">Se unió con tu QR. No anotas nada: cuando te escriba, la IA suma sus {palabras(db.artist.oficio).servicios} aquí.</span></div>}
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
