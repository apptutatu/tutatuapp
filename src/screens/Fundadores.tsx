// Fundadores: la página a la que lleva el QR de la convención. No pide login.
// El botón abre el formulario de Google (VITE_FUNDADORES_FORM). Si aún no está, abre WhatsApp con un mensaje listo.
import { Mark, Wordmark } from '../brand/Logo'
import { BRAND } from '../brand/brand'

const FORM = (import.meta.env.VITE_FUNDADORES_FORM as string | undefined)?.trim()
const WA = (import.meta.env.VITE_FUNDADORES_WA as string | undefined)?.trim() || '56971087168'
const MENSAJE = `Hola! Quiero ser fundador/a de ${BRAND.name} y tener 3 meses de Pro gratis. Mi Instagram es: `

export const enlaceFundadores = () => FORM || `https://wa.me/${WA}?text=${encodeURIComponent(MENSAJE)}`

const INCLUYE = [
  'Clientes sin límite, guardados como tarjeta en su celular',
  'Tus cotizaciones en orden, sin cambiar cómo trabajas hoy',
  'Avisos automáticos que tú escribes y tú decides cuándo salen',
  'IA que lee tus chats y arma las fichas (nunca habla por ti)',
  'WhatsApp incluido',
]

export default function Fundadores() {
  return (
    <main className="app auth bienvenida" style={{ gap: 26, minHeight: '100dvh', height: 'auto' }}>
      <div className="orb" aria-hidden="true" style={{ width: 340, height: 340, right: -150, top: -40, background: 'radial-gradient(circle at 40% 40%, var(--li) 0%, var(--or) 45%, transparent 72%)', filter: 'blur(18px)' }} />
      <div className="row" style={{ gap: 12, color: 'var(--or)', position: 'relative', paddingTop: 8 }}><Mark size={40} /><Wordmark className="wm" height={20} /></div>

      <div className="stack" style={{ gap: 14, position: 'relative' }}>
        <span className="pill" style={{ alignSelf: 'flex-start', justifySelf: 'start', width: 'fit-content', background: 'var(--li)', color: 'var(--ink)', fontWeight: 800 }}>Solo 30 cupos</span>
        <h1 className="thin auth-hero" style={{ fontSize: 'clamp(34px, 10vw, 48px)' }}>Únete a los fundadores:<br /><span style={{ fontWeight: 700, color: 'var(--or)' }}>3 meses de Pro gratis.</span></h1>
        <p className="mute">¿Sientes que si no pagas anuncios, tu perfil no se muestra? Con {BRAND.name} tienes tus cotizaciones en orden y tus clientes reciben tus avisos directo en su celular.</p>
      </div>

      <section className="card" style={{ position: 'relative' }} aria-labelledby="incluye">
        <h2 id="incluye" style={{ fontSize: 17, marginBottom: 10 }}>Lo que trae Pro</h2>
        <ul className="stack" style={{ gap: 8, listStyle: 'none', padding: 0, margin: 0 }}>
          {INCLUYE.map((t) => <li key={t} className="row" style={{ gap: 10, alignItems: 'flex-start' }}><span aria-hidden="true" style={{ color: 'var(--li)', fontWeight: 800 }}>✓</span><span>{t}</span></li>)}
        </ul>
      </section>

      <div className="stack" style={{ gap: 10, position: 'relative' }}>
        <a className="btn or full" style={{ justifyContent: 'space-between', paddingLeft: 24, textDecoration: 'none' }} href={enlaceFundadores()} target="_blank" rel="noopener">
          Quiero ser fundador/a <span className="flecha" aria-hidden="true">→</span>
        </a>
        <p className="tiny mute" style={{ textAlign: 'center' }}>
          Sin tarjeta. Los 3 meses parten el día que la app salga; después eliges un plan o sigues gratis, sin perder nada. Tus clientes nunca pagan.
        </p>
        <a className="btn ghost full" style={{ textDecoration: 'none' }} href={import.meta.env.BASE_URL}>Ver la demo</a>
      </div>
    </main>
  )
}
