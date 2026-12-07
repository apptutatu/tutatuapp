import { NavLink } from 'react-router-dom'
import { I } from './Icons'
const tabs = [
  { to: '/', label: 'Hoy', icon: I.home, end: true },
  { to: '/chats', label: 'Chats', icon: I.chat },
  { to: '/agenda', label: 'Agenda', icon: I.cal },
  { to: '/clientes', label: 'Clientes', icon: I.users },
  { to: '/perfil', label: 'Perfil', icon: I.user },
]
export function Nav() {
  return (
    <nav className="nav" aria-label="Secciones">
      {tabs.map((t) => (
        <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => (isActive ? 'active' : '')}>
          {t.icon}
          <span>{t.label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
