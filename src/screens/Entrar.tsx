// Entrar: bienvenida, crear cuenta (Google, Apple o correo), iniciar sesión y recuperar la contraseña.
// En modo demo no hay cuentas: cualquier botón deja entrar con datos de ejemplo.
import { useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { Mark, Wordmark } from '../brand/Logo'
import { BRAND, lemaDe } from '../brand/brand'

type Vista = 'bienvenida' | 'crear' | 'entrar' | 'recuperar' | 'revisa' | 'confirma'
const volverA = () => location.origin + import.meta.env.BASE_URL
const correoOk = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim())

/** Mensajes de Supabase en palabras simples. */
export function errorEnPalabras(m: string) {
  const t = m.toLowerCase()
  if (t.includes('invalid login')) return 'El correo o la contraseña no coinciden.'
  if (t.includes('already registered') || t.includes('already been registered')) return 'Ese correo ya tiene cuenta. Prueba con Iniciar sesión.'
  if (t.includes('email not confirmed')) return 'Falta confirmar tu correo: revisa tu bandeja de entrada.'
  if (t.includes('password should be') || t.includes('weak')) return 'La contraseña es muy corta: usa al menos 8 caracteres.'
  if (t.includes('rate limit') || t.includes('too many')) return 'Demasiados intentos. Espera un minuto y vuelve a probar.'
  if (t.includes('provider is not enabled')) return 'Esa forma de entrar aún no está activa. Usa tu correo por ahora.'
  if (t.includes('fetch')) return 'No hay conexión. Revisa tu internet.'
  return m
}

const Google = () => (
  <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.8 6C12.3 13.6 17.6 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4 7.1-10 7.1-17.5z" />
    <path fill="#FBBC05" d="M10.4 28.8c-.5-1.5-.8-3.1-.8-4.8s.3-3.3.8-4.8l-7.8-6C1 16.4 0 20.1 0 24s1 7.6 2.6 10.8l7.8-6z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.4 0-11.7-4.1-13.6-9.7l-7.8 6C6.6 42.6 14.6 48 24 48z" />
  </svg>
)
const Apple = () => (
  <svg width="18" height="20" viewBox="0 0 384 512" aria-hidden="true">
    <path fill="currentColor" d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
  </svg>
)
const Sobre = () => (
  <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" />
  </svg>
)

function Pantalla({ volver, children }: { volver?: () => void; children: ReactNode }) {
  return (
    <main className="app auth">
      {volver && <div className="top"><button className="back" aria-label="Volver" onClick={volver}>←</button></div>}
      {children}
    </main>
  )
}

/**
 * @param onDemo solo en modo demo: 'crear' lleva a los primeros pasos, 'entrar' directo a la app.
 */
export default function Entrar({ onDemo }: { onDemo?: (a: 'crear' | 'entrar') => void }) {
  const [vista, setVista] = useState<Vista>('bienvenida')
  const [nombre, setNombre] = useState('')
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [err, setErr] = useState('')
  const [cargando, setCargando] = useState(false)
  const ir = (v: Vista) => { setErr(''); setVista(v) }

  const intentar = async (fn: () => Promise<{ error: { message: string } | null }>, despues?: () => void) => {
    setErr(''); setCargando(true)
    try {
      const { error } = await fn()
      if (error) setErr(errorEnPalabras(error.message)); else despues?.()
    } catch (e) { setErr(errorEnPalabras((e as Error).message)) } finally { setCargando(false) }
  }

  const social = (provider: 'google' | 'apple', accion: 'crear' | 'entrar') => {
    if (onDemo) return onDemo(accion)
    intentar(() => supabase!.auth.signInWithOAuth({ provider, options: { redirectTo: volverA() } }))
  }
  const crear = () => {
    if (onDemo) return onDemo('crear')
    intentar(async () => {
      const r = await supabase!.auth.signUp({ email: correo.trim(), password: clave, options: { data: { name: nombre.trim() }, emailRedirectTo: volverA() } })
      if (!r.error && !r.data.session) setVista('confirma') // el proyecto pide confirmar el correo
      return r
    })
  }
  const entrar = () => {
    if (onDemo) return onDemo('entrar')
    intentar(() => supabase!.auth.signInWithPassword({ email: correo.trim(), password: clave }))
  }
  const recuperar = () => {
    if (onDemo) return ir('revisa')
    intentar(() => supabase!.auth.resetPasswordForEmail(correo.trim(), { redirectTo: volverA() }), () => setVista('revisa'))
  }

  const Botones = ({ accion }: { accion: 'crear' | 'entrar' }) => (
    <div className="stack" style={{ gap: 10 }}>
      <button className="btn full" onClick={() => social('google', accion)}><Google />Seguir con Google</button>
      <button className="btn full apple" onClick={() => social('apple', accion)}><Apple />Seguir con Apple</button>
    </div>
  )
  const Fallo = () => err ? <p className="small" role="alert" style={{ color: 'var(--bad)' }}>{err}</p> : null
  const Demo = () => onDemo ? <p className="tiny" style={{ color: 'var(--li)' }}>Esto es una demo: cualquier botón te deja entrar con datos de ejemplo.</p> : null

  if (vista === 'bienvenida') return (
    <main className="app auth bienvenida" style={{ justifyContent: 'space-between' }}>
      <div className="orb" aria-hidden="true" style={{ width: 340, height: 340, right: -150, top: -40, background: 'radial-gradient(circle at 40% 40%, var(--li) 0%, var(--or) 45%, transparent 72%)', filter: 'blur(18px)' }} />
      <svg aria-hidden="true" viewBox="0 0 390 844" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
        <path d="M-20 520 C 120 380, 220 640, 420 300" fill="none" stroke="rgba(244,241,234,.3)" strokeWidth="1" />
        <path d="M-20 560 C 140 420, 260 700, 420 360" fill="none" stroke="rgba(244,241,234,.15)" strokeWidth="1" />
      </svg>
      <div className="row" style={{ gap: 12, color: 'var(--or)', position: 'relative', paddingTop: 8 }}><Mark size={40} /><Wordmark className="wm" height={20} /></div>
      <div className="stack" style={{ gap: 18, position: 'relative' }}>
        <h1 className="thin auth-hero" style={{ fontSize: 'clamp(38px, 11vw, 52px)' }}>{lemaDe().split(BRAND.frase)[0]}<br /><span style={{ fontWeight: 700, color: 'var(--or)' }}>{BRAND.frase}</span></h1>
        <p className="mute">¿Sientes que si no pagas anuncios, tu perfil no se muestra? Con {BRAND.name} tienes tus cotizaciones en orden y tus clientes reciben tus avisos directo en su celular.</p>
      </div>
      <div className="stack" style={{ gap: 10, position: 'relative' }}>
        <Demo />
        <button className="btn or full" style={{ justifyContent: 'space-between', paddingLeft: 24 }} onClick={() => ir('crear')}>Crear cuenta gratis <span className="flecha" aria-hidden="true">→</span></button>
        <button className="btn ghost full" onClick={() => ir('entrar')}>Ya tengo cuenta</button>
        <p className="tiny mute" style={{ textAlign: 'center' }}>La IA nunca habla por ti: solo lee el chat y anota. Al seguir aceptas los Términos y la Política de privacidad.</p>
      </div>
    </main>
  )

  if (vista === 'crear') return (
    <Pantalla volver={() => ir('bienvenida')}>
      <h1>Crea tu cuenta</h1>
      <p className="mute small">Es gratis. Tus clientes nunca pagan.</p>
      <Botones accion="crear" />
      <div className="or-line">o con tu correo</div>
      <label>Tu nombre<input autoComplete="name" value={nombre} onChange={(e) => setNombre(e.target.value)} /></label>
      <label>Correo<input type="email" autoComplete="email" value={correo} onChange={(e) => setCorreo(e.target.value)} /></label>
      <label>Contraseña<input type="password" autoComplete="new-password" value={clave} onChange={(e) => setClave(e.target.value)} /></label>
      <p className="tiny mute">Mínimo 8 caracteres.</p>
      <Fallo />
      <button className="btn or full" disabled={!onDemo && (cargando || !nombre.trim() || !correoOk(correo) || clave.length < 8)} onClick={crear}>{cargando ? 'Creando…' : 'Crear cuenta'}</button>
      <p className="small mute" style={{ textAlign: 'center' }}>¿Ya tienes cuenta? <button className="link" onClick={() => ir('entrar')}>Inicia sesión</button></p>
    </Pantalla>
  )

  if (vista === 'entrar') return (
    <Pantalla volver={() => ir('bienvenida')}>
      <h1>Hola de nuevo</h1>
      <p className="mute small">Entra para ver tu día.</p>
      <Botones accion="entrar" />
      <div className="or-line">o con tu correo</div>
      <label>Correo<input type="email" autoComplete="email" value={correo} onChange={(e) => setCorreo(e.target.value)} /></label>
      <label>Contraseña<input type="password" autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} /></label>
      <button className="link" style={{ alignSelf: 'flex-end', minHeight: 44 }} onClick={() => ir('recuperar')}>Olvidé mi contraseña</button>
      <Fallo />
      <button className="btn or full" disabled={!onDemo && (cargando || !correoOk(correo) || !clave)} onClick={entrar}>{cargando ? 'Entrando…' : 'Entrar'}</button>
      <p className="small mute" style={{ textAlign: 'center' }}>¿No tienes cuenta? <button className="link" onClick={() => ir('crear')}>Créala gratis</button></p>
    </Pantalla>
  )

  if (vista === 'recuperar') return (
    <Pantalla volver={() => ir('entrar')}>
      <h1>Recupera tu contraseña</h1>
      <p className="mute">Escribe el correo de tu cuenta y te mandamos un link para crear una nueva.</p>
      <label>Correo<input type="email" autoComplete="email" value={correo} onChange={(e) => setCorreo(e.target.value)} /></label>
      <Fallo />
      <button className="btn or full" disabled={!onDemo && (cargando || !correoOk(correo))} onClick={recuperar}>{cargando ? 'Mandando…' : 'Mandar link'}</button>
    </Pantalla>
  )

  // 'revisa' (link para nueva contraseña) o 'confirma' (confirmar la cuenta nueva)
  return (
    <Pantalla volver={() => ir(vista === 'revisa' ? 'recuperar' : 'crear')}>
      <div className="stack aviso-correo">
        <div className="icono-correo"><Sobre /></div>
        <h1>Revisa tu correo</h1>
        <p className="mute">Te mandamos un link a <b style={{ color: 'var(--bone)' }}>{correo || 'tu correo'}</b>. {vista === 'revisa' ? 'Ábrelo para crear tu contraseña nueva.' : 'Ábrelo para confirmar tu cuenta y seguir.'}</p>
        <div className="card" style={{ alignSelf: 'stretch', textAlign: 'left' }}>
          <b className="small">¿No te llegó?</b>
          <span className="small mute">Mira en Spam o Promociones. El link dura 1 hora.</span>
        </div>
      </div>
      <button className="btn ghost full" onClick={() => ir(vista === 'revisa' ? 'recuperar' : 'crear')}>Usar otro correo</button>
    </Pantalla>
  )
}

/** Al abrir el link de recuperación: crear la contraseña nueva. */
export function NuevaClave({ onDone }: { onDone: () => void }) {
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const [err, setErr] = useState('')
  const [cargando, setCargando] = useState(false)
  const guardar = async () => {
    setErr(''); setCargando(true)
    const { error } = await supabase!.auth.updateUser({ password: a })
    setCargando(false)
    if (error) setErr(errorEnPalabras(error.message)); else onDone()
  }
  return (
    <Pantalla>
      <h1>Crea una contraseña nueva</h1>
      <label>Nueva contraseña<input type="password" autoComplete="new-password" value={a} onChange={(e) => setA(e.target.value)} /></label>
      <label>Repítela<input type="password" autoComplete="new-password" value={b} onChange={(e) => setB(e.target.value)} /></label>
      {b && a !== b && <p className="small" style={{ color: 'var(--bad)' }}>No son iguales.</p>}
      {err && <p className="small" role="alert" style={{ color: 'var(--bad)' }}>{err}</p>}
      <button className="btn li full" disabled={cargando || a.length < 8 || a !== b} onClick={guardar}>{cargando ? 'Guardando…' : 'Guardar y entrar'}</button>
    </Pantalla>
  )
}
