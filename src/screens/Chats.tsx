import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../state'
import { Top } from '../components/Top'
import { Sheet } from '../components/Sheet'
import { VerComoLeLlega } from '../components/ComoLeLlega'
import { I } from '../components/Icons'
import { initials, timeAgo } from '../lib/format'
import { parseWhatsAppExport } from '../lib/extract'

export default function Chats() {
  const { db } = useApp()
  const [paste, setPaste] = useState(false)
  if (!db) return null
  const convs = [...db.conversations].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  return (
    <main className="app">
      <Top />
      <h1>Chats</h1>
      <div className="card" style={{ marginTop: 14, background: '#0B3B2E', color: '#E9FBEF' }}>
        <div className="row">{I.wa}<b>Tú cotizas y respondes, como siempre</b></div>
        <p className="small" style={{ opacity: .8 }}>Tus chats siguen en WhatsApp Business. La IA solo lee las conversaciones para anotar cotizaciones, fechas y abonos. Nunca escribe ni responde por ti.</p>
      </div>
      <div style={{ marginTop: 12 }}><VerComoLeLlega /></div>
      <button className="btn li full" style={{ marginTop: 12 }} onClick={() => setPaste(true)}>{I.plus} Pegar un chat de WhatsApp</button>

      <div className="sec">Conversaciones</div>
      {convs.length === 0 ? <div className="card line empty">Aún no hay chats.</div> : (
        <div className="list">
          {convs.map((v) => {
            const c = db.clients.find((x) => x.id === v.clientId)
            const last = v.messages[v.messages.length - 1]
            return (
              <Link key={v.id} to={`/chats/${v.clientId}`} className="item" style={{ textDecoration: 'none' }}>
                <span className="av or">{initials(c?.name ?? '?')}</span>
                <span className="grow"><span className="t">{c?.name}</span><span className="s">{last ? (last.from === 'artist' ? 'Tú: ' : '') + last.text : '—'}</span></span>
                <span className="tiny mute">{timeAgo(v.updatedAt)}</span>
              </Link>
            )
          })}
        </div>
      )}
      {paste && <PasteSheet onClose={() => setPaste(false)} />}
    </main>
  )
}

export function PasteSheet({ onClose, clientId }: { onClose: () => void; clientId?: string }) {
  const { db, run } = useApp()
  const nav = useNavigate()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [text, setText] = useState('')
  const go = async () => {
    const msgs = parseWhatsAppExport(text, [db!.artist.name, 'yo'])
    if (!msgs.length) return
    let id = clientId
    await run(async (s) => {
      if (!id) { const r = await s.addClient(name.trim() || 'Cliente nuevo', phone || undefined); id = r.clientId }
      return s.addMessages(id!, msgs, 'pegado')
    }, 'Chat leído · revisa lo que anoté')
    onClose()
    if (id) nav(`/chats/${id}`)
  }
  return (
    <Sheet onClose={onClose} label="Pegar chat">
      <h2>Pegar un chat</h2>
      <p className="mute small">En WhatsApp: abre el chat → ⋮ → Más → Exportar chat (sin archivos) y pega el texto aquí. También sirve copiar unos mensajes. Escribe "Yo:" delante de lo que dijiste tú.</p>
      {!clientId && <div className="kpis">
        <label>Nombre<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Sofía" /></label>
        <label>WhatsApp<input inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="569…" /></label>
      </div>}
      <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={'Hola! quiero cotizar una golondrina en el antebrazo, 12 cm\nYo: Hola! sale $120.000, abono de $30.000\nPerfecto, el jueves a las 4?'} />
      <button className="btn or full" disabled={!text.trim()} onClick={go}>Leer chat</button>
    </Sheet>
  )
}
