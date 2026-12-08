import { useState } from 'react'
import { useApp } from '../state'
import { AUTO_DEFAULT, type AutoMessages } from '../lib/types'

import type { ReactNode } from 'react'
function Row({ on, set, title, desc, children }: { on: boolean; set: (v: boolean) => void; title: string; desc: string; children?: ReactNode }) {
  return (
    <div className="card" style={{ gap: 8 }}>
      <label className="row between" style={{ color: 'var(--bone)', fontSize: 16, fontWeight: 800 }}>
        <span>{title}</span>
        <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} style={{ width: 26, height: 26, accentColor: '#FF5B1F' }} />
      </label>
      <span className="small mute">{desc}</span>
      {on && children}
    </div>
  )
}

/** El tatuador elige en qué momentos TUTATU le escribe a sus clientes. Nada más. */
export function AutoMessagesSettings() {
  const { db, run } = useApp()
  const [a, setA] = useState<AutoMessages>(() => ({ ...AUTO_DEFAULT, ...(db?.artist.auto ?? {}) }))
  if (!db) return null
  const num = (v: string) => Math.max(1, Math.min(365, Number(v.replace(/\D/g, '')) || 1))
  return (
    <div className="stack">
      <p className="small mute">Tú sigues cotizando y respondiendo por WhatsApp como siempre: la IA solo lee el chat para anotar, nunca escribe por ti. Aquí eliges los únicos momentos en que TUTATU les manda un aviso a tus clientes (solo a quienes dieron permiso).</p>
      <Row on={a.citaDiaAntes} set={(v) => setA({ ...a, citaDiaAntes: v })} title="El día antes de la cita" desc="Recordatorio de hora y de llegar comido e hidratado." />
      <Row on={a.cuidados.on} set={(v) => setA({ ...a, cuidados: { ...a.cuidados, on: v } })} title="Cuidados después del tatuaje" desc="Cómo cuidar el tatuaje recién hecho.">
        <div className="row"><label style={{ width: 120 }}>Días después<input inputMode="numeric" value={a.cuidados.dias} onChange={(e) => setA({ ...a, cuidados: { ...a.cuidados, dias: num(e.target.value) } })} /></label></div>
        <label>Mensaje<textarea style={{ minHeight: 70 }} value={a.cuidados.texto} onChange={(e) => setA({ ...a, cuidados: { ...a.cuidados, texto: e.target.value } })} /></label>
      </Row>
      <Row on={a.proximo.on} set={(v) => setA({ ...a, proximo: { ...a.proximo, on: v } })} title="¿Se viene el próximo?" desc="Un recordatorio de que sigues ahí, un tiempo después del tatuaje.">
        <div className="row"><label style={{ width: 120 }}>Días después<input inputMode="numeric" value={a.proximo.dias} onChange={(e) => setA({ ...a, proximo: { ...a.proximo, dias: num(e.target.value) } })} /></label></div>
        <label>Mensaje<textarea style={{ minHeight: 70 }} value={a.proximo.texto} onChange={(e) => setA({ ...a, proximo: { ...a.proximo, texto: e.target.value } })} /></label>
      </Row>
      <Row on={a.cupo} set={(v) => setA({ ...a, cupo: v })} title="Cupo liberado" desc="Si se cancela una cita, avisamos el espacio libre a quienes aceptaron recibir avisos." />
      <Row on={a.resena.on} set={(v) => setA({ ...a, resena: { ...a.resena, on: v } })} title="Pedir una reseña" desc="Una semana después, si quieres pedir una opinión." />
      <div className="card line"><b>Descuentos especiales</b><span className="small mute">Los mandas tú cuando quieras desde Clientes → Enviar campaña. Máximo uno al mes por cliente.</span></div>
      <button className="btn or full" onClick={() => run((s) => s.updateArtist({ auto: a }), 'Mensajes automáticos guardados')}>Guardar mensajes automáticos</button>
    </div>
  )
}
