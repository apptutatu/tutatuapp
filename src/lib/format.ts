export const clp = (n: number) => '$' + Math.round(n).toLocaleString('es-CL')
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
export const todayISO = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const addDays = (iso: string, n: number) => {
  const [y, m, d] = iso.split('-').map(Number)
  return todayISO(new Date(y, m - 1, d + n))
}
const DAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
export const prettyDate = (iso?: string) => {
  if (!iso) return 'sin fecha'
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  const t = todayISO()
  if (iso === t) return 'hoy'
  if (iso === addDays(t, 1)) return 'mañana'
  return `${DAYS[dt.getDay()]} ${d} ${MONTHS[m - 1]}`
}
export const timeAgo = (at: string) => {
  const s = (Date.now() - new Date(at).getTime()) / 1000
  if (s < 60) return 'ahora'
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`
  return `hace ${Math.floor(s / 86400)} d`
}
export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('')
/** Link de WhatsApp con texto prellenado. */
export const waLink = (phone: string, text?: string) =>
  `https://wa.me/${phone.replace(/\D/g, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`
/** Suma horas, días o meses a una fecha u hora ISO y devuelve ISO completo. */
export const addTime = (iso: string, n: number, unidad: 'horas' | 'dias' | 'meses') => {
  const d = new Date(iso.length <= 10 ? iso + 'T12:00:00' : iso)
  if (unidad === 'horas') d.setHours(d.getHours() + n)
  if (unidad === 'dias') d.setDate(d.getDate() + n)
  if (unidad === 'meses') d.setMonth(d.getMonth() + n)
  return d.toISOString()
}
/** Fecha local (yyyy-mm-dd) de un ISO. */
export const dayOf = (iso: string) => (iso.length <= 10 ? iso : todayISO(new Date(iso)))
export const whenText = (iso: string) => {
  if (iso.length <= 10) return prettyDate(iso)
  const d = new Date(iso)
  return `${prettyDate(todayISO(d))} ${d.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}`
}
