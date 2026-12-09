// WhatsApp, planes y pago, cuenta y privacidad, eliminar cuenta y ayuda.
// En la demo, conectar WhatsApp y pagar se simulan: no se conecta ni se cobra nada.
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../state'
import { supabase } from '../lib/supabase'
import { BRAND, isMimo } from '../brand/brand'
import { palabras } from '../lib/oficios'
import { clp } from '../lib/format'
import { setDemoSesion } from '../data/demoSesion'
import type { Plan } from '../lib/types'

const Volver = ({ to = '/perfil' }: { to?: string }) => <div className="top"><Link to={to} className="back" aria-label="Volver">←</Link></div>
const Sec = ({ children }: { children: React.ReactNode }) => <div className="sec">{children}</div>

/* ---------- WhatsApp ---------- */
export function WhatsApp() {
  const { db, run, mode } = useApp()
  const [conectando, setConectando] = useState(false)
  if (!db) return null
  const a = db.artist
  const conectar = () => {
    setConectando(true)
    setTimeout(() => { run((s) => s.updateArtist({ waConectado: true }), 'WhatsApp conectado (demo)'); setConectando(false) }, 1400)
  }
  if (a.waConectado) return (
    <main className="app">
      <Volver />
      <h1>Tu WhatsApp</h1>
      <div className="card li" style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 16 }}>
        <span className="av" style={{ background: 'var(--ink)', color: 'var(--li)', border: 0 }}>✓</span>
        <span><b>Conectado</b><br /><span className="small mute">+{a.whatsapp} · {BRAND.name} lee tus chats para anotar</span></span>
      </div>
      <div className="kpis" style={{ marginTop: 12 }}>
        <div className="card"><span className="small mute">Chats leídos</span><span className="big">{db.conversations.length}</span></div>
        <div className="card"><span className="small mute">Fichas creadas</span><span className="big">{db.clients.length}</span></div>
      </div>
      <Sec>Si algo falla</Sec>
      <div className="card" style={{ borderColor: 'var(--bad)' }}>
        <b className="small" style={{ color: 'var(--bad)' }}>Si aparece «Desconectado»</b>
        <span className="small mute">Pasa si cambiaste de número o cerraste sesión en Meta. Tus fichas quedan guardadas: solo vuelve a conectar.</span>
      </div>
      <div className="stack" style={{ marginTop: 16 }}>
        <button className="btn ghost full" onClick={() => run((s) => s.updateArtist({ waConectado: false }), 'WhatsApp desconectado')}>Desconectar WhatsApp</button>
        <Link to="/ayuda" className="btn ghost full" style={{ border: 0, background: 'none' }}>¿Necesitas ayuda?</Link>
      </div>
    </main>
  )
  return (
    <main className="app">
      <Volver />
      <div className="av" style={{ width: 64, height: 64, borderRadius: 20, background: '#25D366', color: '#06210F', border: 0, fontSize: 20 }}>WA</div>
      <h1 style={{ marginTop: 14 }}>Conecta tu WhatsApp Business</h1>
      <p className="small mute" style={{ margin: '8px 0 16px' }}>Sigues respondiendo desde tu celular como siempre. {BRAND.name} solo lee para anotar.</p>
      <div className="list">
        {[['Entra con tu cuenta de Facebook o Meta', 'La misma de tu Instagram profesional'], ['Elige tu número de WhatsApp Business', a.whatsapp ? `+${a.whatsapp}` : 'El que usas para cotizar'], ['Confirma con el código que te llega', '6 números por SMS']].map(([t, s], i) => (
          <div key={t} className="item"><span className={`av ${i === 0 ? 'li' : ''}`} style={{ width: 32, height: 32, fontSize: 13 }}>{i + 1}</span><span className="grow"><span className="t">{t}</span><span className="s">{s}</span></span></div>
        ))}
      </div>
      <div className="note" style={{ marginTop: 14 }}>La IA nunca responde ni escribe por ti. Solo lee para armar fichas y avisarte de abonos y cotizaciones.</div>
      <button className="btn wa full" style={{ marginTop: 16 }} disabled={conectando || mode !== 'demo'} onClick={conectar}>{conectando ? 'Conectando…' : 'Conectar con Meta'}</button>
      <p className="tiny mute" style={{ textAlign: 'center', marginTop: 8 }}>{mode === 'demo' ? 'En la demo no se conecta nada de verdad.' : 'La conexión con Meta la activamos contigo cuando abramos la app.'}</p>
    </main>
  )
}

/* ---------- Planes y pago ---------- */
const PLANES: { k: Plan; nombre: string; precio: number; texto: string }[] = [
  { k: 'free', nombre: 'Free', precio: 0, texto: 'Tu QR, 20 tarjetas y anuncios de productos del rubro dentro de la app.' },
  { k: 'ink', nombre: isMimo ? 'Plus' : 'Ink', precio: 6990, texto: 'Sin anuncios, 200 tarjetas, sellos, avisos automáticos y resumen diario.' },
  { k: 'pro', nombre: 'Pro', precio: 14990, texto: `Todo ${isMimo ? 'Plus' : 'Ink'}, más la IA que lee tus chats y el asistente.` },
]
export const nombrePlan = (k: Plan) => PLANES.find((p) => p.k === k)!.nombre

export function Planes() {
  const { db } = useApp()
  if (!db) return null
  return (
    <main className="app">
      <Volver />
      <h1>Elige tu plan</h1>
      <p className="small mute" style={{ margin: '8px 0 16px' }}>Precios con IVA. Tus clientes nunca pagan y cancelas cuando quieras.</p>
      <div className="stack">
        {PLANES.map((p) => (
          <div key={p.k} className="card" style={p.k === 'pro' ? { borderColor: 'var(--or)', borderWidth: 2 } : undefined}>
            <div className="row between"><h3>{p.nombre}</h3><b>{p.precio ? <>{clp(p.precio)}<span className="tiny mute"> /mes</span></> : '$0'}</b></div>
            <span className="small mute">{p.texto}</span>
            {db.artist.plan === p.k ? <span className="pill" style={{ justifySelf: 'start' }}>Tu plan</span>
              : p.k === 'free' ? null
              : <Link to={`/pagar/${p.k}`} className={`btn sm ${p.k === 'pro' ? 'or' : ''}`} style={{ justifySelf: 'start' }}>Elegir {p.nombre}</Link>}
          </div>
        ))}
      </div>
      <div className="note" style={{ marginTop: 14 }}>Primeros 30 fundadores: 3 meses de Pro gratis cuando salga.</div>
    </main>
  )
}

export function Pagar() {
  const { plan = 'pro' } = useParams()
  const { run, mode } = useApp()
  const nav = useNavigate()
  const [metodo, setMetodo] = useState<'tarjeta' | 'transferencia'>('tarjeta')
  const [pagando, setPagando] = useState(false)
  const p = PLANES.find((x) => x.k === plan) ?? PLANES[2]
  const iva = Math.round(p.precio - p.precio / 1.19)
  const pagar = () => {
    setPagando(true)
    setTimeout(async () => { await run((s) => s.updateArtist({ plan: p.k })); nav(`/pago-listo/${p.k}?m=${metodo}`, { replace: true }) }, 1200)
  }
  return (
    <main className="app">
      <div className="top"><Link to="/planes" className="back" aria-label="Volver">←</Link><span className="badge demo">Pago de prueba</span></div>
      <h1>Pasar a {p.nombre}</h1>
      <div className="card" style={{ marginTop: 16 }}>
        <div className="row between"><span className="small">Plan {p.nombre} mensual</span><b className="small">{clp(p.precio)}</b></div>
        <div className="row between"><span className="tiny mute">Incluye IVA</span><span className="tiny mute">{clp(iva)}</span></div>
        <div style={{ height: 1, background: 'var(--line)' }} />
        <div className="row between"><b>Total hoy</b><b className="thin" style={{ fontSize: 24 }}>{clp(p.precio)}</b></div>
        <span className="tiny mute">Se renueva cada mes. Cancelas cuando quieras desde tu perfil.</span>
      </div>
      <Sec>Cómo quieres pagar</Sec>
      <div className="list">
        {([['tarjeta', 'Tarjeta de crédito o débito', 'Se renueva sola cada mes'], ['transferencia', 'Transferencia bancaria', 'Te recordamos pagar cada mes']] as const).map(([k, t, s]) => (
          <label key={k} className="item" style={{ cursor: 'pointer' }}>
            <input type="radio" name="metodo" checked={metodo === k} onChange={() => setMetodo(k)} style={{ width: 22, height: 22, flex: 'none', accentColor: 'var(--or)', padding: 0 }} />
            <span className="grow"><span className="t">{t}</span><span className="s">{s}</span></span>
          </label>
        ))}
      </div>
      <p className="small mute" style={{ marginTop: 12 }}>Los datos de tu tarjeta los pide Flow en su propia página segura. {BRAND.name} nunca los ve ni los guarda.</p>
      <div className="note" style={{ marginTop: 14 }}>{mode === 'demo' ? 'Demo: el botón simula el pago. No se cobra nada.' : 'Por ahora el pago es de prueba: no se cobra nada.'}</div>
      <button className="btn or full" style={{ marginTop: 14 }} disabled={pagando} onClick={pagar}>{pagando ? 'Procesando…' : `Pagar ${clp(p.precio)}`}</button>
    </main>
  )
}

export function PagoListo() {
  const { plan = 'pro' } = useParams()
  const metodo = new URLSearchParams(location.search).get('m')
  const p = PLANES.find((x) => x.k === plan) ?? PLANES[2]
  const prox = new Date(); prox.setMonth(prox.getMonth() + 1)
  const [correo, setCorreo] = useState('')
  useEffect(() => { supabase?.auth.getUser().then(({ data }) => setCorreo(data.user?.email ?? '')) }, [])
  return (
    <main className="app" style={{ display: 'grid', alignContent: 'center', gap: 18, minHeight: '100%', textAlign: 'center', justifyItems: 'center' }}>
      <div style={{ width: 96, height: 96, borderRadius: '50%', background: 'var(--li)', color: 'var(--ink)', display: 'grid', placeItems: 'center' }}>
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
      </div>
      <h1>¡Ya eres {p.nombre}!</h1>
      <p className="mute">{p.k === 'pro' ? 'La IA ya está leyendo tus chats y el asistente está activo.' : 'Ya no ves anuncios y tus avisos salen solos.'}</p>
      <div className="list" style={{ width: '100%', textAlign: 'left' }}>
        <div className="item"><span className="grow"><span className="s">Pagaste</span><span className="t">{clp(p.precio)} · {metodo === 'transferencia' ? 'transferencia' : 'tarjeta'}</span></span></div>
        <div className="item"><span className="grow"><span className="s">Próximo cobro</span><span className="t">{prox.toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' })}</span></span></div>
        <div className="item"><span className="grow"><span className="s">Boleta</span><span className="t">{correo ? `Enviada a ${correo}` : 'Te llega al correo de tu cuenta'}</span></span></div>
      </div>
      <p className="tiny mute">Pago de prueba: no se cobró nada.</p>
      <Link to="/" className="btn or full">Ir a mi día</Link>
    </main>
  )
}

/* ---------- Cuenta y privacidad ---------- */
const PROVEEDOR: Record<string, string> = { google: 'Google', apple: 'Apple', email: 'tu correo' }
function descargar(nombre: string, datos: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' }))
  const a = document.createElement('a'); a.href = url; a.download = nombre; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export function Cuenta() {
  const { db, toast, mode } = useApp()
  const [u, setU] = useState<{ email?: string; prov: string } | null>(null)
  const [clave, setClave] = useState(false)
  const [nueva, setNueva] = useState('')
  useEffect(() => { supabase?.auth.getUser().then(({ data }) => data.user && setU({ email: data.user.email, prov: data.user.app_metadata?.provider ?? 'email' })) }, [])
  if (!db) return null
  const guardarClave = async () => {
    if (mode === 'demo') { toast('Contraseña cambiada (demo)'); setClave(false); return }
    const { error } = await supabase!.auth.updateUser({ password: nueva })
    toast(error ? 'No se pudo cambiar: ' + error.message : 'Contraseña cambiada'); if (!error) { setClave(false); setNueva('') }
  }
  return (
    <main className="app">
      <Volver />
      <h1>Cuenta y privacidad</h1>
      <Sec>Tu cuenta</Sec>
      <div className="list">
        <div className="item"><span className="grow"><span className="s">Entras con</span><span className="t">{u ? `${PROVEEDOR[u.prov] ?? 'tu correo'} · ${u.email ?? ''}` : 'Demo · sin cuenta real'}</span></span></div>
        {(!u || u.prov === 'email') && <button className="item" onClick={() => setClave(!clave)}><span className="grow"><span className="t">Cambiar contraseña</span><span className="s">Mínimo 8 caracteres</span></span><span className="mute">›</span></button>}
        <Link to="/planes" className="item" style={{ textDecoration: 'none' }}><span className="grow"><span className="t">Plan y pagos</span><span className="s">Plan {nombrePlan(db.artist.plan)}</span></span><span className="mute">›</span></Link>
      </div>
      {clave && <div className="card" style={{ marginTop: 12 }}>
        <label>Nueva contraseña<input type="password" autoComplete="new-password" value={nueva} onChange={(e) => setNueva(e.target.value)} /></label>
        <button className="btn or sm" style={{ justifySelf: 'start' }} disabled={nueva.length < 8} onClick={guardarClave}>Guardar</button>
      </div>}
      <Sec>Privacidad</Sec>
      <div className="list">
        <button className="item" onClick={() => { descargar(`${BRAND.id}-mis-datos.json`, { exportado: new Date().toISOString(), ...db }); toast('Descargando tus datos') }}><span className="grow"><span className="t">Descargar mis datos</span><span className="s">Tus clientes, fichas y avisos en un archivo</span></span><span className="mute">›</span></button>
        <button className="item" onClick={() => toast('La política de privacidad se publica antes del lanzamiento')}><span className="grow"><span className="t">Política de privacidad</span></span><span className="mute">›</span></button>
        <button className="item" onClick={() => toast('Los términos se publican antes del lanzamiento')}><span className="grow"><span className="t">Términos y condiciones</span></span><span className="mute">›</span></button>
      </div>
      <Link to="/eliminar-cuenta" className="btn ghost full" style={{ marginTop: 24, color: 'var(--bad)', borderColor: 'color-mix(in srgb, var(--bad) 40%, transparent)' }}>Eliminar mi cuenta</Link>
    </main>
  )
}

export function EliminarCuenta() {
  const { db, run, mode, toast } = useApp()
  const [txt, setTxt] = useState('')
  const [borrando, setBorrando] = useState(false)
  if (!db) return null
  const p = palabras(db.artist.oficio)
  const eliminar = async () => {
    setBorrando(true)
    if (mode === 'demo') {
      await run(async (s) => s.reset!())
      setDemoSesion('fuera')
    } else {
      const { data: u } = await supabase!.auth.getUser()
      const { error } = await supabase!.from('artists').delete().eq('owner', u.user!.id)
      if (error) { toast('No se pudo eliminar: ' + error.message); setBorrando(false); return }
      await supabase!.auth.signOut()
    }
    location.href = import.meta.env.BASE_URL
  }
  return (
    <main className="app">
      <Volver to="/cuenta" />
      <h1>¿Eliminar tu cuenta?</h1>
      <p className="mute" style={{ margin: '8px 0 14px' }}>Esto no se puede deshacer. Se borra todo:</p>
      <div className="list">
        <div className="item"><span className="grow"><span className="t">Tus {db.clients.length} clientes y sus fichas</span></span></div>
        <div className="item"><span className="grow"><span className="t">Tus avisos y tu historial de {p.servicios}</span></span></div>
        <div className="item"><span className="grow"><span className="t">Tu link y tu QR dejan de funcionar</span><span className="s">Las tarjetas de tus clientes quedan sin avisos</span></span></div>
      </div>
      <div className="card" style={{ marginTop: 12 }}>
        <b className="small">Antes, descarga tus datos</b>
        <span className="small mute">Te quedas con un archivo con tus clientes y fichas.</span>
        <button className="btn ghost sm" style={{ justifySelf: 'start' }} onClick={() => descargar(`${BRAND.id}-mis-datos.json`, db)}>Descargar mis datos</button>
      </div>
      <p className="small mute" style={{ marginTop: 12 }}>Si tienes un plan pagado, se cancela y no se cobra más.</p>
      <label style={{ marginTop: 12 }}>Escribe ELIMINAR para confirmar<input value={txt} onChange={(e) => setTxt(e.target.value)} autoCapitalize="characters" /></label>
      <div className="stack" style={{ marginTop: 16 }}>
        <button className="btn full" style={{ background: 'var(--bad)', color: '#2A0A0C' }} disabled={txt.trim().toUpperCase() !== 'ELIMINAR' || borrando} onClick={eliminar}>{borrando ? 'Eliminando…' : 'Eliminar mi cuenta para siempre'}</button>
        <Link to="/cuenta" className="btn ghost full">Mejor no</Link>
      </div>
    </main>
  )
}

/* ---------- Ayuda ---------- */
const SOPORTE_WA = (import.meta.env.VITE_SOPORTE_WA as string | undefined) ?? ''
const SOPORTE_IG = (import.meta.env.VITE_SOPORTE_IG as string | undefined) ?? ''

export function Ayuda() {
  const { db } = useApp()
  const [q, setQ] = useState('')
  const p = palabras(db?.artist.oficio)
  const faqs: [string, string][] = [
    ['¿La IA les escribe a mis clientes?', 'No. Nunca. Solo lee tus chats para armar fichas. Los avisos los escribes tú y eliges cuándo salen.'],
    ['¿Cuánto le cuesta a mi cliente?', 'Nada. Tus clientes nunca pagan ni descargan una app: guardan una tarjeta en su celular.'],
    ['¿Cómo llegan los avisos?', 'Como notificación de la tarjeta que tu cliente guardó en Google o Apple Wallet. Es gratis. Si quieres, también por WhatsApp, que cobra Meta.'],
    ['¿Qué pasa si no uso WhatsApp Business?', `Puedes seguir igual: comparte tu QR o link y tus clientes se unen a tu grupo. Para que la IA lea tus cotizaciones necesitas WhatsApp Business, que es gratis.`],
    ['¿Tengo que cambiar mi forma de trabajar?', `No. Sigues cotizando y agendando como siempre. ${BRAND.name} solo se suma para que tus clientes se acuerden de ti.`],
    ['¿Puedo exportar o borrar mis datos?', 'Sí. En Perfil > Cuenta y privacidad descargas todo en un archivo o eliminas tu cuenta.'],
    [`¿Mis clientes pueden dejar de recibir avisos?`, `Sí. Desde su tarjeta eligen qué avisos reciben o salen del grupo. Su ficha y sus ${p.servicios} quedan contigo.`],
  ]
  const vis = faqs.filter(([t, r]) => !q || (t + r).toLowerCase().includes(q.toLowerCase()))
  return (
    <main className="app">
      <Volver />
      <h1>¿En qué te ayudamos?</h1>
      <input style={{ margin: '16px 0' }} placeholder="Busca tu duda" aria-label="Buscar en ayuda" value={q} onChange={(e) => setQ(e.target.value)} />
      <Sec>Preguntas frecuentes</Sec>
      <div className="list" style={{ display: 'block' }}>
        {vis.length === 0 ? <p className="empty">No encontramos esa duda. Escríbenos abajo.</p> : vis.map(([t, r], i) => (
          <details key={t} className="faq" open={i === 0 && !q}><summary>{t}</summary><p>{r}</p></details>
        ))}
      </div>
      <div className="card" style={{ marginTop: 18 }}>
        <b>¿No encontraste tu respuesta?</b>
        <span className="small mute">Te responde una persona, no un bot. Normalmente en el día.</span>
        {SOPORTE_WA ? <a className="btn wa full" href={`https://wa.me/${SOPORTE_WA}?text=${encodeURIComponent(`Hola! Tengo una duda con ${BRAND.name}: `)}`} target="_blank" rel="noreferrer">Escríbenos por WhatsApp</a>
          : <span className="btn wa full" aria-disabled="true" style={{ opacity: .6 }}>WhatsApp de soporte: pronto</span>}
        {SOPORTE_IG && <a className="btn ghost sm" href={`https://instagram.com/${SOPORTE_IG}`} target="_blank" rel="noreferrer" style={{ justifySelf: 'center', border: 0, background: 'none' }}>o por Instagram @{SOPORTE_IG}</a>}
      </div>
    </main>
  )
}
