// Si se corta internet: tus fichas se siguen viendo y la app se pone al día sola al volver.
import { useEffect, useState } from 'react'
import { BRAND } from '../brand/brand'

export function SinInternet() {
  const [online, setOnline] = useState(() => typeof navigator === 'undefined' || navigator.onLine)
  const [oculto, setOculto] = useState(false)
  useEffect(() => {
    const on = () => { setOnline(true); setOculto(false) }
    const off = () => setOnline(false)
    addEventListener('online', on); addEventListener('offline', off)
    return () => { removeEventListener('online', on); removeEventListener('offline', off) }
  }, [])
  if (online || oculto) return null
  return (
    <div className="offline" role="alertdialog" aria-labelledby="sin-internet">
      <div>
        <div style={{ width: 96, height: 96, borderRadius: 28, background: 'var(--glass2)', border: '1px solid var(--line)', color: 'var(--or)', display: 'grid', placeItems: 'center' }}>
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 8.8a15 15 0 0 1 4.2-2.6M9.5 5.2A15 15 0 0 1 22 8.8M5 12.5a10 10 0 0 1 3.4-2M13 9.9a10 10 0 0 1 6 2.6M8.5 16a5 5 0 0 1 7 0" /><path d="M12 20h.01" /><path d="M3 3l18 18" /></svg>
        </div>
        <h1 id="sin-internet">Sin internet</h1>
        <p className="mute">Tus fichas y tu agenda se ven igual. Cuando vuelva la conexión, la app se pone al día sola.</p>
        <div className="card" style={{ textAlign: 'left', width: '100%' }}><b className="small">Mientras tanto</b><span className="small mute">Los avisos programados salen igual: los manda {BRAND.name}, no tu celular.</span></div>
        <button className="btn or full" onClick={() => { if (navigator.onLine) setOnline(true) }}>Reintentar</button>
        <button className="btn ghost full" onClick={() => setOculto(true)}>Ver mis fichas igual</button>
      </div>
    </div>
  )
}
