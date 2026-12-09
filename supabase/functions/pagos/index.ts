// Suscripciones de la app con Flow.cl (tarjeta de crédito o débito, cobro mensual automático).
//
// Desde la app (con la sesión del profesional), POST JSON { accion, ... }:
//   suscribir { plan: 'ink'|'pro', volver }  → devuelve { url } de Flow para registrar la tarjeta
//   estado                                    → sincroniza con Flow y devuelve plan, estado, tarjeta y pagos
//   cancelar                                  → cancela al final del período pagado
// Desde Flow (sin sesión):
//   ?accion=tarjeta&a=<artista>&plan=...&volver=...  ← Flow vuelve aquí con el token del registro de tarjeta
//   ?accion=aviso                                    ← urlCallback de los planes: vuelve a sincronizar
// Programado (cron diario, con la service role): POST { accion: 'sincronizar' }
import { admin, cors, json } from '../_shared/admin.ts'
import { estadoDe, flow, flowConfig, planIdDe, type FlowConfig, type SubFlow } from '../_shared/flow.ts'

const env = (k: string) => Deno.env.get(k)
const FUNC_URL = `${env('SUPABASE_URL')}/functions/v1/pagos`
const appUrls = () => (env('APP_URLS') ?? '').split(',').map((s) => s.trim()).filter(Boolean)
/** Solo se vuelve a direcciones de la app (APP_URLS), nunca a una que venga de afuera. */
const volverOk = (u: string) => { try { const x = new URL(u); return appUrls().some((p) => x.href.startsWith(p)) ? x.href : null } catch { return null } }
const redir = (to: string) => new Response(null, { status: 303, headers: { Location: to } })

async function sincronizar(cfg: FlowConfig, artistId: string) {
  const { data: a } = await admin.from('artists').select('id, flow_subscription_id').eq('id', artistId).single()
  if (!a?.flow_subscription_id) return null
  const sub = await flow<SubFlow>(cfg, 'subscription/get', { subscriptionId: a.flow_subscription_id }, 'GET')
  const estado = estadoDe(sub)
  const cambios: Record<string, unknown> = { plan_status: estado, plan_hasta: sub.next_invoice_date ?? sub.period_end ?? null }
  if (estado === 'cancelado' || estado === 'pendiente') cambios.plan = 'free' // los datos quedan intactos; solo se apagan funciones pagadas
  await admin.from('artists').update(cambios).eq('id', artistId)
  for (const f of sub.invoices ?? []) {
    await admin.from('pagos').upsert({
      artist_id: artistId, flow_invoice_id: String(f.id), monto: f.amount, pagado: f.status === 1,
      fecha: f.period_start ?? f.due_date ?? null, link_pago: f.paymentLink ?? null,
    }, { onConflict: 'flow_invoice_id' })
  }
  return { estado, sub }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const cfg = flowConfig(env)
  if (!cfg) return json({ error: 'Los pagos todavía no están configurados' }, 503)
  const url = new URL(req.url)
  const accionUrl = url.searchParams.get('accion')

  // ---- Flow vuelve después de registrar la tarjeta ----
  if (accionUrl === 'tarjeta') {
    const base = (volverOk(url.searchParams.get('volver') ?? '') ?? appUrls()[0] ?? '/').replace(/\/$/, '')
    try {
      const form = await req.formData().catch(() => null)
      const token = String(form?.get('token') ?? url.searchParams.get('token') ?? '')
      const artistId = url.searchParams.get('a') ?? ''
      const plan = url.searchParams.get('plan') ?? ''
      if (plan !== 'ink' && plan !== 'pro') throw new Error('Plan inválido')
      const st = await flow<{ status: string | number; customerId: string; creditCardType?: string; last4CardDigits?: string }>(cfg, 'customer/getRegisterStatus', { token }, 'GET')
      const { data: a } = await admin.from('artists').select('id, marca, flow_customer_id, flow_subscription_id').eq('id', artistId).single()
      // El token lo valida Flow; además la tarjeta tiene que ser del cliente de Flow de esta cuenta.
      if (!a || a.flow_customer_id !== st.customerId) throw new Error('La tarjeta no corresponde a esta cuenta')
      if (String(st.status) !== '1') return redir(`${base}/pago-rechazado?motivo=tarjeta`)
      await admin.from('artists').update({ card_brand: st.creditCardType ?? null, card_last4: st.last4CardDigits ?? null }).eq('id', a.id)
      const planId = planIdDe(env, a.marca ?? 'tutatu', plan)
      if (!planId) throw new Error('Plan sin configurar')
      if (a.flow_subscription_id) await flow(cfg, 'subscription/changePlan', { subscriptionId: a.flow_subscription_id, newPlanId: planId })
      else {
        const sub = await flow<{ subscriptionId: string }>(cfg, 'subscription/create', { planId, customerId: st.customerId, external_subscription_id: a.id })
        await admin.from('artists').update({ flow_subscription_id: sub.subscriptionId }).eq('id', a.id)
      }
      await admin.from('artists').update({ plan, plan_status: 'activo' }).eq('id', a.id)
      const r = await sincronizar(cfg, a.id)
      if (r?.estado === 'pendiente') return redir(`${base}/pago-rechazado?motivo=cobro`)
      return redir(`${base}/pago-listo/${plan}`)
    } catch (e) {
      console.error(e)
      return redir(`${base}/pago-rechazado?motivo=error`)
    }
  }

  // ---- Aviso de Flow (urlCallback del plan): volvemos a preguntarle el estado a Flow ----
  if (accionUrl === 'aviso') {
    const form = await req.formData().catch(() => null)
    const subId = String(form?.get('subscriptionId') ?? '')
    if (subId) {
      const { data: a } = await admin.from('artists').select('id').eq('flow_subscription_id', subId).maybeSingle()
      if (a) await sincronizar(cfg, a.id).catch(console.error)
    }
    return new Response('ok') // Flow solo necesita un 200; el estado real siempre se le pregunta a Flow
  }

  const body = await req.json().catch(() => ({})) as { accion?: string; plan?: string; volver?: string }

  // ---- Cron diario con la service role: sincroniza todas las suscripciones ----
  if (body.accion === 'sincronizar') {
    if (req.headers.get('authorization') !== `Bearer ${env('SUPABASE_SERVICE_ROLE_KEY')}`) return json({ error: 'No autorizado' }, 401)
    const { data } = await admin.from('artists').select('id').not('flow_subscription_id', 'is', null)
    let n = 0
    for (const a of data ?? []) { await sincronizar(cfg, a.id).catch(console.error); n++ }
    return json({ sincronizadas: n })
  }

  // ---- Desde la app: requiere la sesión del profesional ----
  const jwt = req.headers.get('authorization')?.replace('Bearer ', '') ?? ''
  const { data: u } = await admin.auth.getUser(jwt)
  if (!u.user) return json({ error: 'Inicia sesión' }, 401)
  const { data: a } = await admin.from('artists')
    .select('id, name, marca, flow_customer_id, flow_subscription_id, plan, plan_status, plan_hasta, card_brand, card_last4')
    .eq('owner', u.user.id).single()
  if (!a) return json({ error: 'Sin perfil' }, 404)

  try {
    if (body.accion === 'suscribir') {
      if (body.plan !== 'ink' && body.plan !== 'pro') return json({ error: 'Plan inválido' }, 400)
      if (!planIdDe(env, a.marca ?? 'tutatu', body.plan)) return json({ error: 'Ese plan aún no está disponible' }, 503)
      const volver = volverOk(body.volver ?? '')
      if (!volver) return json({ error: 'Dirección de regreso inválida' }, 400)
      let customerId = a.flow_customer_id as string | null
      if (!customerId) {
        const c = await flow<{ customerId: string }>(cfg, 'customer/create', { name: a.name, email: u.user.email ?? '', externalId: a.id })
        customerId = c.customerId
        await admin.from('artists').update({ flow_customer_id: customerId }).eq('id', a.id)
      }
      const vuelta = `${FUNC_URL}?accion=tarjeta&a=${a.id}&plan=${body.plan}&volver=${encodeURIComponent(volver)}`
      const reg = await flow<{ url: string; token: string }>(cfg, 'customer/register', { customerId, url_return: vuelta })
      return json({ url: `${reg.url}?token=${reg.token}` })
    }

    if (body.accion === 'estado') {
      const r = await sincronizar(cfg, a.id).catch((e) => { console.error(e); return null })
      const { data: fresh } = await admin.from('artists').select('plan, plan_status, plan_hasta, card_brand, card_last4').eq('id', a.id).single()
      const { data: pagos } = await admin.from('pagos').select('monto, pagado, fecha, link_pago').eq('artist_id', a.id).order('fecha', { ascending: false }).limit(24)
      return json({ ...fresh, pagos: pagos ?? [], sincronizado: !!r })
    }

    if (body.accion === 'cancelar') {
      if (!a.flow_subscription_id) return json({ error: 'No tienes una suscripción activa' }, 400)
      await flow(cfg, 'subscription/cancel', { subscriptionId: a.flow_subscription_id, at_period_end: 1 })
      await admin.from('artists').update({ plan_status: 'cancela_al_final' }).eq('id', a.id)
      return json({ ok: true, hasta: a.plan_hasta })
    }
  } catch (e) {
    console.error(e)
    return json({ error: 'Flow no respondió. Intenta de nuevo en un rato.' }, 502)
  }

  return json({ error: 'Acción desconocida' }, 400)
})
