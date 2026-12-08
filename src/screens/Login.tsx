import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { Mark, Wordmark } from '../brand/Logo'
import { lemaDe, isMimo } from '../brand/brand'
import { OFICIOS, OFICIOS_MIMO, type Oficio } from '../lib/oficios'
import { useApp } from '../state'

/** Entrar con link mágico al correo (sin contraseñas). */
export function Login() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [err, setErr] = useState('')
  const go = async () => {
    setErr('')
    const { error } = await supabase!.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + import.meta.env.BASE_URL } })
    if (error) setErr(error.message); else setSent(true)
  }
  return (
    <main className="app" style={{ display: 'grid', alignContent: 'center', gap: 18, minHeight: '100%' }}>
      <div style={{ color: 'var(--or)' }}><Mark size={64} /></div>
      <Wordmark height={30} />
      <p className="mute">{lemaDe()}</p>
      {sent ? <div className="card li"><b>Revisa tu correo</b><span className="small mute">Te mandamos un link para entrar a {email}.</span></div> : <>
        <label>Tu correo<input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <button className="btn or full" disabled={!/.+@.+\..+/.test(email)} onClick={go}>Entrar</button>
        {err && <p className="small" style={{ color: 'var(--bad)' }}>{err}</p>}
      </>}
    </main>
  )
}

/** Primer ingreso: crea el perfil del tatuador. */
export function Onboarding() {
  const { reload } = useApp()
  const [f, setF] = useState({ name: '', studio: '', slug: '', whatsapp: '', city: '' })
  const [oficio, setOficio] = useState<Oficio>(isMimo ? 'barberia' : 'tatuaje')
  const [err, setErr] = useState('')
  const go = async () => {
    setErr('')
    const { data: u } = await supabase!.auth.getUser()
    const { error } = await supabase!.from('artists').insert({ owner: u.user!.id, ...f, oficio, auto: OFICIOS[oficio].auto, reward_text: OFICIOS[oficio].p.premio })
    if (error) setErr(error.message.includes('slug') || error.code === '23505' ? 'Ese link ya está en uso, prueba otro.' : error.message)
    else reload()
  }
  const slugify = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)
  return (
    <main className="app stack">
      <h1>Armemos tu perfil</h1>
      {isMimo && <label>¿A qué te dedicas?<select value={oficio} onChange={(e) => setOficio(e.target.value as Oficio)}>{OFICIOS_MIMO.map((o) => <option key={o} value={o}>{OFICIOS[o].p.oficio}</option>)}</select></label>}
      <label>Tu nombre<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
      <label>Nombre de tu estudio o marca<input value={f.studio} onChange={(e) => setF({ ...f, studio: e.target.value, slug: f.slug || slugify(e.target.value) })} /></label>
      <label>Tu link (…/t/tu-nombre)<input value={f.slug} onChange={(e) => setF({ ...f, slug: slugify(e.target.value) })} /></label>
      <label>Tu WhatsApp (569…)<input inputMode="tel" value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.value.replace(/\D/g, '') })} /></label>
      <label>Ciudad<input value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} /></label>
      <button className="btn or full" disabled={!f.name || f.slug.length < 3 || f.whatsapp.length < 8} onClick={go}>Crear mi perfil</button>
      {err && <p className="small" style={{ color: 'var(--bad)' }}>{err}</p>}
    </main>
  )
}
