import { useState } from 'react'
import { VerComoLeLlega } from './ComoLeLlega'
import { useApp } from '../state'
import { oficioDe, palabras } from '../lib/oficios'
import { BRAND } from '../brand/brand'
import { type Aviso, type AutoMessages, type Momento, type Unidad } from '../lib/types'
import { uid, clp } from '../lib/format'
import { costoAviso, costoMensual, esPromo, tatuajesAlMes, WA_PROMO } from '../lib/costos'

const UNIDADES: { k: Unidad; t: string }[] = [{ k: 'horas', t: 'horas' }, { k: 'dias', t: 'días' }, { k: 'meses', t: 'meses' }]
const momentos = (despues: string): { k: Momento; t: string }[] => [{ k: 'despues_tatuaje', t: despues }, { k: 'antes_cita', t: 'antes de la cita' }]

function AvisoCard({ a, set, remove, despues }: { a: Aviso; set: (a: Aviso) => void; remove: () => void; despues: string }) {
  return (
    <div className="card" style={{ gap: 10, opacity: a.on ? 1 : 0.6 }}>
      <div className="row between">
        <input aria-label="Nombre del aviso" value={a.nombre} onChange={(e) => set({ ...a, nombre: e.target.value })} style={{ fontWeight: 800, padding: '8px 12px' }} />
        <input type="checkbox" aria-label="Activo" checked={a.on} onChange={(e) => set({ ...a, on: e.target.checked })} style={{ width: 26, height: 26, flex: 'none', accentColor: 'var(--or)' }} />
      </div>
      <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
        <input aria-label="Cantidad" inputMode="numeric" value={a.cantidad} style={{ width: 70 }}
          onChange={(e) => set({ ...a, cantidad: Math.max(1, Math.min(999, Number(e.target.value.replace(/\D/g, '')) || 1)) })} />
        <select aria-label="Unidad" value={a.unidad} onChange={(e) => set({ ...a, unidad: e.target.value as Unidad })} style={{ width: 110 }}>
          {UNIDADES.map((u) => <option key={u.k} value={u.k}>{u.t}</option>)}
        </select>
        <select aria-label="Momento" value={a.momento} onChange={(e) => set({ ...a, momento: e.target.value as Momento })} style={{ flex: 1, minWidth: 180 }}>
          {momentos(despues).map((m) => <option key={m.k} value={m.k}>{m.t}</option>)}
        </select>
      </div>
      <label>Lo que le llega a tu cliente (lo escribes tú)
        <textarea style={{ minHeight: 76 }} value={a.texto} maxLength={300} onChange={(e) => set({ ...a, texto: e.target.value })} />
      </label>
      <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
        <span className="pill ok">Tarjeta · $0</span>
        <label className="row" style={{ color: 'var(--bone)', fontWeight: 700, gap: 8 }}>
          <input type="checkbox" checked={!!a.wa} onChange={(e) => set({ ...a, wa: e.target.checked })} style={{ width: 22, height: 22, flex: 'none', accentColor: '#25D366' }} />
          También por WhatsApp <span className="mute" style={{ fontWeight: 400 }}>≈{clp(costoAviso(a))} c/u{esPromo(a) ? ' (Meta lo cuenta como promo)' : ''}</span>
        </label>
      </div>
      <button className="btn ghost sm" style={{ alignSelf: 'flex-start' }} onClick={remove}>Quitar aviso</button>
    </div>
  )
}

/** El tatuador escribe sus avisos y elige cuándo salen. Le llegan al cliente por Wallet y WhatsApp, solo con su permiso. */
export function AutoMessagesSettings() {
  const { db, run } = useApp()
  const [porMes, setPorMes] = useState(() => (db ? tatuajesAlMes(db) : 8))
  const [a, setA] = useState<AutoMessages>(() => {
    const cur = db?.artist.auto as Partial<AutoMessages> | undefined
    return { avisos: Array.isArray(cur?.avisos) ? cur!.avisos : oficioDe(db?.artist.oficio).auto.avisos, cupo: cur?.cupo ?? true, cupoWa: cur?.cupoWa ?? false }
  })
  if (!db) return null
  const costo = costoMensual(a, porMes)
  const p = palabras(db.artist.oficio)
  const setAviso = (i: number, v: Aviso) => setA({ ...a, avisos: a.avisos.map((x, j) => (j === i ? v : x)) })
  return (
    <div className="stack">
      <p className="small mute">Tú sigues cotizando y respondiendo por WhatsApp como siempre: la IA solo lee el chat para anotar, nunca escribe por ti. Estos avisos los escribes tú y eliges cuándo salen. Le llegan a tu cliente como notificación de su tarjeta (Wallet), gratis y solo si aceptó. Si quieres, puedes mandar alguno también por WhatsApp.</p>
      <VerComoLeLlega titulo="Ver cómo le llegan estos avisos" />
      {a.avisos.map((av, i) => (
        <AvisoCard key={av.id} despues={p.despues} a={av} set={(v) => setAviso(i, v)} remove={() => setA({ ...a, avisos: a.avisos.filter((_, j) => j !== i) })} />
      ))}
      <button className="btn ghost full" onClick={() => setA({ ...a, avisos: [...a.avisos, { id: uid(), nombre: 'Nuevo aviso', texto: '', momento: 'despues_tatuaje', cantidad: 1, unidad: 'dias', on: true }] })}>
        + Agregar aviso
      </button>
      <div className="card">
        <label className="row between" style={{ color: 'var(--bone)', fontSize: 16, fontWeight: 800 }}>
          <span>Cupo liberado</span>
          <input type="checkbox" checked={a.cupo} onChange={(e) => setA({ ...a, cupo: e.target.checked })} style={{ width: 26, height: 26, accentColor: 'var(--or)' }} />
        </label>
        <span className="small mute">Si se cancela una cita, avisamos el espacio libre a quienes aceptaron recibir avisos.</span>
        <label className="row" style={{ color: 'var(--bone)', fontWeight: 700, gap: 8 }}>
          <input type="checkbox" checked={!!a.cupoWa} disabled={!a.cupo} onChange={(e) => setA({ ...a, cupoWa: e.target.checked })} style={{ width: 22, height: 22, flex: 'none', accentColor: '#25D366' }} />
          <span>También por WhatsApp <span className="mute" style={{ fontWeight: 400 }}>· ≈{clp(WA_PROMO)} por persona avisada</span></span>
        </label>
      </div>
      <div className="card line"><b>Descuentos y novedades</b><span className="small mute">Los escribes cuando quieras desde Clientes → Enviar aviso, y eliges el día y la hora. Máximo uno al mes por cliente.</span></div>
      <div className="card li" style={{ gap: 6 }}>
        <b>¿Cuánto te cuesta?</b>
        <span className="small">Por la tarjeta: <b>$0</b>, siempre.</span>
        <span className="small">Por WhatsApp: {costo.porCliente === 0 ? <b>$0, no tienes avisos por WhatsApp</b> : <><b>≈{clp(costo.total)} al mes</b> (≈{clp(costo.porCliente)} por cliente)</>}.</span>
        <label className="row" style={{ color: 'var(--ink)', gap: 8 }}>{p.Servicios} que haces al mes
          <input inputMode="numeric" aria-label={`${p.Servicios} al mes`} value={porMes} style={{ width: 70, padding: '6px 10px' }}
            onChange={(e) => setPorMes(Math.max(1, Math.min(300, Number(e.target.value.replace(/\D/g, '')) || 1)))} /></label>
        <span className="tiny mute">WhatsApp lo cobra Meta directo a la tarjeta que pongas en tu WhatsApp Business, no {BRAND.name}. Valores aproximados.</span>
      </div>
      <button className="btn or full" onClick={() => run((s) => s.updateArtist({ auto: a }), 'Avisos guardados')}>Guardar avisos</button>
    </div>
  )
}
