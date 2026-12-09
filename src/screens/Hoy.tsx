import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../state'
import { Top } from '../components/Top'
import { ConfirmSheet, BookingSheet, StatusPill } from '../components/BookingSheets'
import { Ad } from '../components/Ad'
import { summary, balanceOf } from '../lib/engine'
import { BRAND } from '../brand/brand'
import { palabras } from '../lib/oficios'
import { addDays, clp, dayOf, timeAgo, todayISO, whenText } from '../lib/format'
import type { Booking, Notice } from '../lib/types'
import { sinLeer } from '../lib/vistos'
import { GrupoVacio } from './Clientes'
import { AvisoPago } from './Suscripcion'

export default function Hoy() {
  const { db } = useApp()
  const p = palabras(db?.artist.oficio)
  const [range, setRange] = useState<'dia' | 'semana'>('dia')
  const [confirm, setConfirm] = useState<{ b: Booking; kind: 'abono' | 'pago'; notice?: string } | null>(null)
  const [edit, setEdit] = useState<Booking | null>(null)
  if (!db) return null
  const t = todayISO()
  const from = range === 'dia' ? t : addDays(t, -6)
  const to = range === 'dia' ? t : addDays(t, 7)
  const sm = summary(db, from, to)
  const todays = db.bookings.filter((b) => b.date === t && b.status === 'agendado').sort((a, b) => (a.hour ?? '').localeCompare(b.hour ?? ''))
  const name = (id: string) => db.clients.find((c) => c.id === id)?.name ?? 'Cliente'
  const nuevas = sinLeer(db.notices)
  const autos = db.reminders.filter((r) => r.status === 'enviado' || (r.status === 'programado' && dayOf(r.sendAt) <= t)).slice(-4).reverse()

  const act = (n: Notice) => {
    if (!n.action) return
    const b = db.bookings.find((x) => x.id === n.action!.refId)
    if (b && n.action.kind === 'confirmar_abono') setConfirm({ b, kind: 'abono', notice: n.id })
    if (b && n.action.kind === 'confirmar_pago') setConfirm({ b, kind: 'pago', notice: n.id })
  }

  return (
    <main className="app">
      <Top right={<>
        <Link to="/asistente" className="bell" aria-label="Asistente">✦</Link>
        <Link to="/notificaciones" className="bell" aria-label={nuevas ? `Notificaciones, ${nuevas} nuevas` : 'Notificaciones'}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" /></svg>
          {nuevas > 0 && <span className="dot" />}
        </Link>
      </>} />
      <p className="small mute">{new Date().toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (c) => c.toUpperCase())}</p>
      <h1>Hola, {db.artist.name}</h1>
      <AvisoPago />
      {db.clients.length === 0 && <>
        <div style={{ marginTop: 18 }}><GrupoVacio /></div>
        <div className="sec">Para partir</div>
        <div className="list">
          <Link to="/perfil" className="item" style={{ textDecoration: 'none' }}><span className="av li" style={{ width: 32, height: 32, fontSize: 13 }}>✓</span><span className="grow"><span className="t">Crea tu cuenta y tu link</span><span className="s">Listo</span></span></Link>
          <Link to="/whatsapp" className="item" style={{ textDecoration: 'none' }}><span className="av" style={{ width: 32, height: 32, fontSize: 13 }}>2</span><span className="grow"><span className="t">Conecta tu WhatsApp Business</span><span className="s">Para que la IA arme las fichas</span></span></Link>
          <Link to="/perfil" className="item" style={{ textDecoration: 'none' }}><span className="av" style={{ width: 32, height: 32, fontSize: 13 }}>3</span><span className="grow"><span className="t">Manda tu link a quienes ya {p.hice.replace(/é$/, 'aste').replace(/í$/, 'iste')}</span><span className="s">Con un mensaje que escribes tú</span></span></Link>
          <Link to="/perfil#avisos" className="item" style={{ textDecoration: 'none' }}><span className="av" style={{ width: 32, height: 32, fontSize: 13 }}>4</span><span className="grow"><span className="t">Revisa tus avisos</span><span className="s">Los escribes tú</span></span></Link>
        </div>
      </>}

      {sm.notices.length > 0 && <>
        <div className="sec">Necesita tu toque</div>
        <div className="stack">
          {sm.notices.map((n) => n.action?.kind === 'ver_chat' || n.action?.kind === 'ver_cliente'
            ? <Link key={n.id} to={n.action.kind === 'ver_cliente' ? `/clientes/${n.action.refId}` : `/chats/${db.conversations.find((c) => c.id === n.action!.refId)?.clientId ?? ''}`} className="card tap" style={{ textDecoration: 'none' }}>
                <div className="row between"><b>{n.title}</b><span className="tiny mute">{timeAgo(n.at)}</span></div>
                <p className="small mute">{n.body}</p>
              </Link>
            : <button key={n.id} className={`card tap ${n.action ? 'or' : ''}`} onClick={() => act(n)}>
                <div className="row between"><b>{n.title}</b><span className="tiny mute">{timeAgo(n.at)}</span></div>
                <p className="small mute">{n.body}</p>
                {n.action && <span className="btn ink sm" style={{ justifySelf: 'start' }}>Confirmar con un toque</span>}
              </button>)}
        </div>
      </>}

      <div className="sec">{p.hoy}</div>
      {todays.length === 0 ? <div className="card line empty">Nada agendado para hoy.</div> : (
        <div className="stack">
          {todays.map((b) => (
            <div key={b.id} className="card">
              <div className="row between"><b>{b.hour ?? '—'} · {name(b.clientId)}</b><StatusPill s={b.status} /></div>
              <span className="mute small">{b.title} · falta {clp(balanceOf(db, b).due)}</span>
              <div className="btns">
                <button className="btn or sm" onClick={() => setConfirm({ b, kind: 'pago' })}>Recibí el pago y {p.hice}</button>
                <button className="btn ghost sm" onClick={() => setEdit(b)}>Editar</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="row between" style={{ marginTop: 26, marginBottom: 10 }}>
        <div className="sec" style={{ margin: 0 }}>Resumen</div>
        <div className="seg" role="group" tabIndex={0} aria-label="Filtro">
          <button className={range === 'dia' ? 'on' : ''} onClick={() => setRange('dia')}>Hoy</button>
          <button className={range === 'semana' ? 'on' : ''} onClick={() => setRange('semana')}>Semana</button>
        </div>
      </div>
      <div className="kpis">
        <div className="card li"><span className="small mute">Ingresos confirmados</span><span className="big">{clp(sm.income)}</span></div>
        <div className="card"><span className="small mute">Por cobrar en agenda</span><span className="big">{clp(sm.due)}</span></div>
        <div className="card"><span className="small mute">Sesiones</span><span className="big">{sm.sessions.length}</span></div>
        <div className="card"><span className="small mute">Esperando abono</span><span className="big">{sm.pendingDeposits.length}</span></div>
      </div>

      <Link to="/anio" className="card tap li" style={{ textDecoration: 'none', marginTop: 12 }}>
        <b>Tu año en números →</b><span className="small mute">Agenda, ingresos por mes y clientes que volvieron.</span>
      </Link>

      <div className="sec">Avisos que salieron solos</div>
      <div className="card">
        {autos.length === 0 ? <p className="mute small">Cuando confirmes abonos y sesiones, aquí verás lo que {BRAND.name} envió solo.</p> :
          autos.map((r) => (
            <div key={r.id} className="row" style={{ alignItems: 'flex-start' }}>
              <span className="pill li">{r.channel === 'ambos' ? 'Tarjeta + WhatsApp' : r.channel === 'wallet' ? 'Tarjeta' : 'WhatsApp'}</span>
              <span className="small"><b>{name(r.clientId)}:</b> {r.text} <span className="mute">· {whenText(r.sendAt)}</span></span>
            </div>
          ))}
      </div>

      <Ad slot="hoy-1" />

      {confirm && <ConfirmSheet booking={confirm.b} kind={confirm.kind} noticeId={confirm.notice} onClose={() => setConfirm(null)} />}
      {edit && <BookingSheet booking={edit} onClose={() => setEdit(null)} />}
    </main>
  )
}
