import { describe, it, expect } from 'vitest'
import { createHmac } from 'node:crypto'
import { cadenaAFirmar, firmar, flow, flowConfig, planIdDe, estadoDe } from '../../supabase/functions/_shared/flow'

describe('Flow: firma', () => {
  it('ordena por nombre y pega nombre+valor, sin la s', () => {
    expect(cadenaAFirmar({ currency: 'CLP', amount: 5000, apiKey: 'XXXX', s: 'no' })).toBe('amount5000apiKeyXXXXcurrencyCLP')
  })
  it('es HMAC-SHA256 en hexadecimal con la secretKey', async () => {
    const p = { apiKey: 'k1', customerId: 'cus_1', url_return: 'https://x/y?a=1' }
    const esperado = createHmac('sha256', 'secreto').update(cadenaAFirmar(p)).digest('hex')
    expect(await firmar(p, 'secreto')).toBe(esperado)
  })
  it('llama con apiKey y s, y avisa el error de Flow', async () => {
    const cfg = flowConfig((k) => ({ FLOW_API_KEY: 'k1', FLOW_SECRET_KEY: 'sec' } as Record<string, string>)[k])!
    expect(cfg.base).toBe('https://sandbox.flow.cl/api') // por defecto, sandbox
    let visto = ''
    const ok = await flow(cfg, 'customer/create', { name: 'Ana', email: 'a@b.cl', externalId: 'x' }, 'POST', (async (u: string, init: RequestInit) => {
      visto = String(init.body); expect(u).toBe('https://sandbox.flow.cl/api/customer/create')
      return new Response(JSON.stringify({ customerId: 'cus_9' }))
    }) as typeof fetch)
    expect(ok).toEqual({ customerId: 'cus_9' })
    const body = new URLSearchParams(visto)
    expect(body.get('apiKey')).toBe('k1')
    const sinS = Object.fromEntries([...body].filter(([k]) => k !== 's'))
    expect(body.get('s')).toBe(createHmac('sha256', 'sec').update(cadenaAFirmar(sinS)).digest('hex'))
    await expect(flow(cfg, 'subscription/get', { subscriptionId: '1' }, 'GET', (async () => new Response(JSON.stringify({ message: 'No existe' }), { status: 400 })) as typeof fetch)).rejects.toThrow('No existe')
  })
  it('producción solo si FLOW_SANDBOX=0', () => {
    expect(flowConfig((k) => ({ FLOW_API_KEY: 'a', FLOW_SECRET_KEY: 'b', FLOW_SANDBOX: '0' } as Record<string, string>)[k])!.base).toBe('https://www.flow.cl/api')
    expect(flowConfig(() => undefined)).toBeNull()
  })
})

describe('Flow: planes y estado', () => {
  it('elige el plan de Flow por marca y plan', () => {
    const env = (k: string) => ({ FLOW_PLAN_TUTATU_PRO: 'tutatu-pro', FLOW_PLAN_MIMO_INK: 'mimo-plus' } as Record<string, string>)[k]
    expect(planIdDe(env, 'tutatu', 'pro')).toBe('tutatu-pro')
    expect(planIdDe(env, 'mimo', 'ink')).toBe('mimo-plus')
    expect(planIdDe(env, 'tutatu', 'ink')).toBeUndefined()
  })
  it('estado: activo, pendiente si hay una factura vencida sin pagar, cancela al final o cancelado', () => {
    const hoy = new Date('2027-01-15')
    expect(estadoDe({ status: 1, invoices: [{ id: 1, amount: 14990, status: 1, due_date: '2027-01-09' }] }, hoy)).toBe('activo')
    expect(estadoDe({ status: 1, invoices: [{ id: 2, amount: 14990, status: 0, due_date: '2027-01-09' }] }, hoy)).toBe('pendiente')
    expect(estadoDe({ status: 1, invoices: [{ id: 3, amount: 14990, status: 0, due_date: '2027-02-09' }] }, hoy)).toBe('activo')
    expect(estadoDe({ status: 1, cancel_at_period_end: 1 }, hoy)).toBe('cancela_al_final')
    expect(estadoDe({ status: 4 }, hoy)).toBe('cancelado')
  })
})
