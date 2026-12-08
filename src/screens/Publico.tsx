// Página pública del tatuador (link en la bio / QR). La ve el CLIENTE, sin descargar nada.
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { demoStore, demoJoin } from '../data/demoStore'
import { Mark, Wordmark } from '../brand/Logo'
import { I } from '../components/Icons'
import { waLink } from '../lib/format'
import { WalletCard } from '../components/WalletCard'
import { PUBLIC_URL } from '../lib/supabase'
import { palabras, type Oficio } from '../lib/oficios'
import { BRAND } from '../brand/brand'

interface PubArtist { slug: string; name: string; studio: string; city: string; whatsapp: string; instagram?: string; bio?: string; stamps_for_reward: number; reward_text: string; plan: string; oficio?: Oficio }

export default function Publico() {
  const { slug = '' } = useParams()
  const [a, setA] = useState<PubArtist | null | 'loading'>('loading')
  const [step, setStep] = useState<'home' | 'save' | 'saved'>('home')
  const [f, setF] = useState({ name: '', phone: '', rem: true, promo: false })
  const [err, setErr] = useState('')
  const [walletToken, setWalletToken] = useState<string | null>(null)
  const [walletMsg, setWalletMsg] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    (async () => {
      if (supabase) {
        const { data } = await supabase.rpc('public_artist', { p_slug: slug })
        setA((data as PubArtist[] | null)?.[0] ?? null)
      } else {
        const db = await demoStore.load()
        const x = db.artist
        setA(x.slug === slug ? { slug: x.slug, name: x.name, studio: x.studio, city: x.city, whatsapp: x.whatsapp, instagram: x.instagram, bio: x.bio, stamps_for_reward: x.stampsForReward, reward_text: x.rewardText, plan: x.plan, oficio: x.oficio } : null)
      }
    })()
  }, [slug])

  if (a === 'loading') return <main className="app" />
  if (!a) return <main className="app"><div className="card line empty">No encontramos este perfil. Revisa el link.</div></main>

  const save = async () => {
    setErr('')
    const phone = f.phone.replace(/\D/g, '')
    if (f.name.trim().length < 2 || phone.length < 8) { setErr('Completa tu nombre y WhatsApp.'); return }
    if (supabase) {
      const { data, error } = await supabase.rpc('public_join', { p_slug: slug, p_name: f.name, p_phone: phone, p_reminders: f.rem, p_promos: f.promo })
      if (error) { setErr('No pudimos guardarte. Intenta de nuevo.'); return }
      setWalletToken(typeof data === 'string' ? data : null)
    } else {
      demoJoin(f.name.trim(), phone, f.rem, f.promo)
    }
    setStep('saved')
  }

  const saveWallet = async () => {
    setWalletMsg('')
    if (!supabase || !walletToken) { setWalletMsg('Esto es una demo: así se verá tu tarjeta en Google Wallet. En la versión real se guarda en tu celular con un toque.'); return }
    setBusy(true)
    const { data, error } = await supabase.functions.invoke('wallet-save', { body: { token: walletToken } })
    setBusy(false)
    if (error || !data?.url) { setWalletMsg('La tarjeta de Google Wallet todavía no está lista. Te avisamos apenas se pueda guardar.'); return }
    location.href = data.url
  }

  const quote = waLink(a.whatsapp, `Hola ${a.name}! Te escribo desde tu link de ${BRAND.name}. ${palabras(a.oficio).cotizar}`)

  return (
    <main className="app pub" style={{ paddingBottom: 40 }}>
      <header className="top"><div className="brand"><Mark size={26} /><Wordmark className="wm" height={14} /></div></header>
      <div className="card or" style={{ gap: 6 }}>
        <span className="small mute">{a.city}</span>
        <h1>{a.studio || a.name}</h1>
        <span>por {a.name}{a.instagram ? ` · @${a.instagram}` : ''}</span>
        {a.bio && <p className="small" style={{ marginTop: 6 }}>{a.bio}</p>}
      </div>

      {step === 'home' && <div className="stack" style={{ marginTop: 14 }}>
        <a className="btn wa full" href={quote} target="_blank" rel="noreferrer">{I.wa} {palabras(a.oficio).boton}</a>
        <button className="btn li full" onClick={() => setStep('save')}>Unirme al grupo de {a.name}</button>
        <div className="card">
          <b>Tarjeta de sellos</b>
          <div className="stamps" style={{ color: 'var(--li)' }}>{Array.from({ length: a.stamps_for_reward }, (_, i) => <i key={i} />)}</div>
          <span className="small mute">Al completar {a.stamps_for_reward} sellos: {a.reward_text}.</span>
        </div>
        <p className="tiny mute" style={{ textAlign: 'center' }}>No necesitas descargar ninguna app.</p>
      </div>}

      {step === 'save' && <div className="stack" style={{ marginTop: 14 }}>
        <h2>Únete al grupo de {a.name}</h2>
        <p className="small mute">Te llegan sus avisos al celular: cuidados, cupos libres y descuentos. Sin descargar nada.</p>
        <label>Tu nombre<input autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label>Tu WhatsApp<input inputMode="tel" autoComplete="tel" placeholder="+56 9 …" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
        <label className="row" style={{ color: 'var(--bone)', fontWeight: 600 }}><input type="checkbox" style={{ width: 22 }} checked={f.rem} onChange={(e) => setF({ ...f, rem: e.target.checked })} />Quiero avisos de mis citas y cuidados de mi tatuaje</label>
        <label className="row" style={{ color: 'var(--bone)', fontWeight: 600 }}><input type="checkbox" style={{ width: 22 }} checked={f.promo} onChange={(e) => setF({ ...f, promo: e.target.checked })} />Quiero enterarme de cupos libres y descuentos</label>
        <button className="btn or full" onClick={save}>Unirme</button>
        {err && <p className="small" style={{ color: 'var(--bad)' }}>{err}</p>}
        <p className="tiny mute">Tus datos sólo los ve {a.name}. Puedes darte de baja cuando quieras respondiendo "BAJA".</p>
      </div>}

      {step === 'saved' && <div className="stack" style={{ marginTop: 14 }}>
        <div className="card li"><h2>¡Ya estás en el grupo de {a.name}! 🖤</h2><span className="small mute">Sus avisos te llegarán al celular, solo los que aceptaste. Puedes cerrar esta página.</span></div>
        <WalletCard studio={a.studio || a.name} clientName={f.name.trim() || 'Tu nombre'} stamps={0} goal={a.stamps_for_reward} reward={a.reward_text}
          link={`${PUBLIC_URL}/t/${a.slug}`} aviso="Aquí te llegan sus avisos: cuidados, cupos libres y descuentos." />
        <button className="btn gw full" disabled={busy} onClick={saveWallet}>Guardar en Google Wallet</button>
        {walletMsg && <p className="small mute">{walletMsg}</p>}
        <p className="tiny mute" style={{ textAlign: 'center' }}>Apple Wallet llega pronto. Mientras tanto, en iPhone los avisos te llegan por WhatsApp si {a.name} lo tiene activado.</p>
        <a className="btn wa full" href={quote} target="_blank" rel="noreferrer">{I.wa} Cotizar ahora</a>
      </div>}
    </main>
  )
}
