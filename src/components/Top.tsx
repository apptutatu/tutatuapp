import { Mark, Wordmark } from '../brand/Logo'
import { useApp } from '../state'
export function Top({ right }: { right?: React.ReactNode }) {
  const { mode } = useApp()
  return (
    <header className="top">
      <div className="brand"><Mark size={30} /><Wordmark className="wm" height={18} /></div>
      <div className="row">{right}{mode === 'demo' && <span className="badge demo" title="Datos de ejemplo guardados en este navegador">Demo</span>}</div>
    </header>
  )
}
