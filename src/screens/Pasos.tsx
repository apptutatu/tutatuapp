// Primeros pasos después de crear la cuenta: tu perfil, cómo cotizas, tus avisos y tu QR.
import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { supabase, PUBLIC_URL } from '../lib/supabase'
import { useApp } from '../state'
import { BRAND, isMimo } from '../brand/brand'
import { OFICIOS, OFICIOS_MIMO, oficioDe, type Oficio } from '../lib/oficios'
import type { Aviso } from '../lib/types'
import { VerComoLeLlega } from '../components/ComoLeLlega'

export const slugify = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)
const CUANDO: Record<string, string> = { horas: 'hora', dias: 'día', meses: 'mes' }
const cuando = (a: Aviso) => a.momento === 'antes_cita' ? `${a.cantidad} ${a.cantidad === 1 ? CUANDO[a.unidad] : a.unidad} antes de la cita` : `${a.cantidad} ${a.cantidad === 1 ? CUANDO[a.unidad] : a.unidad} después`

function Puntos({ paso }: { paso: number }) {
  return (
    <div className="top">
      <span />
      <div className="dots" aria-hidden="true">{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i === paso ? 'on' : ''} />)}</div>
      <span className="tiny mute">{paso} de 5</span>
    </div>
  )
}

export default function Pasos({ onDone }: { onDone: () => void }) {
  const { db, run, mode, reload } = useApp()
  const demo = mode === 'demo'
  const a0 = db?.artist
  const [paso, setPaso] = useState(2)
  const [oficio, setOficio] = useState<Oficio>(a0?.oficio ?? (isMimo ? 'barberia' : 'tatuaje'))
  const [f, setF] = useState({ name: a0?.name ?? '', studio: a0?.studio ?? '', instagram: a0?.instagram ?? '', city: a0?.city ?? '', whatsapp: a0?.whatsapp ?? '', slug: a0?.slug ?? '' })
  const [porIg, setPorIg] = useState(false)
  const [avisos, setAvisos] = useState<Aviso[]>(() => structuredClone(oficioDe(oficio).auto.avisos))
  const [err, setErr] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [qr, setQr] = useState('')
  const p = oficioDe(oficio).p
  const link = `${PUBLIC_URL}/t/${f.slug}`

  // El nombre de la cuenta (Google, Apple o correo) llena "Tu nombre" si viene.
  useEffect(() => {
    if (demo || f.name) return
    supabase?.auth.getUser().then(({ data }) => {
      const n = (data.user?.user_metadata?.name || data.user?.user_metadata?.full_name || '') as string
      if (n) setF((x) => ({ ...x, name: x.name || n }))
    })
  }, [demo, f.name])
  useEffect(() => { if (paso === 5 && f.slug) QRCode.toDataURL(link, { margin: 1, width: 480, color: { dark: '#141217', light: '#F4F1EA' } }).then(setQr) }, [paso, link, f.slug])

  const cambiarOficio = (o: Oficio) => { setOficio(o); setAvisos(structuredClone(OFICIOS[o].auto.avisos)) }
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }))

  const guardar = async () => {
    setErr(''); setGuardando(true)
    const base = oficioDe(oficio).auto
    const auto = { ...base, avisos }
    const datos = { ...f, instagram: f.instagram.replace(/^@/, '') }
    try {
      if (demo) {
        await run(async (s) => {
          if (oficio !== a0?.oficio && s.reset) await s.reset(oficio)
          return s.updateArtist({ ...datos, oficio, auto })
        })
      } else {
        const { data: u } = await supabase!.auth.getUser()
        const { error } = await supabase!.from('artists').insert({ owner: u.user!.id, ...datos, oficio, auto, reward_text: p.premio, marca: BRAND.id })
        if (error) {
          if (error.code === '23505' || error.message.includes('slug')) { setErr('Ese link ya lo usa otra persona. Prueba otro.'); setPaso(2) } else setErr(error.message)
          return
        }
      }
      setPaso(5)
    } finally { setGuardando(false) }
  }
  const terminar = async () => { if (!demo) await reload(); onDone() }

  if (paso === 2) return (
    <main className="app auth">
      <Puntos paso={2} />
      <h1>Cuéntanos de ti</h1>
      <p className="mute small">Esto lo ven tus clientes cuando se unen a tu grupo.</p>
      {isMimo && <label>¿A qué te dedicas?<select value={oficio} onChange={(e) => cambiarOficio(e.target.value as Oficio)}>{OFICIOS_MIMO.map((o) => <option key={o} value={o}>{OFICIOS[o].p.oficio}</option>)}</select></label>}
      <label>Tu nombre<input autoComplete="name" value={f.name} onChange={(e) => set('name', e.target.value)} /></label>
      <label>{isMimo ? 'El nombre con el que te conocen' : 'Tu nombre como tatuador o tatuadora'}
        <input value={f.studio} onChange={(e) => { const v = e.target.value; setF((x) => ({ ...x, studio: v, slug: x.slug && x.slug !== slugify(x.studio) ? x.slug : slugify(v) })) }} />
      </label>
      <label>Tu Instagram<input value={f.instagram} placeholder="@tu.usuario" onChange={(e) => set('instagram', e.target.value)} /></label>
      <label>Comuna donde {isMimo ? 'atiendes' : 'tatúas'}<input value={f.city} onChange={(e) => set('city', e.target.value)} /></label>
      <label>Tu link<input value={f.slug} onChange={(e) => set('slug', slugify(e.target.value))} /></label>
      <div className="card"><span className="tiny mute">Así queda</span><b style={{ wordBreak: 'break-all' }}>{PUBLIC_URL.replace(/^https?:\/\//, '')}/t/<span style={{ color: 'var(--or)' }}>{f.slug || 'tu-nombre'}</span></b></div>
      {err && <p className="small" role="alert" style={{ color: 'var(--bad)' }}>{err}</p>}
      <button className="btn or full" disabled={!f.name.trim() || !f.studio.trim() || f.slug.length < 3} onClick={() => { setErr(''); setPaso(3) }}>Seguir</button>
    </main>
  )

  if (paso === 3) return (
    <main className="app auth">
      <Puntos paso={3} />
      <h1>¿Por dónde cotizas?</h1>
      <p className="mute small">Tu forma de trabajar no cambia. {BRAND.name} solo lee y anota: la IA nunca responde ni escribe por ti.</p>
      <label>Tu número de WhatsApp Business<input inputMode="tel" autoComplete="tel" placeholder="56912345678" value={f.whatsapp} onChange={(e) => set('whatsapp', e.target.value.replace(/\D/g, ''))} /></label>
      <label className="row between toggle-row">
        <span><b>También cotizo por Instagram</b><br /><span className="tiny mute">Mensajes directos</span></span>
        <input type="checkbox" className="switch" checked={porIg} onChange={(e) => setPorIg(e.target.checked)} />
      </label>
      {porIg && <div className="note">Pon en tu bio el link gratis de WhatsApp Business (wa.me/{f.whatsapp || '569…'}) y lleva ahí las cotizaciones. Así la app las puede leer.</div>}
      <button className="btn or full" disabled={f.whatsapp.length < 8} onClick={() => setPaso(4)}>Seguir</button>
      <button className="btn ghost full" onClick={() => setPaso(2)}>Volver</button>
    </main>
  )

  if (paso === 4) return (
    <main className="app auth">
      <Puntos paso={4} />
      <h1>Tus avisos</h1>
      <p className="mute small">Los escribes tú y eliges cuáles salen. Llegan gratis a una tarjeta en el celular de tu cliente. Después puedes cambiar cuándo salen y sumar WhatsApp en tu perfil.</p>
      <VerComoLeLlega titulo="Mira cómo le llegan a tu cliente" avisos={avisos} artista={f.studio || f.name} />
      <div className="stack">
        {avisos.map((a, i) => (
          <div key={a.id} className="card" style={{ opacity: a.on ? 1 : 0.6 }}>
            <label className="row between toggle-row" style={{ color: 'var(--bone)' }}>
              <span><b>{a.nombre}</b><br /><span className="tiny mute">{cuando(a)}</span></span>
              <input type="checkbox" className="switch" checked={a.on} onChange={(e) => setAvisos(avisos.map((x, j) => j === i ? { ...x, on: e.target.checked } : x))} />
            </label>
            {a.on && <label><span className="tiny">Lo que le llega (lo escribes tú)</span>
              <textarea style={{ minHeight: 76 }} maxLength={300} value={a.texto} onChange={(e) => setAvisos(avisos.map((x, j) => j === i ? { ...x, texto: e.target.value } : x))} />
            </label>}
          </div>
        ))}
      </div>
      {err && <p className="small" role="alert" style={{ color: 'var(--bad)' }}>{err}</p>}
      <button className="btn or full" disabled={guardando} onClick={guardar}>{guardando ? 'Guardando…' : 'Guardar avisos'}</button>
      <button className="btn ghost full" onClick={() => setPaso(3)}>Volver</button>
    </main>
  )

  return (
    <main className="app auth">
      <Puntos paso={5} />
      <h1>¡Listo! Este es tu grupo</h1>
      <p className="mute small">Tus clientes escanean el QR o abren tu link, dejan su nombre y guardan la tarjeta en su celular.</p>
      <div className="card bone" style={{ justifyItems: 'center', textAlign: 'center' }}>
        <div className="qr" style={{ padding: 0 }}>{qr && <img src={qr} alt={`Código QR de ${link}`} />}</div>
        <b style={{ wordBreak: 'break-all' }}>{link.replace(/^https?:\/\//, '')}</b>
      </div>
      <div className="kpis">
        <button className="btn ghost sm" onClick={() => navigator.clipboard?.writeText(link)}>Copiar link</button>
        <a className="btn ghost sm" href={qr} download={`${BRAND.id}-qr-${f.slug}.png`}>Descargar QR</a>
      </div>
      <div className="note">Idea: ponlo en tu bio, imprímelo para tu mesón y mándalo a quienes ya {isMimo ? 'atendiste' : 'tatuaste'}.</div>
      <button className="btn or full" onClick={terminar}>Ir a mi día</button>
    </main>
  )
}
