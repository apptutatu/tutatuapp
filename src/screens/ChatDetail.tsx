import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useApp } from '../state'
import { I } from '../components/Icons'
import { BookingSheet, StatusPill } from '../components/BookingSheets'
import { PasteSheet } from './Chats'
import { balanceOf } from '../lib/engine'
import { clp, prettyDate, waLink } from '../lib/format'
import { BRAND } from '../brand/brand'

export default function ChatDetail() {
  const { clientId } = useParams()
  const { db, run, mode } = useApp()
  const [edit, setEdit] = useState(false)
  const [paste, setPaste] = useState(false)
  const [draft, setDraft] = useState('')
  const [as, setAs] = useState<'client' | 'artist'>('client')
  if (!db) return null
  const c = db.clients.find((x) => x.id === clientId)
  if (!c) return <main className="app"><Link to="/chats" className="btn ghost sm">{I.back} Volver</Link><p className="empty">No encontré este cliente.</p></main>
  const conv = db.conversations.find((v) => v.clientId === c.id)
  const ex = conv?.extracted
  const b = [...db.bookings].reverse().find((x) => x.clientId === c.id && x.status !== 'cancelado')
  const send = async () => {
    if (!draft.trim()) return
    await run((s) => s.addMessages(c.id, [{ from: as, text: draft.trim() }]), as === 'client' ? `Mensaje leído por ${BRAND.name}` : undefined)
    setDraft('')
  }
  return (
    <main className="app">
      <div className="top"><Link to="/chats" className="btn ghost sm">{I.back} Chats</Link><Link to={`/clientes/${c.id}`} className="btn ghost sm">Ficha</Link></div>

      <div className="wa-bar">{I.wa}<span style={{ flex: 1 }}>{c.name} · WhatsApp</span><span className="tiny" style={{ opacity: .7 }}>{conv?.channel === 'pegado' ? 'chat pegado' : 'conectado'}</span></div>
      <div className="wa-body">
        {conv?.messages.length ? conv.messages.map((m) => (
          <div key={m.id} className={`bub ${m.from}`}>{m.text}<time>{new Date(m.at).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}</time></div>
        )) : <p className="mute small">Sin mensajes todavía.</p>}
      </div>
      {c.phone && <a className="btn wa full" style={{ marginTop: 10 }} href={waLink(c.phone)} target="_blank" rel="noreferrer">{I.wa} Responder en WhatsApp</a>}

      {mode === 'demo' && (
        <div className="card line" style={{ marginTop: 12 }}>
          <span className="tiny mute">MODO DEMO · simula un mensaje nuevo</span>
          <div className="seg" role="group" tabIndex={0} aria-label="Filtro"><button className={as === 'client' ? 'on' : ''} onClick={() => setAs('client')}>Cliente</button><button className={as === 'artist' ? 'on' : ''} onClick={() => setAs('artist')}>Tú</button></div>
          <div className="row"><input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Ej: te transferí $25.000" /><button className="btn or sm" onClick={send}>Enviar</button></div>
        </div>
      )}
      <button className="btn ghost full" style={{ marginTop: 10 }} onClick={() => setPaste(true)}>Pegar más mensajes de este chat</button>

      <div className="sec">Lo que anoté {ex && <span className="pill" style={{ marginLeft: 6 }}>{ex.source === 'ia' ? 'IA' : 'lector básico'} · {Math.round(ex.confidence * 100)}%</span>}</div>
      {b ? (
        <button className="card tap or" onClick={() => setEdit(true)}>
          <div className="row between"><b>{b.title}</b><StatusPill s={b.status} /></div>
          <dl className="facts">
            <dt>Precio</dt><dd>{b.price ? clp(b.price) : '—'}{b.discountPct ? ` −${b.discountPct}%` : ''}</dd>
            <dt>Abono</dt><dd>{clp(b.deposit)}</dd>
            <dt>Falta</dt><dd>{clp(balanceOf(db, b).due)}</dd>
            <dt>Cuándo</dt><dd>{prettyDate(b.date)}{b.hour ? ` · ${b.hour}` : ''}</dd>
            {b.notes && <><dt>Notas</dt><dd>{b.notes}</dd></>}
          </dl>
          <span className="tiny mute">Toca para corregir o confirmar. Tú decides: nada se da por pagado sin tu confirmación.</span>
        </button>
      ) : <div className="card line empty">Todavía no hay cotización en este chat.</div>}

      {edit && b && <BookingSheet booking={b} onClose={() => setEdit(false)} />}
      {paste && <PasteSheet clientId={c.id} onClose={() => setPaste(false)} />}
    </main>
  )
}
