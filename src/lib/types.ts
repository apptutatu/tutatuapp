// Tipos del dominio TUTATU. Todos los montos son en pesos chilenos (enteros).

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
}

/** Momentos en que TUTATU le escribe al cliente. Los elige el tatuador; la IA nunca conversa por él. */
export interface AutoMessages {
  citaDiaAntes: boolean // recordatorio el día antes de la cita
  cuidados: { on: boolean; dias: number; texto: string } // después del tatuaje
  proximo: { on: boolean; dias: number; texto: string } // "ya pasó un mes, ¿se viene el próximo?"
  resena: { on: boolean; dias: number }
  cupo: boolean // si se cancela una cita, avisar el cupo libre a quienes aceptaron promociones
}
export const AUTO_DEFAULT: AutoMessages = {
  citaDiaAntes: true,
  cuidados: { on: true, dias: 1, texto: 'Recuerda: lava con jabón neutro, crema delgadita y nada de sol ni piscina por 2 semanas.' },
  proximo: { on: true, dias: 30, texto: 'Ya pasó un mes desde tu último tatuaje. ¿Se viene el próximo? Tienes prioridad en la agenda 👀' },
  resena: { on: false, dias: 7 },
  cupo: true,
}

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

export type ReminderKind = 'recordatorio_cita' | 'cuidados' | 'resena' | 'reactivacion' | 'sello' | 'cumple' | 'cupo'
export interface Reminder {
  id: string
  clientId: string
  bookingId?: string
  kind: ReminderKind
  sendAt: string
  text: string
  status: 'programado' | 'enviado' | 'cancelado'
  channel: 'whatsapp' | 'wallet' | 'push'
}

export interface Notice {
  id: string
  at: string
  title: string
  body: string
  action?: { kind: 'confirmar_abono' | 'confirmar_pago' | 'ver_chat'; refId: string }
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
