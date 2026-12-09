// La campanita: todo lo que pasó con tus clientes, aunque no estuvieras mirando.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../state'
import { initials, timeAgo } from '../lib/format'
import { marcarVistas, ultimaVista } from '../lib/vistos'
import type { Notice } from '../lib/types'

export default function Notificaciones() {
  const { db } = useApp()
  const [vista] = useState(ultimaVista)
  useEffect(() => { marcarVistas() }, [])
  if (!db) return null
  const ns = [...db.notices].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 40)
  const destino = (n: Notice) => {
    const a = n.action
    if (!a) return null
    if (a.kind === 'ver_cliente') return `/clientes/${a.refId}`
    if (a.kind === 'ver_chat') return `/chats/${db.conversations.find((c) => c.id === a.refId)?.clientId ?? ''}`
    return '/'
  }
  const icono = (n: Notice) => {
    const a = n.action?.kind
    if (a === 'confirmar_abono' || a === 'confirmar_pago') return <span className="av or" style={{ width: 38, height: 38, fontSize: 14 }}>$</span>
    if (a === 'ver_cliente') return <span className="av li" style={{ width: 38, height: 38, fontSize: 13 }}>{initials(n.title.split(' se ')[0].split(' dejó')[0])}</span>
    return <span className="av" style={{ width: 38, height: 38, fontSize: 13 }}>{a === 'ver_chat' ? '✎' : '•'}</span>
  }
  return (
    <main className="app">
      <div className="top"><Link to="/" className="back" aria-label="Volver">←</Link></div>
      <h1>Notificaciones</h1>
      <p className="small mute" style={{ margin: '6px 0 16px' }}>Lo que pasó con tus clientes, para que no se te escape nada.</p>
      {ns.length === 0 ? <div className="card line empty">Todavía no pasa nada. Cuando alguien se una a tu grupo o te escriba, lo verás aquí.</div> : (
        <div className="list">
          {ns.map((n) => {
            const to = destino(n)
            const body = <>
              {icono(n)}
              <span className="grow"><span className="t" style={{ fontSize: 15 }}>{n.title}</span><span className="small mute">{n.body}</span></span>
              <span className="tiny mute" style={{ whiteSpace: 'nowrap', display: 'grid', justifyItems: 'end', gap: 6 }}>{timeAgo(n.at)}{n.at > vista && <span className="dot-new" aria-label="Nueva" />}</span>
            </>
            return to ? <Link key={n.id} to={to} className="item" style={{ alignItems: 'flex-start', textDecoration: 'none', color: 'inherit' }}>{body}</Link>
              : <div key={n.id} className="item" style={{ alignItems: 'flex-start' }}>{body}</div>
          })}
        </div>
      )}
    </main>
  )
}
