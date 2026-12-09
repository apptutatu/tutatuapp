// Pagar el plan, confirmar el pago, pago rechazado, mi suscripción, cancelar y plan en pausa.
// Pago real: con Flow.cl (función "pagos", ver docs/PAGOS.md) cuando la app se publica con VITE_PAGOS=flow.
// En la demo todo se simula: no se cobra nada.
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useApp } from '../state'
import { supabase } from '../lib/supabase'
import { BRAND } from '../brand/brand'
import { clp } from '../lib/format'
import { PLANES, nombrePlan } from './Cuenta'
import type { Plan } from '../lib/types'

/** ¿Se cobra de verdad? Solo con Supabase y la app publicada con VITE_PAGOS=flow. */
export const pagosReales = () => !!supabase && import.meta.env.VITE_PAGOS === 'flow'
const fecha = (d?: string) => d ? new Date(d + (d.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'
const enUnMes = () => { const d = new Date(); d.setMonth(d.getMonth() + 1); return d.toISOString().slice(0, 10) }
const planDe = (k?: string) => PLANES.find((p) => p.k === k) ?? PLANES[2]
const Tarjeta = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /></svg>
const Volver = ({ to }: { to: string }) => <Link to={to} className="back" aria-label="Volver">←</Link>

/* ---------- Pagar ---------- */
export function Pagar() {
  const { plan = 'pro' } = useParams()
  const nav = useNavigate()
  const [cargando, setCargando] = useState(false)
  const [err, setErr] = useState('')
  const p = planDe(plan)
  const iva = Math.round(p.precio - p.precio / 1.19)
  const continuar = async () => {
    setErr(''); setCargando(true)
    if (!pagosReales()) { nav(`/verificando/${p.k}`); return }
    const { data, error } = await supabase!.functions.invoke('pagos', { body: { accion: 'suscribir', plan: p.k, volver: location.origin + import.meta.env.BASE_URL } })
    if (error || !data?.url) { setErr(data?.error ?? 'No pudimos abrir Flow. Intenta de nuevo en un rato.'); setCargando(false); return }
    location.href = data.url // página segura de Flow para registrar la tarjeta
  }
  return (
    <main className="app">
      <div className="top"><Volver to="/planes" /><span className="badge demo">{pagosReales() ? 'Pago seguro con Flow' : 'Pago de prueba'}</span></div>
      <h1>Pasar a {p.nombre}</h1>
      <div className="card" style={{ marginTop: 16 }}>
        <div className="row between"><span className="small">Plan {p.nombre} mensual</span><b className="small">{clp(p.precio)}</b></div>
        <div className="row between"><span className="tiny mute">Incluye IVA</span><span className="tiny mute">{clp(iva)}</span></div>
        <div style={{ height: 1, background: 'var(--line)' }} />
        <div className="row between"><b>Total hoy</b><b className="thin" style={{ fontSize: 24 }}>{clp(p.precio)}</b></div>
        <span className="tiny mute">Se renueva cada mes. Cancelas cuando quieras desde tu perfil.</span>
      </div>
      <div className="sec">Cómo pagas</div>
      <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span className="av li" style={{ width: 40, height: 40 }}><Tarjeta /></span>
        <span><b className="small">Tarjeta de crédito o débito</b><br /><span className="tiny mute">Se cobra sola cada mes</span></span>
      </div>
      <p className="small mute" style={{ marginTop: 12 }}>Te llevamos a Flow, la pasarela de pago chilena, para que ingreses tu tarjeta en su página segura. {BRAND.name} nunca ve ni guarda los datos de tu tarjeta.</p>
      {!pagosReales() && <div className="note" style={{ marginTop: 12 }}>Demo: no te lleva a Flow ni se cobra nada. Simulamos el pago.</div>}
      {err && <p className="small" role="alert" style={{ color: 'var(--bad)', marginTop: 10 }}>{err}</p>}
      <button className="btn or full" style={{ marginTop: 14 }} disabled={cargando} onClick={continuar}>{cargando ? 'Abriendo Flow…' : 'Continuar a Flow'}</button>
      <p className="tiny mute" style={{ textAlign: 'center', marginTop: 8 }}>Después vuelves aquí solo. Cancelas cuando quieras.</p>
    </main>
  )
}

/* ---------- Confirmando el pago (solo demo: en la versión real Flow vuelve directo a Pago listo o Pago rechazado) ---------- */
export function Verificando() {
  const { plan = 'pro' } = useParams()
  const { run } = useApp()
  const nav = useNavigate()
  const p = planDe(plan)
  useEffect(() => {
    const t = setTimeout(async () => {
      await run((s) => s.updateArtist({ plan: p.k, planStatus: 'activo', planHasta: enUnMes(), cardBrand: 'Visa', cardLast4: '4417' }))
      nav(`/pago-listo/${p.k}`, { replace: true })
    }, 2200)
    return () => clearTimeout(t)
  }, [p.k, run, nav])
  return (
    <main className="app" style={{ display: 'grid', alignContent: 'center', justifyItems: 'center', textAlign: 'center', gap: 18, minHeight: '100%' }}>
      <div className="anillo" aria-hidden="true"><span><Tarjeta /></span></div>
      <h1>Confirmando tu pago</h1>
      <p className="mute" role="status">Estamos revisando que tu tarjeta quedó registrada y que el primer cobro pasó.</p>
      <p className="tiny mute">Tarda unos segundos. No cierres la app.</p>
      <Link to="/pago-rechazado?motivo=demo" className="btn ghost sm" replace>Ver cómo se ve si el pago falla (demo)</Link>
    </main>
  )
}

/* ---------- Pago listo ---------- */
export function PagoListo() {
  const { plan = 'pro' } = useParams()
  const { db, reload } = useApp()
  const p = planDe(plan)
  const [correo, setCorreo] = useState('')
  useEffect(() => { reload(); supabase?.auth.getUser().then(({ data }) => setCorreo(data.user?.email ?? '')) }, [reload])
  const a = db?.artist
  return (
    <main className="app" style={{ display: 'grid', alignContent: 'center', gap: 18, minHeight: '100%', textAlign: 'center', justifyItems: 'center' }}>
      <div style={{ width: 96, height: 96, borderRadius: '50%', background: 'var(--li)', color: 'var(--ink)', display: 'grid', placeItems: 'center' }}>
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
      </div>
      <h1>¡Ya eres {p.nombre}!</h1>
      <p className="mute">{p.k === 'pro' ? 'La IA ya está leyendo tus chats y el asistente está activo.' : 'Ya no ves anuncios y tus avisos salen solos.'}</p>
      <div className="list" style={{ width: '100%', textAlign: 'left' }}>
        <div className="item"><span className="grow"><span className="s">Pagaste</span><span className="t">{clp(p.precio)}{a?.cardLast4 ? ` · ${a.cardBrand ?? 'tarjeta'} terminada en ${a.cardLast4}` : ''}</span></span></div>
        <div className="item"><span className="grow"><span className="s">Próximo cobro</span><span className="t">{fecha(a?.planHasta ?? enUnMes())}</span></span></div>
        <div className="item"><span className="grow"><span className="s">Comprobante</span><span className="t">{correo ? `Te llega a ${correo}` : 'Te llega al correo de tu cuenta'}</span></span></div>
      </div>
      {!pagosReales() && <p className="tiny mute">Pago de prueba: no se cobró nada.</p>}
      <Link to="/" className="btn or full">Ir a mi día</Link>
    </main>
  )
}

/* ---------- Pago rechazado ---------- */
export function PagoRechazado() {
  const [q] = useSearchParams()
  const motivo = q.get('motivo')
  return (
    <main className="app">
      <div className="top"><Volver to="/planes" /></div>
      <div style={{ width: 96, height: 96, borderRadius: 28, background: 'color-mix(in srgb, var(--bad) 14%, transparent)', border: '1px solid color-mix(in srgb, var(--bad) 40%, transparent)', color: 'var(--bad)', display: 'grid', placeItems: 'center' }}>
        <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 16.5v.5" /></svg>
      </div>
      <h1 style={{ marginTop: 16 }}>No se pudo cobrar</h1>
      <p className="mute" style={{ margin: '8px 0 14px' }}>{motivo === 'tarjeta' ? 'La tarjeta no quedó registrada en Flow.' : motivo === 'error' ? 'Algo falló al hablar con Flow.' : 'Flow nos dijo que tu banco rechazó el pago.'} No se cobró nada y sigues en tu plan actual.</p>
      <div className="card">
        <b className="small">Lo más común</b>
        <span className="small mute">Saldo o cupo insuficiente, la tarjeta no está habilitada para compras por internet, o el banco pidió una clave que no se ingresó.</span>
      </div>
      <div className="stack" style={{ marginTop: 18 }}>
        <Link to="/planes" className="btn or full">Intentar de nuevo</Link>
        <Link to="/planes" className="btn ghost full">Usar otra tarjeta</Link>
        <Link to="/ayuda" className="btn ghost full" style={{ border: 0, background: 'none' }}>Escribirnos</Link>
      </div>
    </main>
  )
}

/* ---------- Mi suscripción ---------- */
interface Pago { monto: number; pagado: boolean; fecha?: string; link_pago?: string | null }
export function MiSuscripcion() {
  const { db, run } = useApp()
  const [pagos, setPagos] = useState<Pago[] | null>(null)
  useEffect(() => {
    if (pagosReales()) supabase!.functions.invoke('pagos', { body: { accion: 'estado' } }).then(({ data }) => setPagos(data?.pagos ?? []))
  }, [])
  if (!db) return null
  const a = db.artist
  const p = planDe(a.plan)
  if (a.plan === 'free' && a.planStatus !== 'pendiente') return (
    <main className="app">
      <div className="top"><Volver to="/cuenta" /></div>
      <h1>Mi suscripción</h1>
      <div className="card" style={{ marginTop: 16 }}><b>Plan Free</b><span className="small mute">No tienes cobros. Pasa a un plan pagado cuando quieras.</span><Link to="/planes" className="btn or sm" style={{ justifySelf: 'start' }}>Ver planes</Link></div>
    </main>
  )
  // En la demo, el historial se arma con el plan actual.
  const lista: Pago[] = pagos ?? (a.planHasta ? [{ monto: p.precio, pagado: true, fecha: new Date(new Date(a.planHasta).setMonth(new Date(a.planHasta).getMonth() - 1)).toISOString().slice(0, 10) }] : [])
  const estado = a.planStatus ?? 'activo'
  return (
    <main className="app">
      <div className="top"><Volver to="/cuenta" /></div>
      <h1>Mi suscripción</h1>
      {estado === 'pendiente' && <Link to="/plan-pausado" className="card" style={{ marginTop: 14, borderColor: 'var(--bad)', textDecoration: 'none', color: 'inherit' }}><b className="small" style={{ color: 'var(--bad)' }}>Tu plan está en pausa: el cobro no pasó</b><span className="small mute">Toca para actualizar tu tarjeta.</span></Link>}
      <div className="card or" style={{ marginTop: 16, padding: 20 }}>
        <div className="row between"><b>Plan {p.nombre}</b><span className="pill" style={{ background: 'var(--ink)', color: 'var(--bone)' }}>{estado === 'cancela_al_final' ? 'Cancelado' : estado === 'pendiente' ? 'En pausa' : 'Activo'}</span></div>
        <span className="thin" style={{ fontSize: 34 }}>{clp(p.precio)}<span className="small" style={{ fontFamily: 'Manrope', fontWeight: 700 }}> /mes</span></span>
        <span className="small mute">{estado === 'cancela_al_final' ? `Sigue activo hasta el ${fecha(a.planHasta)}; después pasas a Free.` : `Próximo cobro el ${fecha(a.planHasta)}`}</span>
      </div>
      <div className="list" style={{ marginTop: 12 }}>
        <Link to={`/pagar/${a.plan === 'free' ? 'pro' : a.plan}`} className="item" style={{ textDecoration: 'none' }}><span className="grow"><span className="s">Tarjeta</span><span className="t">{a.cardLast4 ? `${a.cardBrand ?? 'Tarjeta'} terminada en ${a.cardLast4}` : 'Agregar tarjeta'}</span></span><span className="small" style={{ color: 'var(--or)', fontWeight: 800 }}>Cambiar</span></Link>
        <Link to="/planes" className="item" style={{ textDecoration: 'none' }}><span className="grow"><span className="s">Plan</span><span className="t">Cambiar de plan</span></span><span className="mute">›</span></Link>
      </div>
      <div className="sec">Tus pagos</div>
      {pagos === null && pagosReales() ? <div className="card line empty">Cargando tus pagos…</div>
        : lista.length === 0 ? <div className="card line empty">Todavía no hay pagos.</div> : (
          <div className="list">
            {lista.map((x, i) => (
              <div key={i} className="item"><span className="grow"><span className="t">{fecha(x.fecha)} · {clp(x.monto)}</span><span className="s">{x.pagado ? 'Pagado' : 'Pendiente'}</span></span>
                {!x.pagado && x.link_pago && <a className="btn sm or" href={x.link_pago} target="_blank" rel="noreferrer">Pagar</a>}</div>
            ))}
          </div>
        )}
      {!pagosReales() && estado === 'activo' && <button className="btn ghost sm" style={{ marginTop: 12 }} onClick={() => run((s) => s.updateArtist({ planStatus: 'pendiente' }), 'Simulamos un cobro fallido')}>Simular un cobro fallido (demo)</button>}
      {estado !== 'cancela_al_final' && <Link to="/cancelar-plan" className="btn ghost full" style={{ marginTop: 20 }}>Cancelar suscripción</Link>}
    </main>
  )
}

/* ---------- Cancelar ---------- */
const RAZONES = ['Es muy caro para mí', 'No lo estoy usando', 'Le falta algo que necesito', 'Tuve problemas con la app', 'Otra razón']
export function CancelarPlan() {
  const { db, run, toast } = useApp()
  const nav = useNavigate()
  const [razon, setRazon] = useState('')
  const [cargando, setCargando] = useState(false)
  if (!db) return null
  const a = db.artist
  const p = planDe(a.plan)
  const cancelar = async () => {
    setCargando(true)
    if (pagosReales()) {
      const { error, data } = await supabase!.functions.invoke('pagos', { body: { accion: 'cancelar', razon } })
      if (error || data?.error) { toast(data?.error ?? 'No se pudo cancelar. Intenta de nuevo.'); setCargando(false); return }
    } else await run((s) => s.updateArtist({ planStatus: 'cancela_al_final' }))
    toast('Suscripción cancelada'); nav('/mi-suscripcion', { replace: true })
  }
  return (
    <main className="app">
      <div className="top"><Volver to="/mi-suscripcion" /></div>
      <h1>¿Cancelar tu plan {p.nombre}?</h1>
      <p className="mute" style={{ margin: '8px 0 14px' }}>No se te cobra más. Tu plan sigue activo hasta el <b style={{ color: 'var(--bone)' }}>{fecha(a.planHasta)}</b> y después pasas al plan Free.</p>
      <div className="list">
        <div className="item"><span className="grow"><span className="t">Tus clientes y fichas se quedan</span><span className="s">No pierdes nada de lo que ya tienes</span></span></div>
        {a.plan === 'pro' && <div className="item"><span className="grow"><span className="t">La IA deja de leer tus chats</span><span className="s">Y el asistente se apaga</span></span></div>}
        <div className="item"><span className="grow"><span className="t">Vuelves a ver anuncios</span><span className="s">Y tu límite pasa a 20 tarjetas</span></span></div>
      </div>
      <label style={{ marginTop: 14 }}>¿Por qué cancelas? (opcional, nos ayuda)
        <select value={razon} onChange={(e) => setRazon(e.target.value)}><option value="">Elige una razón</option>{RAZONES.map((r) => <option key={r}>{r}</option>)}</select>
      </label>
      <div className="stack" style={{ marginTop: 18 }}>
        <button className="btn full" style={{ background: 'var(--bad)', color: '#2A0A0C' }} disabled={cargando} onClick={cancelar}>{cargando ? 'Cancelando…' : 'Cancelar suscripción'}</button>
        <Link to="/mi-suscripcion" className="btn ghost full">Mejor me quedo</Link>
      </div>
    </main>
  )
}

/* ---------- Plan en pausa (el cobro mensual no pasó) ---------- */
export function PlanPausado() {
  const { db, run, reload } = useApp()
  if (!db) return null
  const a = db.artist
  const ultimo: Plan = a.plan === 'free' ? 'pro' : a.plan
  const p = planDe(ultimo)
  return (
    <main className="app">
      <div className="top"><Volver to="/" /><span className="pill" style={{ color: 'var(--bad)', borderColor: 'color-mix(in srgb, var(--bad) 40%, transparent)' }}>Pago pendiente</span></div>
      <h1>Tu plan {p.nombre} está en pausa</h1>
      <p className="mute" style={{ margin: '8px 0 14px' }}>Intentamos cobrar y tu tarjeta no pasó. Mientras tanto quedaste en el plan Free.</p>
      <div className="card"><b className="small">Nada se perdió</b><span className="small mute">Tus {db.clients.length} clientes, sus fichas y tus avisos siguen aquí. Cuando pagues, todo vuelve a funcionar como antes.</span></div>
      <div className="list" style={{ marginTop: 12 }}>
        <div className="item"><span className="grow"><span className="s">Monto pendiente</span><span className="t">{clp(p.precio)}</span></span></div>
        {a.cardLast4 && <div className="item"><span className="grow"><span className="s">Tarjeta</span><span className="t">{a.cardBrand ?? 'Tarjeta'} terminada en {a.cardLast4} · rechazada</span></span></div>}
      </div>
      <div className="stack" style={{ marginTop: 18 }}>
        <Link to={`/pagar/${ultimo}`} className="btn or full">Actualizar tarjeta y pagar</Link>
        <button className="btn ghost full" onClick={async () => {
          if (pagosReales()) { await supabase!.functions.invoke('pagos', { body: { accion: 'cancelar' } }); await reload() }
          else await run((s) => s.updateArtist({ plan: 'free', planStatus: 'activo' }), 'Quedaste en el plan Free')
        }}>Quedarme en Free</button>
      </div>
    </main>
  )
}

/** Aviso arriba en Hoy cuando el cobro mensual no pasó. */
export function AvisoPago() {
  const { db } = useApp()
  if (db?.artist.planStatus !== 'pendiente') return null
  return (
    <Link to="/plan-pausado" className="card" style={{ marginTop: 14, borderColor: 'var(--bad)', textDecoration: 'none', color: 'inherit' }}>
      <b className="small" style={{ color: 'var(--bad)' }}>Tu plan está en pausa: el cobro no pasó</b>
      <span className="small mute">Tus datos están intactos. Toca para actualizar tu tarjeta.</span>
    </Link>
  )
}

export { nombrePlan }
