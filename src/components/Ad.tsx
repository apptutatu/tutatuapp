import { useApp } from '../state'
/** Espacio publicitario del plan Gratis. En producción se reemplaza por AdSense/AdMob (ver docs/PASOS.md). */
export function Ad({ slot }: { slot: string }) {
  const { db } = useApp()
  if (!db || db.artist.plan !== 'free') return null
  return (
    <div className="ad" data-ad-slot={slot}>
      <span>Publicidad · espacio para anuncio</span>
      <a href={`${import.meta.env.BASE_URL}perfil#planes`} className="pill">Quitar anuncios</a>
    </div>
  )
}
