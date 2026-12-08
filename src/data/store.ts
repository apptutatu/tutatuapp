import type { Oficio } from '../lib/oficios'
import type { Artist, Booking, DB, Message, Payment } from '../lib/types'

/** Lo que la app necesita del "backend". Hay dos: demo (navegador) y Supabase (real). */
export interface Store {
  mode: 'demo' | 'real'
  load(): Promise<DB>
  updateArtist(patch: Partial<Artist>): Promise<DB>
  addClient(name: string, phone?: string): Promise<{ db: DB; clientId: string }>
  /** Agrega mensajes a la conversación del cliente y vuelve a leerla (IA o reglas). */
  addMessages(clientId: string, msgs: Pick<Message, 'from' | 'text'>[], channel?: 'whatsapp' | 'pegado'): Promise<DB>
  updateBooking(id: string, patch: Partial<Booking>): Promise<DB>
  confirmDeposit(bookingId: string, amount: number, method?: Payment['method']): Promise<DB>
  confirmSessionPaid(bookingId: string, amount: number, method?: Payment['method']): Promise<{ db: DB; reward: boolean }>
  cancelBooking(bookingId: string, refund: number): Promise<DB>
  rescheduleBooking(bookingId: string, date: string, hour?: string): Promise<DB>
  markNoShow(bookingId: string): Promise<DB>
  dismissNotice(id: string): Promise<DB>
  /** Programa un mensaje de campaña (ya filtrado por permisos y frecuencia). */
  scheduleCampaign(clientIds: string[], text: string, sendAt?: string, wa?: boolean): Promise<DB>
  updateClient(id: string, patch: { notes?: string; name?: string; phone?: string }): Promise<DB>
  reset?(oficio?: Oficio): Promise<DB>
}
