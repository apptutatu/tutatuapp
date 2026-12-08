import { NavLink } from 'react-router-dom'
import { I } from './Icons'
import { Mark, Wordmark } from '../brand/Logo'
import { lemaDe } from '../brand/brand'
import { useApp } from '../state'
// En el celular: barra flotante abajo. En el computador: menú lateral (ver styles.css).
const tabs = [
  { to: '/', label: 'Hoy', icon: I.home, end: true },
  { to: '/chats', label: 'Chats', icon: I.chat },
  { to: '/agenda', label: 'Agenda', icon: I.cal },
  { to: '/clientes', label: 'Clientes', icon: I.users },
  { to: '/anio', label: 'Tu año', icon: I.chart, desk: true },
  { to: '/perfil', label: 'Perfil', icon: I.user },
]
export function Nav() {
  const lema = lemaDe(useApp().db?.artist.oficio)
  return (
    <nav className="nav" aria-label="Secciones">
      <div className="nav-brand"><Mark size={30} /><Wordmark className="wm" height={18} /></div>
      {tabs.map((t) => (
        <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => [isActive ? 'active' : '', t.desk ? 'desk' : ''].join(' ').trim()}>
          {t.icon}
          <span>{t.label}</span>
        </NavLink>
      ))}
      <p className="nav-foot">{lema}</p>
    </nav>
  )
}
