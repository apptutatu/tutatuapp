// "Así le llega a tu cliente": un celular animado que muestra cómo aparece un aviso tuyo
// en la pantalla de tu cliente (notificación de Wallet con el logo de su tarjeta) y cómo se ve la tarjeta al abrirla.
// Usa tus propios avisos, para que veas exactamente lo que vas a mandar.
import { useEffect, useState } from 'react'
import { useApp } from '../state'
import { Sheet } from './Sheet'
import { Mark } from '../brand/Logo'
import { BRAND } from '../brand/brand'
import { oficioDe } from '../lib/oficios'
import type { Aviso } from '../lib/types'

const PASOS = 3 // 0: pantalla bloqueada · 1: llega el aviso · 2: abre la tarjeta
const DUR = [1200, 3600, 3800]

type SO = 'ios' | 'android'

/** Ícono genérico de billetera (sin logos de Apple ni Google). */
const IconoWallet = () => (
  <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="3" fill="none" stroke="currentColor" strokeWidth="2.2" /><path d="M3 10h18" stroke="currentColor" strokeWidth="2.2" /><circle cx="16.5" cy="14.5" r="1.4" fill="currentColor" /></svg>
)

function Celular({ aviso, paso, artista, goal, so }: { aviso: Aviso; paso: number; artista: string; goal: number; so: SO }) {
  const hora = new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false })
  return (
    <div className="cel" aria-hidden="true">
      <div className="cel-isla" />
      <div className="cel-hora">{hora}</div>
      <div className="cel-fecha">{new Date().toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
      {paso >= 1 && (
        <div className={`cel-notif ${so} ${paso === 2 ? 'tocada' : ''}`}>
          <div className="cel-app"><span className="cel-wallet"><IconoWallet /></span>{so === 'ios' ? 'WALLET' : 'Google Wallet'}<span className="cel-ahora">ahora</span></div>
          <div className="row" style={{ gap: 9, alignItems: 'flex-start' }}>
            <span className="cel-ico"><Mark size={18} /></span>
            <span className="cel-txt"><b>{artista}</b><br />{aviso.texto || 'Tu aviso va aquí.'}</span>
          </div>
        </div>
      )}
      {paso === 2 && (
        <div className="cel-tarjeta">
          <div className="row between"><b>{artista}</b><span className="tiny" style={{ fontWeight: 800 }}>{BRAND.name}</span></div>
          <div><span className="tiny" style={{ fontWeight: 700, opacity: .75 }}>Cliente</span><div className="thin" style={{ fontSize: 22 }}>Camila F.</div></div>
          <div className="stamps" style={{ color: 'var(--ink)' }}>{Array.from({ length: goal }, (_, i) => <i key={i} className={i < 2 ? 'on' : ''} />)}</div>
          <div className="cel-ultimo"><span className="tiny" style={{ fontWeight: 700, opacity: .75 }}>Mensaje nuevo</span><span className="small">{aviso.texto}</span></div>
        </div>
      )}
    </div>
  )
}

export function ComoLeLlega({ onClose, avisos: propios, artista }: { onClose: () => void; avisos?: Aviso[]; artista?: string }) {
  const { db } = useApp()
  const avisos = (propios ?? db?.artist.auto?.avisos ?? oficioDe(db?.artist.oficio).auto.avisos).filter((a) => a.on && a.texto.trim())
  const lista = avisos.length ? avisos : oficioDe(db?.artist.oficio).auto.avisos
  const [i, setI] = useState(0)
  const [paso, setPaso] = useState(0)
  const [so, setSo] = useState<SO>(() => /iphone|ipad|mac/i.test(typeof navigator !== 'undefined' ? navigator.userAgent : '') ? 'ios' : 'android')
  const quieto = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  useEffect(() => {
    if (quieto) { setPaso(2); return }
    const t = setTimeout(() => {
      if (paso + 1 < PASOS) setPaso(paso + 1)
      else { setPaso(0); setI((x) => (x + 1) % lista.length) }
    }, DUR[paso])
    return () => clearTimeout(t)
  }, [paso, quieto, lista.length])
  const a = lista[i % lista.length]
  const nombre = artista || db?.artist.studio || db?.artist.name || 'Tu nombre'
  const cambiar = (d: number) => { setI((x) => (x + d + lista.length) % lista.length); setPaso(quieto ? 2 : 1) }
  return (
    <Sheet onClose={onClose} label="Así le llega a tu cliente">
      <h2>Así le llega a tu cliente</h2>
      <p className="small mute">Tus avisos le llegan como notificación de la billetera de su celular (Wallet), con el nombre y el logo de tu tarjeta. Al tocarla, se abre tu tarjeta con el mensaje. No tiene que descargar nada y es gratis.</p>
      <div className="seg" role="group" aria-label="Tipo de celular">
        <button aria-pressed={so === 'ios'} className={so === 'ios' ? 'on' : ''} onClick={() => { setSo('ios'); setPaso(quieto ? 2 : 1) }}>iPhone</button>
        <button aria-pressed={so === 'android'} className={so === 'android' ? 'on' : ''} onClick={() => { setSo('android'); setPaso(quieto ? 2 : 1) }}>Android</button>
      </div>
      <Celular aviso={a} paso={paso} artista={nombre} goal={db?.artist.stampsForReward ?? 5} so={so} />
      <div className="row between">
        <button className="btn ghost sm" onClick={() => cambiar(-1)} aria-label="Aviso anterior">←</button>
        <span className="small" style={{ textAlign: 'center' }} aria-live="polite"><b>{a.nombre}</b><br /><span className="tiny mute">Aviso {i % lista.length + 1} de {lista.length} · lo escribiste tú</span></span>
        <button className="btn ghost sm" onClick={() => cambiar(1)} aria-label="Aviso siguiente">→</button>
      </div>
      <p className="tiny mute" style={{ textAlign: 'center' }}>{so === 'ios' ? 'En iPhone llega desde Apple Wallet.' : 'En Android llega desde Google Wallet.'} Si tu cliente apaga las notificaciones de la tarjeta, el mensaje igual queda guardado en ella.</p>
      <button className="btn or full" onClick={onClose}>Entendido</button>
    </Sheet>
  )
}

/** Tarjeta de entrada: un celular chico con un aviso que va llegando. Abre el ejemplo completo. */
export function VerComoLeLlega({ titulo = '¿Cómo les llegan tus avisos a tus clientes?', avisos, artista }: { titulo?: string; avisos?: Aviso[]; artista?: string }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <>
      <button className="card como-llega" onClick={() => setAbierto(true)}>
        <span className="mini-cel" aria-hidden="true"><span className="mini-notif" /></span>
        <span style={{ display: 'grid', gap: 4, textAlign: 'left' }}>
          <b>{titulo}</b>
          <span className="small mute">Mira en un celular cómo le aparece cada aviso tuyo y cómo se ve su tarjeta.</span>
          <span className="small" style={{ color: 'var(--or)', fontWeight: 800 }}>▶ Ver el ejemplo</span>
        </span>
      </button>
      {abierto && <ComoLeLlega onClose={() => setAbierto(false)} avisos={avisos} artista={artista} />}
    </>
  )
}
