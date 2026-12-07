// Lectura de conversaciones con Claude. Si no hay clave o falla, usa el lector por reglas.
import { extract as byRules } from './extract.ts'
import type { Extraction } from './types.ts'

const MODEL = Deno.env.get('ANTHROPIC_MODEL') ?? 'claude-haiku-5-5'

const SYSTEM = `Eres el asistente de un tatuador en Chile. Lees una conversación de WhatsApp entre el tatuador ("artist") y su cliente ("client") y devuelves SOLO un JSON con lo acordado:
{"price":int|null,"discountPct":int|null,"deposit":int|null,"sizeCm":number|null,"zone":string|null,"style":string|null,"design":string|null,"date":"YYYY-MM-DD"|null,"hour":"HH:MM"|null,"claimsPaid":int|null,"intent":"cotizar"|"agendar"|"pagar"|"cancelar"|"reagendar"|"otro","confidence":0..1}
Reglas: montos en pesos chilenos enteros ("25 lucas" = 25000). price es el precio acordado del tatuaje antes de descuento. claimsPaid sólo si el CLIENTE dice que ya pagó/transfirió en los mensajes NUEVOS (eso no confirma nada, sólo avisa). Usa la fecha de hoy para resolver "el jueves". Si algo no está claro, null.`

export async function readConversation(
  msgs: { from: 'client' | 'artist'; text: string }[],
  newCount: number,
  today = new Date(),
): Promise<Extraction> {
  const rules = byRules(msgs, today)
  const rulesNew = byRules(msgs.slice(-newCount), today)
  rules.claimsPaid = rulesNew.claimsPaid
  const key = Deno.env.get('ANTHROPIC_API_KEY')
  if (!key) return rules
  try {
    const transcript = msgs.slice(-40).map((m, i) => `${i >= msgs.length - newCount ? '[NUEVO] ' : ''}${m.from}: ${m.text}`).join('\n')
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: MODEL, max_tokens: 400, system: SYSTEM,
        messages: [{ role: 'user', content: `Hoy es ${today.toISOString().slice(0, 10)}.\n\n${transcript}` }],
      }),
    })
    if (!r.ok) throw new Error(`Anthropic ${r.status}`)
    const data = await r.json()
    const text: string = data.content?.[0]?.text ?? ''
    const j = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1))
    const clean = Object.fromEntries(Object.entries(j).filter(([, v]) => v !== null && v !== ''))
    return { ...clean, confidence: Number(j.confidence ?? 0.7), source: 'ia' } as Extraction
  } catch (e) {
    console.error('IA falló, uso reglas:', e)
    return rules
  }
}
