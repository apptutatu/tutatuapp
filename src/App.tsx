import { useEffect, useState } from 'react'
import Fundadores from './screens/Fundadores'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { AppProvider, useApp } from './state'
import { supabase } from './lib/supabase'
import { Nav } from './components/Nav'
import Hoy from './screens/Hoy'
import Chats from './screens/Chats'
import ChatDetail from './screens/ChatDetail'
import Agenda from './screens/Agenda'
import Clientes, { ClienteDetail } from './screens/Clientes'
import Perfil from './screens/Perfil'
import Asistente from './screens/Asistente'
import Anio from './screens/Anio'
import Publico from './screens/Publico'
import Entrar, { NuevaClave } from './screens/Entrar'
import Pasos from './screens/Pasos'
import Notificaciones from './screens/Notificaciones'
import { WhatsApp, Planes, Cuenta, EliminarCuenta, Ayuda } from './screens/Cuenta'
import { Pagar, Verificando, PagoListo, PagoRechazado, MiSuscripcion, CancelarPlan, PlanPausado } from './screens/Suscripcion'
import { SinInternet } from './components/SinInternet'
import { demoSesion, setDemoSesion } from './data/demoSesion'
import ElegirOficio from './screens/ElegirOficio'
import { demoPideOficio } from './data/demoStore'

function ArtistApp() {
  const { db, error, mode } = useApp()
  const [pasos, setPasos] = useState(() => mode === 'demo' && demoSesion() === 'pasos')
  const [pide, setPide] = useState(() => mode === 'demo' && !pasos && demoPideOficio())
  if (error === 'NO_ARTIST') return <Pasos onDone={() => {}} />
  if (error) return <main className="app"><div className="card line empty">No pudimos cargar tus datos: {error}</div></main>
  if (!db) return <main className="app"><p className="mute">Cargando…</p></main>
  if (pasos) return <Pasos onDone={() => { setDemoSesion('dentro'); setPasos(false) }} />
  if (pide) return <ElegirOficio onDone={() => setPide(false)} />
  return (
    <>
      <Routes>
        <Route path="/" element={<Hoy />} />
        <Route path="/chats" element={<Chats />} />
        <Route path="/chats/:clientId" element={<ChatDetail />} />
        <Route path="/agenda" element={<Agenda />} />
        <Route path="/clientes" element={<Clientes />} />
        <Route path="/clientes/:id" element={<ClienteDetail />} />
        <Route path="/perfil" element={<Perfil />} />
        <Route path="/asistente" element={<Asistente />} />
        <Route path="/anio" element={<Anio />} />
        <Route path="/notificaciones" element={<Notificaciones />} />
        <Route path="/whatsapp" element={<WhatsApp />} />
        <Route path="/planes" element={<Planes />} />
        <Route path="/pagar/:plan" element={<Pagar />} />
        <Route path="/pago-listo/:plan" element={<PagoListo />} />
        <Route path="/verificando/:plan" element={<Verificando />} />
        <Route path="/pago-rechazado" element={<PagoRechazado />} />
        <Route path="/mi-suscripcion" element={<MiSuscripcion />} />
        <Route path="/cancelar-plan" element={<CancelarPlan />} />
        <Route path="/plan-pausado" element={<PlanPausado />} />
        <Route path="/cuenta" element={<Cuenta />} />
        <Route path="/eliminar-cuenta" element={<EliminarCuenta />} />
        <Route path="/ayuda" element={<Ayuda />} />
        <Route path="*" element={<Hoy />} />
      </Routes>
      <Nav />
      <SinInternet />
    </>
  )
}

/** Modo demo: sin cuentas, pero con las mismas pantallas de entrada. */
function DemoGate() {
  const [ses, setSes] = useState(demoSesion)
  if (ses === 'fuera') return <Entrar onDemo={(a) => { const v = a === 'crear' ? 'pasos' : 'dentro'; setDemoSesion(v); setSes(v) }} />
  return <AppProvider key={ses}><ArtistApp /></AppProvider>
}

function Gate() {
  const [session, setSession] = useState<Session | null | 'loading'>(supabase ? 'loading' : null)
  const [nuevaClave, setNuevaClave] = useState(false)
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((e, s) => { setSession(s); if (e === 'PASSWORD_RECOVERY') setNuevaClave(true) })
    return () => data.subscription.unsubscribe()
  }, [])
  if (!supabase) return <DemoGate />
  if (session === 'loading') return null
  if (nuevaClave && session) return <NuevaClave onDone={() => setNuevaClave(false)} />
  if (!session) return <Entrar />
  return <AppProvider key={session.user.id}><ArtistApp /></AppProvider>
}

function Routed() {
  const loc = useLocation()
  // La página pública del tatuador no pide login.
  if (loc.pathname.replace(/\/$/, '') === '/fundadores') return <Fundadores />
  if (loc.pathname.startsWith('/t/')) return <Routes><Route path="/t/:slug" element={<Publico />} /></Routes>
  return <Gate />
}

export default function App() {
  return <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}><Routed /></BrowserRouter>
}
