import { useState } from 'react'
import type { Booking, Payment } from '../lib/types'
import { useApp } from '../state'
import { Sheet } from './Sheet'
import { balanceOf } from '../lib/engine'
import { clp, prettyDate } from '../lib/format'
import { I } from './Icons'
import { palabras } from '../lib/oficios'
import { BRAND } from '../brand/brand'

const METHODS: Payment['method'][] = ['transferencia', 'efectivo', 'tarjeta', 'otro']

/** Las dos únicas acciones manuales: confirmar abono, y confirmar pago final + sesión hecha. */
export function ConfirmSheet({ booking, kind, onClose, noticeId }: { booking: Booking; kind: 'abono' | 'pago'; onClose: () => void; noticeId?: string }) {
  const { db, run, toast } = useApp()
  const p = palabras(db?.artist.oficio)
  const client = db!.clients.find((c) => c.id === booking.clientId)
  const bal = balanceOf(db!, booking)
  const [amount, setAmount] = useState(String(kind === 'abono' ? booking.deposit : bal.due))
  const [method, setMethod] = useState<Payment['method']>('transferencia')
  const n = Number(amount.replace(/\D/g, '')) || 0

  const go = async () => {
    if (kind === 'abono') {
      await run((s) => s.confirmDeposit(booking.id, n, method), 'Abono confirmado · recordatorios programados ✨')
    } else {
      let rew = false
      await run(async (s) => { const r = await s.confirmSessionPaid(booking.id, n, method); rew = r.reward; return r }, 'Listo · sello sumado y cuidados programados 🖤')
      if (rew) toast(`🎉 ${client?.name ?? 'Tu cliente'} completó su tarjeta de sellos`)
    }
    onClose()
  }

  return (
    <Sheet onClose={onClose} label={kind === 'abono' ? 'Confirmar abono' : 'Confirmar pago y sesión'}>
      <h2>{kind === 'abono' ? '¿Te llegó el abono?' : `¿Te pagaron y ${p.hice === 'tatué' ? 'tatuaste' : 'atendiste'}?`}</h2>
      <p className="mute small">Revisa tu banco antes de confirmar. {BRAND.name} nunca da por pagado algo sólo porque lo dicen en el chat.</p>
      <div className="card">
        <div className="row between"><b>{client?.name}</b><span className="pill">{prettyDate(booking.date)}{booking.hour ? ` · ${booking.hour}` : ''}</span></div>
        <div className="mute small">{booking.title}</div>
        <dl className="facts">
          <dt>Total</dt><dd>{clp(bal.total)}{booking.discountPct ? ` (−${booking.discountPct}%)` : ''}</dd>
          <dt>Ya pagado</dt><dd>{clp(bal.paid)}</dd>
          <dt>Falta</dt><dd>{clp(bal.due)}</dd>
        </dl>
      </div>
      <label>Monto que recibiste
        <input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </label>
      <div className="seg" role="group" aria-label="Medio de pago">
        {METHODS.map((m) => <button key={m} className={m === method ? 'on' : ''} onClick={() => setMethod(m)}>{m}</button>)}
      </div>
      <button className="btn or full" disabled={kind === 'abono' && n <= 0} onClick={go}>
        {I.check}{kind === 'abono' ? `Recibí el abono de ${clp(n)}` : `Recibí ${clp(n)} y ${p.hice}`}
      </button>
      {noticeId && (
        <button className="btn ghost full" onClick={async () => { await run((s) => s.dismissNotice(noticeId), 'Aviso descartado'); onClose() }}>
          Todavía no me llega · descartar aviso
        </button>
      )}
      <p className="tiny mute">Al confirmar se actualizan solos: tus ingresos, el historial del cliente, sus sellos en la Wallet y los mensajes de seguimiento.</p>
    </Sheet>
  )
}

/** Editar una reserva y manejar excepciones (cambio de fecha, cancelación, devolución, no asistió). */
export function BookingSheet({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  const { db, run } = useApp()
  const p = palabras(db?.artist.oficio)
  const client = db!.clients.find((c) => c.id === booking.clientId)
  const [f, setF] = useState({ title: booking.title, price: String(booking.price), discountPct: String(booking.discountPct), deposit: String(booking.deposit), date: booking.date ?? '', hour: booking.hour ?? '' })
  const [mode, setMode] = useState<'edit' | 'cancel' | 'confirm-abono' | 'confirm-pago'>('edit')
  const [refund, setRefund] = useState('0')
  const num = (s: string) => Number(s.replace(/\D/g, '')) || 0
  const bal = balanceOf(db!, booking)

  if (mode === 'confirm-abono') return <ConfirmSheet booking={booking} kind="abono" onClose={onClose} />
  if (mode === 'confirm-pago') return <ConfirmSheet booking={booking} kind="pago" onClose={onClose} />

  const save = async () => {
    const dateChanged = f.date && (f.date !== (booking.date ?? '') || f.hour !== (booking.hour ?? ''))
    await run(async (s) => {
      let db = await s.updateBooking(booking.id, { title: f.title, price: num(f.price), discountPct: num(f.discountPct), deposit: num(f.deposit) })
      if (dateChanged) db = await s.rescheduleBooking(booking.id, f.date, f.hour || undefined)
      return db
    }, dateChanged && booking.status === 'agendado' ? 'Guardado · recordatorio movido a la nueva fecha' : 'Guardado')
    onClose()
  }

  return (
    <Sheet onClose={onClose} label="Reserva">
      <div className="row between"><h2>{client?.name}</h2><StatusPill s={booking.status} /></div>
      {mode === 'edit' && <>
        <label>{p.queSeHace}<input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
        <div className="kpis">
          <label>Precio<input inputMode="numeric" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></label>
          <label>Descuento %<input inputMode="numeric" value={f.discountPct} onChange={(e) => setF({ ...f, discountPct: e.target.value })} /></label>
          <label>Abono<input inputMode="numeric" value={f.deposit} onChange={(e) => setF({ ...f, deposit: e.target.value })} /></label>
          <label>Falta pagar<input disabled value={clp(bal.due)} /></label>
          <label>Fecha<input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></label>
          <label>Hora<input type="time" value={f.hour} onChange={(e) => setF({ ...f, hour: e.target.value })} /></label>
        </div>
        <button className="btn full" onClick={save}>Guardar cambios</button>
        {['cotizado', 'por_abonar'].includes(booking.status) && <button className="btn or full" onClick={() => setMode('confirm-abono')}>Recibí el abono</button>}
        {booking.status === 'agendado' && <button className="btn or full" onClick={() => setMode('confirm-pago')}>Recibí el pago y {p.hice}</button>}
        {!['realizado', 'cancelado', 'no_asistio'].includes(booking.status) && (
          <div className="btns">
            <button className="btn ghost sm" onClick={() => setMode('cancel')}>Cancelar reserva</button>
            {booking.status === 'agendado' && <button className="btn ghost sm" onClick={async () => { await run((s) => s.markNoShow(booking.id), 'Marcado como no asistió'); onClose() }}>No asistió</button>}
          </div>
        )}
      </>}
      {mode === 'cancel' && <>
        <p className="mute">Se cancelan los recordatorios de esta cita. Si devolviste plata, anótala para que tus números cuadren.</p>
        <label>¿Cuánto devolviste? (0 si te quedas con el abono)<input inputMode="numeric" value={refund} onChange={(e) => setRefund(e.target.value)} /></label>
        <button className="btn or full" onClick={async () => { await run((s) => s.cancelBooking(booking.id, num(refund)), 'Reserva cancelada'); onClose() }}>Cancelar reserva</button>
        <button className="btn ghost full" onClick={() => setMode('edit')}>Volver</button>
      </>}
    </Sheet>
  )
}

const LABEL: Record<Booking['status'], [string, string]> = {
  cotizado: ['Cotizado', ''], por_abonar: ['Falta abono', 'or'], agendado: ['Agendado', 'li'],
  realizado: ['Realizado', 'ok'], cancelado: ['Cancelado', 'bad'], no_asistio: ['No asistió', 'bad'],
}
export function StatusPill({ s }: { s: Booking['status'] }) {
  const [t, c] = LABEL[s]
  return <span className={`pill ${c}`}>{t}</span>
}
