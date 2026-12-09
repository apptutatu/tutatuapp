// Flow.cl: pasarela de pago chilena. Firma y llamadas a su API REST.
// Docs: https://developers.flow.cl/api
//   - Firma: todos los parámetros menos "s", ordenados por nombre, concatenados nombre+valor sin separador,
//     HMAC-SHA256 con la secretKey, en hexadecimal.
//   - Producción: https://www.flow.cl/api · Sandbox (pruebas): https://sandbox.flow.cl/api

export type Params = Record<string, string | number>

/** Cadena que se firma: nombres ordenados y pegados con su valor. */
export function cadenaAFirmar(params: Params): string {
  return Object.keys(params).filter((k) => k !== 's').sort().map((k) => k + String(params[k])).join('')
}

export async function firmar(params: Params, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(cadenaAFirmar(params)))
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export interface FlowConfig { apiKey: string; secret: string; base: string }

export function flowConfig(env: (k: string) => string | undefined): FlowConfig | null {
  const apiKey = env('FLOW_API_KEY'), secret = env('FLOW_SECRET_KEY')
  if (!apiKey || !secret) return null
  const base = env('FLOW_SANDBOX') === '0' ? 'https://www.flow.cl/api' : 'https://sandbox.flow.cl/api'
  return { apiKey, secret, base }
}

/** Llama un servicio de Flow (p. ej. 'customer/create') y devuelve el JSON. Lanza error con el mensaje de Flow. */
export async function flow<T = Record<string, unknown>>(cfg: FlowConfig, servicio: string, params: Params, metodo: 'GET' | 'POST' = 'POST', fetcher: typeof fetch = fetch): Promise<T> {
  const p: Params = { ...params, apiKey: cfg.apiKey }
  const s = await firmar(p, cfg.secret)
  const body = new URLSearchParams(Object.entries({ ...p, s }).map(([k, v]) => [k, String(v)]))
  const url = `${cfg.base}/${servicio}`
  const r = metodo === 'GET'
    ? await fetcher(`${url}?${body}`)
    : await fetcher(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body })
  const data = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(`Flow ${servicio}: ${(data as { message?: string }).message ?? r.status}`)
  return data as T
}

/** Planes de Flow por marca y plan de la app. Se crean una vez en el panel de Flow (Suscripciones → Planes). */
export function planIdDe(env: (k: string) => string | undefined, marca: string, plan: string): string | undefined {
  return env(`FLOW_PLAN_${marca.toUpperCase()}_${plan.toUpperCase()}`) // p. ej. FLOW_PLAN_TUTATU_PRO
}

/**
 * Estado de la suscripción en palabras de la app, a partir de lo que devuelve subscription/get.
 * Verificar en sandbox los códigos de Flow: aquí se asume factura status 1 = pagada.
 */
export interface SubFlow { status?: number; cancel_at_period_end?: number; next_invoice_date?: string; period_end?: string; invoices?: { id: number; amount: number; status: number; due_date?: string; period_start?: string; paymentLink?: string }[] }
export function estadoDe(sub: SubFlow, hoy = new Date()): 'activo' | 'pendiente' | 'cancela_al_final' | 'cancelado' {
  if (sub.status === 4) return 'cancelado'
  const vencidas = (sub.invoices ?? []).filter((f) => f.status !== 1 && f.due_date && new Date(f.due_date) < hoy)
  if (vencidas.length) return 'pendiente'
  if (sub.cancel_at_period_end === 1) return 'cancela_al_final'
  return 'activo'
}
