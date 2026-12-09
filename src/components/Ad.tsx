import { Link } from 'react-router-dom'
import { useApp } from '../state'
/** Espacio publicitario del plan Gratis. En producción se reemplaza por AdSense/AdMob (ver docs/PASOS.md). */
export function Ad({ slot }: { slot: string }) {
  const { db } = useApp()
  if (!db || db.artist.plan !== 'free') return null
  return (
    <div className="ad" data-ad-slot={slot}>
      <span>Publicidad · espacio para anuncio</span>
      <Link to="/planes" className="btn ghost sm">Quitar anuncios</Link>
    </div>
  )
}
