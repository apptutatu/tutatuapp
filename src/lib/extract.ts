// Lector de conversaciones por REGLAS (gratis, sin IA).
// La función de Supabase `extract` usa Claude para lo mismo y cae a este lector si falla.
// Regla de oro: nada de lo que se lea aquí confirma un pago. Sólo crea "pendientes".
import type { Extraction, Message } from './types'

const MONTHS: Record<string, number> = {
  enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7,
  agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12,
}
const WEEKDAYS: Record<string, number> = {
  domingo: 0, lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6,
}
const ZONES = [
  'antebrazo', 'brazo', 'hombro', 'espalda', 'pierna', 'muslo', 'pantorrilla', 'tobillo', 'pie',
  'mano', 'dedo', 'muñeca', 'cuello', 'nuca', 'costilla', 'costillas', 'pecho', 'abdomen', 'clavicula',
  'gemelo', 'rodilla', 'cadera', 'oreja', 'esternon', 'columna',
]
const STYLES = [
  'fine line', 'linea fina', 'blackwork', 'realismo', 'realista', 'tradicional', 'old school',
  'neotradicional', 'acuarela', 'geometrico', 'minimalista', 'lettering', 'puntillismo', 'dotwork',
  'japones', 'tribal', 'ornamental', 'anime', 'microrealismo', 'sombras', 'color',
]

// Servicios de otros oficios (MIMO): barbería, pestañas, uñas y peluquería.
const SERVICIOS = [
  'fade con barba', 'corte y barba', 'perfilado de barba', 'fade', 'corte', 'barba',
  'lifting de pestanas', 'extensiones de pestanas', 'extensiones', 'pestanas', 'lifting', 'cejas',
  'acrilicas', 'esmaltado permanente', 'permanente', 'polygel', 'manicure', 'pedicure', 'unas',
  'balayage', 'mechas', 'retoque de raiz', 'tintura', 'brushing', 'alisado', 'keratina', 'color',
]

/** Normaliza: minúsculas y sin tildes. */
export function norm(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
}

/** "25.000", "25000", "$25 mil", "25k", "180 lucas" → número en pesos. */
export function parseMoney(raw: string): number | undefined {
  const t = norm(raw).replace(/\s+/g, ' ')
  const m = t.match(/\$?\s*(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(mil|k|lucas?|luca)?\b/)
  if (!m) return undefined
  let n: number
  if (/[.,]\d{3}/.test(m[1]) && !m[2]) n = Number(m[1].replace(/[.,]/g, ''))
  else n = Number(m[1].replace(',', '.'))
  if (m[2]) n *= 1000
  if (!Number.isFinite(n) || n <= 0) return undefined
  return Math.round(n)
}

/** Todas las cantidades de dinero en un texto, con su contexto cercano. */
function moneyMentions(text: string): { amount: number; ctx: string }[] {
  const t = norm(text)
  const re = /\$\s*\d[\d.,]*\s*(?:mil|k|lucas?)?|\b\d{1,3}(?:[.,]\d{3})+\b|\b\d+\s*(?:mil|k|lucas?)\b/g
  const out: { amount: number; ctx: string }[] = []
  for (const m of t.matchAll(re)) {
    const amount = parseMoney(m[0])
    if (!amount || amount < 1000) continue
    const i = m.index ?? 0
    out.push({ amount, ctx: t.slice(Math.max(0, i - 40), i + m[0].length + 25) })
  }
  return out
}

function nextWeekday(from: Date, wd: number): Date {
  const d = new Date(from)
  const diff = (wd - d.getDay() + 7) % 7 || 7
  d.setDate(d.getDate() + diff)
  return d
}
const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Lee la fecha mencionada: "15 de enero", "15/01", "el jueves", "mañana". */
export function parseDate(text: string, today = new Date()): string | undefined {
  const t = norm(text)
  let m = t.match(/\b(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)\b/)
  if (m) {
    const day = Number(m[1]); const mon = MONTHS[m[2]]
    let y = today.getFullYear()
    if (new Date(y, mon - 1, day) < new Date(today.getFullYear(), today.getMonth(), today.getDate())) y++
    return iso(new Date(y, mon - 1, day))
  }
  m = t.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/)
  if (m) {
    const day = Number(m[1]); const mon = Number(m[2])
    if (day >= 1 && day <= 31 && mon >= 1 && mon <= 12) {
      let y = m[3] ? Number(m[3].length === 2 ? '20' + m[3] : m[3]) : today.getFullYear()
      if (!m[3] && new Date(y, mon - 1, day) < today) y++
      return iso(new Date(y, mon - 1, day))
    }
  }
  if (/\bpasado manana\b/.test(t)) { const d = new Date(today); d.setDate(d.getDate() + 2); return iso(d) }
  if (/\bmanana\b/.test(t) && !/\ben la manana\b|\bpor la manana\b|\bde la manana\b/.test(t)) {
    const d = new Date(today); d.setDate(d.getDate() + 1); return iso(d)
  }
  m = t.match(/\b(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b/)
  if (m) return iso(nextWeekday(today, WEEKDAYS[m[1]]))
  return undefined
}

/** "a las 15", "15:30", "3 de la tarde", "11 am" → "HH:MM". */
export function parseHour(text: string): string | undefined {
  const t = norm(text)
  let m = t.match(/\b([01]?\d|2[0-3])[:.h]([0-5]\d)\s*(hrs?|horas)?\b/)
  if (m && !/\d[.,]\d{3}/.test(m[0])) return `${m[1].padStart(2, '0')}:${m[2]}`
  m = t.match(/\b(?:a las|a la|tipo|como a las)\s*(\d{1,2})(?:\s*(am|pm|de la tarde|de la manana|de la noche))?/)
    || t.match(/\b(\d{1,2})\s*(am|pm|hrs|de la tarde|de la manana)\b/)
  if (m) {
    let h = Number(m[1]); const suf = m[2] || ''
    if (/pm|tarde|noche/.test(suf) && h < 12) h += 12
    if (!suf && h >= 1 && h <= 8) h += 12 // "a las 4" en un estudio casi siempre es tarde
    if (h > 23) return undefined
    return `${String(h).padStart(2, '0')}:00`
  }
  return undefined
}

/** Lee una conversación completa y devuelve lo que entiende. */
export function extract(messages: Pick<Message, 'from' | 'text'>[], today = new Date()): Extraction {
  const all = messages.map((m) => m.text).join('\n')
  const t = norm(all)
  const ex: Extraction = { confidence: 0, source: 'reglas' }
  let hits = 0

  // Tamaño
  const cm = t.match(/(\d{1,2}(?:[.,]\d)?)\s*(?:x\s*\d{1,2}\s*)?(?:cm|centimetros?)\b/)
  if (cm) { ex.sizeCm = Number(cm[1].replace(',', '.')); hits++ }

  // Zona y estilo
  const zone = ZONES.find((z) => new RegExp(`\\b${norm(z)}\\b`).test(t))
  if (zone) { ex.zone = zone; hits++ }
  const style = STYLES.find((s) => t.includes(norm(s)))
  if (style) { ex.style = style; hits++ }

  // Diseño: "quiero una golondrina", "un tatuaje de una luna"
  const des = t.match(/\b(?:quiero|quisiera|me gustaria|tatuarme|tatuaje de|tatto de|tattoo de|diseno de)\s+(?:cotizar\s+|hacerme\s+|tatuarme\s+)?(?:(?:un|una|el|la|unos|unas)\s+)?([a-zñ ]{3,40}?)(?=[,.!?\n]| en | de \d| como | para | chiquit| pequen| grande|$)/)
  if (des) {
    const d = des[1].trim().replace(/^(tatuaje|tatto|tattoo|tatu)\s+(de\s+)?(un|una)?\s*/, '')
    if (d && !/^(cotizar|saber|agendar|hora|precio)/.test(d)) { ex.design = d; hits++ }
  }

  // Otros oficios: "cuánto sale el fade", "quiero agendar uñas"
  if (!ex.design && !ex.zone && !ex.style) {
    const sv = SERVICIOS.find((s) => new RegExp(`\\b${s}\\b`).test(t))
    if (sv) { ex.design = sv; hits++ }
  }

  // Descuento
  const disc = t.match(/(\d{1,2})\s*%\s*(?:de\s*)?(?:dcto|descuento|off)?/)
  if (disc && /dcto|descuento|off|%/.test(disc[0])) { ex.discountPct = Number(disc[1]); hits++ }

  // Dinero: precio, abono, y "ya transferí"
  for (const { amount, ctx } of moneyMentions(all)) {
    if (/transferi|te transferi|deposite|te pase|pague|ya pague|ya te|envie el|mande el|comprobante/.test(ctx)) {
      ex.claimsPaid = amount
    } else if (/abono|reserva|reservar|seña|sena|adelanto/.test(ctx)) {
      ex.deposit = amount
    } else if (/(valor|precio|sale|cuesta|costaria|seria|queda en|total|cobro|\$)/.test(ctx) && !ex.price) {
      ex.price = amount
    } else if (!ex.price) {
      ex.price = amount
    }
  }
  if (ex.price) hits++
  if (ex.deposit) hits++
  if (ex.claimsPaid) hits++

  // Fecha y hora (miramos los mensajes más recientes primero)
  for (const m of [...messages].reverse()) {
    ex.date ??= parseDate(m.text, today)
    ex.hour ??= parseHour(m.text)
    if (ex.date && ex.hour) break
  }
  if (ex.date) hits++
  if (ex.hour) hits++

  // Intención
  if (/cancel|no voy a poder ir|no podre ir|anular/.test(t)) ex.intent = 'cancelar'
  else if (/cambiar la hora|cambiar la fecha|reagend|mover la cita|otro dia/.test(t)) ex.intent = 'reagendar'
  else if (ex.claimsPaid) ex.intent = 'pagar'
  else if (ex.date || /agendar|reservar|hora disponible|tienes hora/.test(t)) ex.intent = 'agendar'
  else if (/cotiz|cuanto sale|cuanto cuesta|precio|valor/.test(t)) ex.intent = 'cotizar'
  else ex.intent = 'otro'

  ex.confidence = Math.min(1, hits / 7)
  return ex
}

/** Precio final después del descuento. */
export function finalPrice(price: number, discountPct = 0): number {
  return Math.round(price * (1 - discountPct / 100))
}

/** Convierte un chat copiado de WhatsApp ("[12/01/26, 15:02] Sofía: hola") en mensajes. */
export function parseWhatsAppExport(raw: string, artistNames: string[] = []): { from: 'client' | 'artist'; text: string }[] {
  const lines = raw.split(/\r?\n/)
  const out: { from: 'client' | 'artist'; text: string }[] = []
  const lineRe = /^\[?\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?\s*(?:[ap]\.?\s?m\.?)?\]?\s*(?:-\s*)?([^:]{1,40}):\s?(.*)$/i
  const me = artistNames.map(norm)
  let any = false
  for (const line of lines) {
    const m = line.match(lineRe)
    if (m) {
      any = true
      const who = norm(m[1].trim())
      const from = me.some((n) => n && who.includes(n)) || /^(yo|tu|you)$/.test(who) ? 'artist' : 'client'
      out.push({ from, text: m[2] })
    } else if (any && out.length && line.trim()) {
      out[out.length - 1].text += '\n' + line
    }
  }
  if (any) return out
  // Formato libre: "Yo: ..." / "Cliente: ..." o líneas sueltas (todas del cliente)
  return lines.filter((l) => l.trim()).map((l) => {
    const mm = l.match(/^\s*(yo|tu|tatuador|cliente|[a-záéíóúñ]{2,20})\s*:\s*(.*)$/i)
    if (mm) {
      const who = norm(mm[1])
      return { from: who === 'yo' || who === 'tatuador' || me.includes(who) ? 'artist' : 'client', text: mm[2] } as const
    }
    return { from: 'client', text: l.trim() } as const
  })
}
