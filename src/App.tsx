import { useEffect, useState } from 'react'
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
import { Login, Onboarding } from './screens/Login'
import ElegirOficio from './screens/ElegirOficio'
import { demoPideOficio } from './data/demoStore'

function ArtistApp() {
  const { db, error, mode } = useApp()
  const [pide, setPide] = useState(() => mode === 'demo' && demoPideOficio())
  if (error === 'NO_ARTIST') return <Onboarding />
  if (error) return <main className="app"><div className="card line empty">No pudimos cargar tus datos: {error}</div></main>
  if (!db) return <main className="app"><p className="mute">Cargando…</p></main>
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
        <Route path="*" element={<Hoy />} />
      </Routes>
      <Nav />
    </>
  )
}

function Gate() {
  const [session, setSession] = useState<Session | null | 'loading'>(supabase ? 'loading' : null)
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  if (!supabase) return <AppProvider><ArtistApp /></AppProvider>
  if (session === 'loading') return null
  if (!session) return <Login />
  return <AppProvider key={session.user.id}><ArtistApp /></AppProvider>
}

function Routed() {
  const loc = useLocation()
  // La página pública del tatuador no pide login.
  if (loc.pathname.startsWith('/t/')) return <Routes><Route path="/t/:slug" element={<Publico />} /></Routes>
  return <Gate />
}

export default function App() {
  return <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}><Routed /></BrowserRouter>
}
