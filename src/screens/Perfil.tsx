import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { useApp } from '../state'
import { Top } from '../components/Top'
import { supabase, PUBLIC_URL } from '../lib/supabase'
import { clp } from '../lib/format'
import type { Plan } from '../lib/types'
import { AutoMessagesSettings } from '../components/AutoMessages'
import { WalletCard } from '../components/WalletCard'
import { autoOf } from '../lib/engine'
import { BRAND, isMimo } from '../brand/brand'
import { OFICIOS, OFICIOS_MIMO, type Oficio } from '../lib/oficios'
import { setDemoSesion } from '../data/demoSesion'

const PROVEEDOR: Record<string, string> = { google: 'Google', apple: 'Apple', email: 'tu correo' }

const PLANS: { k: Plan; name: string; price: string; items: string[] }[] = [
  { k: 'free', name: 'Gratis', price: '$0', items: ['Hasta 30 clientes', 'Lector básico de chats', 'Con anuncios'] },
  { k: 'ink', name: isMimo ? 'Plus' : 'Ink', price: '$6.990/mes', items: ['Clientes ilimitados', 'IA lee tus chats', 'Sin anuncios', 'Wallet con sellos'] },
  { k: 'pro', name: 'Pro', price: '$14.990/mes', items: [isMimo ? 'Todo Plus' : 'Todo Ink', 'Campañas', 'Varias personas en tu equipo', 'Reportes'] },
]

export default function Perfil() {
  const { db, run, mode } = useApp()
  const [qr, setQr] = useState('')
  const [cuenta, setCuenta] = useState('')
  useEffect(() => {
    supabase?.auth.getUser().then(({ data }) => {
      const u = data.user
      if (u) setCuenta(`${u.email ?? ''} · entraste con ${PROVEEDOR[u.app_metadata?.provider ?? 'email'] ?? 'tu correo'}`)
    })
  }, [])
  const [f, setF] = useState(() => db ? { ...db.artist } : null)
  const link = db ? `${PUBLIC_URL}/t/${db.artist.slug}` : ''
  useEffect(() => { if (link) QRCode.toDataURL(link, { margin: 1, width: 480, color: { dark: '#141217', light: '#F4F1EA' } }).then(setQr) }, [link])
  useEffect(() => { if (db && !f) setF({ ...db.artist }) }, [db, f])
  if (!db || !f) return null
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF({ ...f, [k]: ['depositDefault', 'stampsForReward'].includes(k) ? Number(e.target.value.replace(/\D/g, '')) || 0 : e.target.value })
  const share = async () => {
    if (navigator.share) await navigator.share({ title: `${db.artist.studio} en ${BRAND.name}`, url: link }).catch(() => {})
    else { await navigator.clipboard?.writeText(link); run(async (s) => s.load(), 'Link copiado') }
  }
  return (
    <main className="app">
      <Top />
      <h1>Tu perfil</h1>

      <div className="sec">Tu QR y tu link</div>
      <div className="card bone">
        <p className="small mute">Ponlo en tu bio de Instagram y donde atiendes. Quien lo escanea o entra al link se une a tu grupo y recibe tus avisos, sin descargar nada.</p>
        <div className="qr">{qr && <img src={qr} alt={`Código QR de ${link}`} />}</div>
        <b style={{ wordBreak: 'break-all' }}>{link}</b>
        <div className="btns">
          <button className="btn ink sm" onClick={share}>Compartir link</button>
          <a className="btn ink sm" href={qr} download={`${BRAND.id}-qr-${db.artist.slug}.png`}>Descargar QR</a>
          <a className="btn ink sm" href={`${import.meta.env.BASE_URL}t/${db.artist.slug}`} target="_blank" rel="noreferrer">Ver como cliente</a>
        </div>
      </div>

      <div className="sec">La tarjeta de tus clientes</div>
      <div className="card" style={{ gap: 14 }}>
        <p className="small mute">Al unirse a tu grupo, tu cliente guarda esta tarjeta en Google Wallet. Ahí ve sus sellos, te escribe por WhatsApp con un toque y le llegan tus avisos como notificación, gratis.</p>
        <WalletCard studio={db.artist.studio || db.artist.name} clientName="Camila R." stamps={2} goal={db.artist.stampsForReward} reward={db.artist.rewardText}
          link={link} aviso={autoOf(db).avisos.find((x) => x.on && x.texto.trim())?.texto} />
      </div>

      <div className="sec">Tus avisos para clientes</div>
      <AutoMessagesSettings />

      <div className="sec">Datos</div>
      <div className="stack">
        {isMimo && (
          <label>Tu oficio
            <select value={db.artist.oficio ?? 'barberia'} onChange={(e) => {
              const o = e.target.value as Oficio
              if (mode === 'demo') run(async (s) => { const d = await s.reset!(o); setF({ ...d.artist }); return d }, `Demo de ${OFICIOS[o].p.oficio}`)
              else run((s) => s.updateArtist({ oficio: o }), 'Oficio guardado')
            }}>
              {OFICIOS_MIMO.map((o) => <option key={o} value={o}>{OFICIOS[o].p.oficio}</option>)}
            </select>
            {mode === 'demo' && <span className="tiny mute">En la demo, cambiar de oficio carga sus datos de ejemplo.</span>}
          </label>
        )}
        <div className="kpis">
          <label>Tu nombre<input value={f.name} onChange={set('name')} /></label>
          <label>Nombre artístico<input value={f.studio} onChange={set('studio')} /></label>
          <label>Ciudad<input value={f.city} onChange={set('city')} /></label>
          <label>Instagram<input value={f.instagram ?? ''} onChange={set('instagram')} /></label>
          <label>WhatsApp (569…)<input inputMode="tel" value={f.whatsapp} onChange={set('whatsapp')} /></label>
          <label>Tu link (…/t/tu-nombre)<input value={f.slug} onChange={(e) => setF({ ...f, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })} /></label>
          <label>Abono por defecto<input inputMode="numeric" value={f.depositDefault} onChange={set('depositDefault')} /></label>
          <label>Sellos para premio<input inputMode="numeric" value={f.stampsForReward} onChange={set('stampsForReward')} /></label>
        </div>
        <label>Premio<input value={f.rewardText} onChange={set('rewardText')} /></label>
        <label>Bio<textarea value={f.bio ?? ''} onChange={set('bio')} style={{ minHeight: 80 }} /></label>
        <button className="btn or full" onClick={() => { const { plan: _plan, id: _id, auto: _auto, oficio: _of, ...rest } = f; void _plan; void _id; void _auto; void _of; run((s) => s.updateArtist(rest), 'Perfil guardado') }}>Guardar</button>
        <span className="tiny mute">Abono por defecto: {clp(f.depositDefault)}</span>
      </div>

      <div className="sec" id="planes">Plan</div>
      <div className="stack">
        {PLANS.map((p) => (
          <div key={p.k} className={`card ${db.artist.plan === p.k ? 'li' : ''}`}>
            <div className="row between"><h3>{p.name}</h3><b>{p.price}</b></div>
            <span className="small mute">{p.items.join(' · ')}</span>
            {db.artist.plan === p.k ? <span className="pill" style={{ justifySelf: 'start' }}>Tu plan</span>
              : mode === 'demo'
                ? <button className="btn ghost sm" style={{ justifySelf: 'start' }} onClick={() => run((s) => s.updateArtist({ plan: p.k }), `Plan ${p.name} (demo)`)}>Probar en demo</button>
                : <span className="tiny mute">Pagos con Flow: próximamente</span>}
          </div>
        ))}
      </div>

      <div className="sec">Cuenta</div>
      {cuenta && <p className="small mute" style={{ marginBottom: 10 }}>{cuenta}</p>}
      <div className="btns">
        {mode === 'demo' && <button className="btn ghost sm" onClick={() => run(async (s) => { const d = await s.reset!(); setF({ ...d.artist }); return d }, 'Datos de ejemplo restaurados')}>Reiniciar demo</button>}
        <button className="btn ghost sm" onClick={async () => { if (supabase) await supabase.auth.signOut(); else setDemoSesion('fuera'); location.href = import.meta.env.BASE_URL }}>Cerrar sesión</button>
      </div>
    </main>
  )
}
