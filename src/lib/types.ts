import { OFICIOS, type Oficio } from './oficios'

// Tipos del dominio TUTATU (y MIMO, la misma app para otros oficios). Todos los montos son en pesos chilenos (enteros).

export type Plan = 'free' | 'ink' | 'pro'

export interface Artist {
  id: string
  slug: string // para el link público: tutatu.cl/t/<slug>
  name: string
  studio: string
  city: string
  whatsapp: string // en formato internacional, ej: 56912345678
  instagram?: string
  bio?: string
  plan: Plan
  depositDefault: number // abono por defecto
  stampsForReward: number // sellos para el premio (ej: 5)
  rewardText: string // ej: "20% en tu próximo tatuaje"
  auto: AutoMessages // cuándo se mandan mensajes automáticos (los elige el tatuador)
  oficio?: Oficio // sin oficio = tatuaje
  waConectado?: boolean
  planStatus?: 'activo' | 'pendiente' | 'cancela_al_final' | 'cancelado' // estado del cobro mensual (Flow)
  planHasta?: string // próximo cobro o fin del período pagado (yyyy-mm-dd)
  cardBrand?: string
  cardLast4?: string // demo: WhatsApp Business conectado (en la versión real lo dice la conexión con Meta)
}

/**
 * Avisos que recibe el cliente, solo si dio permiso. Siempre como notificación de su tarjeta (Wallet, gratis);
 * por WhatsApp solo si el tatuador lo activa en ese aviso (lo cobra Meta a la tarjeta del tatuador).
 * Los escribe el propio tatuador y elige cuándo salen. La IA nunca conversa por él.
 */
export type Momento = 'despues_tatuaje' | 'antes_cita'
export type Unidad = 'horas' | 'dias' | 'meses'
export interface Aviso {
  id: string
  nombre: string
  texto: string
  momento: Momento
  cantidad: number
  unidad: Unidad
  on: boolean
  wa?: boolean // también por WhatsApp (tiene costo)
}
export interface AutoMessages {
  avisos: Aviso[]
  cupo: boolean // si se cancela una cita futura, avisar el cupo libre a quienes aceptaron avisos
  cupoWa?: boolean // el aviso de cupo también por WhatsApp
}
/** Avisos sugeridos para tatuadores. Cada oficio tiene los suyos en oficios.ts. */
export const AUTO_DEFAULT: AutoMessages = OFICIOS.tatuaje.auto

export type Segment = 'nuevo' | 'activo' | 'frecuente' | 'dormido' | 'vip'

export interface Client {
  id: string
  name: string
  phone?: string
  instagram?: string
  createdAt: string
  stamps: number
  totalSpent: number
  sessions: number
  lastVisit?: string
  notes?: string
  consentReminders: boolean // aceptó recordatorios (Ley 21.719)
  consentPromos: boolean // aceptó promociones
  source: 'whatsapp' | 'qr' | 'link' | 'manual'
}

export type MsgFrom = 'client' | 'artist'
export interface Message {
  id: string
  from: MsgFrom
  text: string
  at: string
}

export interface Conversation {
  id: string
  clientId: string
  channel: 'whatsapp' | 'pegado' // pegado = chat copiado a mano
  messages: Message[]
  updatedAt: string
  extracted?: Extraction
}

/** Lo que la IA (o el lector por reglas) saca de una conversación. Nunca confirma pagos. */
export interface Extraction {
  price?: number
  discountPct?: number
  deposit?: number
  sizeCm?: number
  zone?: string
  style?: string
  design?: string
  date?: string // ISO yyyy-mm-dd
  hour?: string // HH:MM
  claimsPaid?: number // el cliente DICE que pagó este monto (pendiente de confirmar)
  intent?: 'cotizar' | 'agendar' | 'pagar' | 'cancelar' | 'reagendar' | 'otro'
  confidence: number // 0..1
  source: 'reglas' | 'ia'
}

export type BookingStatus = 'cotizado' | 'por_abonar' | 'agendado' | 'realizado' | 'cancelado' | 'no_asistio'

export interface Booking {
  id: string
  clientId: string
  title: string
  date?: string
  hour?: string
  durationH: number
  price: number
  discountPct: number
  deposit: number
  status: BookingStatus
  createdAt: string
  notes?: string
}

export type PaymentKind = 'abono' | 'saldo' | 'devolucion'
export interface Payment {
  id: string
  bookingId: string
  clientId: string
  kind: PaymentKind
  amount: number // negativo en devoluciones
  method: 'transferencia' | 'efectivo' | 'tarjeta' | 'otro'
  confirmedAt: string // sólo existe si el tatuador lo confirmó
}

export type ReminderKind = 'recordatorio_cita' | 'cuidados' | 'resena' | 'reactivacion' | 'sello' | 'cumple' | 'cupo' | 'aviso'
export interface Reminder {
  id: string
  clientId: string
  bookingId?: string
  kind: ReminderKind
  sendAt: string // fecha y hora ISO
  text: string
  status: 'programado' | 'enviado' | 'cancelado' | 'error' | 'sin_tarjeta'
  channel: 'whatsapp' | 'wallet' | 'push' | 'ambos'
  avisoId?: string
}

export interface Notice {
  id: string
  at: string
  title: string
  body: string
  action?: { kind: 'confirmar_abono' | 'confirmar_pago' | 'ver_chat' | 'ver_cliente'; refId: string }
  done?: boolean
}

export interface DB {
  v: number
  artist: Artist
  clients: Client[]
  conversations: Conversation[]
  bookings: Booking[]
  payments: Payment[]
  reminders: Reminder[]
  notices: Notice[]
}
