// MIMO, modo demo: antes de mostrar la app, la persona elige su oficio.
import { useApp } from '../state'
import { Mark, Wordmark } from '../brand/Logo'
import { lemaDe } from '../brand/brand'
import { OFICIOS, OFICIOS_MIMO } from '../lib/oficios'

export default function ElegirOficio({ onDone }: { onDone: () => void }) {
  const { run } = useApp()
  return (
    <main className="app stack" style={{ paddingTop: 48 }}>
      <div className="row" style={{ gap: 10, color: 'var(--or)' }}><Mark size={34} /><Wordmark className="wm" height={22} /></div>
      <h1>¿A qué te dedicas?</h1>
      <p className="mute">{lemaDe()} Elige tu oficio y te mostramos la app con ejemplos de tu día a día.</p>
      <div className="oficios">
        {OFICIOS_MIMO.map((o) => (
          <button key={o} className="card tap oficio" onClick={async () => { await run((s) => s.reset!(o)); onDone() }}>
            <span className="oficio-emoji" aria-hidden="true">{OFICIOS[o].emoji}</span>
            <b>{OFICIOS[o].p.oficio}</b>
            <span className="small mute">{OFICIOS[o].demo.studio}</span>
          </button>
        ))}
      </div>
      <p className="tiny mute">Es una demo con datos de ejemplo: no le escribe a nadie de verdad. Puedes cambiar de oficio después en tu perfil.</p>
    </main>
  )
}
