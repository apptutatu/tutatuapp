// Se ejecuta cada 15 minutos (cron), para que un aviso de "1 hora después" llegue a tiempo. Envía los recordatorios del día que estén "programados".
// WhatsApp: usa plantillas aprobadas por Meta (categoría "utility" para citas/cuidados,
// "marketing" para campañas). Tarjeta: notificación de Google Wallet (ver docs/WALLET.md).
import { admin, json } from '../_shared/admin.ts'
import { notify, updateStamps, walletConfig } from '../_shared/gwallet.ts'

const WALLET = walletConfig((k) => Deno.env.get(k))

const TOKEN = Deno.env.get('WHATSAPP_TOKEN')
const CRON_SECRET = Deno.env.get('CRON_SECRET')
const TEMPLATE = Deno.env.get('WHATSAPP_TEMPLATE') ?? 'tutatu_aviso' // plantilla con 2 variables: {{1}} estudio, {{2}} texto

Deno.serve(async (req) => {
  if (CRON_SECRET && req.headers.get('x-cron-secret') !== CRON_SECRET) return json({ error: 'forbidden' }, 403)
  const { data: due } = await admin.from('reminders')
    .select('id, kind, channel, text, client_id, clients(id, name, stamps, phone, consent_reminders, consent_promos), artists(id, slug, studio, name, whatsapp, stamps_for_reward, reward_text, wa_phone_number_id)')
    .eq('status', 'programado').lte('send_at', new Date().toISOString()).limit(200)
  let sent = 0, skipped = 0
  for (const r of due ?? []) {
    // deno-lint-ignore no-explicit-any
    const c = r.clients as any, a = r.artists as any
    const allowed = ['reactivacion', 'cupo'].includes(r.kind) ? c?.consent_promos : c?.consent_reminders
    if (!allowed || !c?.phone) { await admin.from('reminders').update({ status: 'cancelado' }).eq('id', r.id); skipped++; continue }
    // La tarjeta (Wallet) es el canal de siempre y es gratis. WhatsApp solo si el tatuador lo activó (canal 'ambos' o 'whatsapp').
    const porWhatsApp = r.channel === 'ambos' || r.channel === 'whatsapp'
    const porTarjeta = r.channel === 'ambos' || r.channel === 'wallet'
    let enTarjeta = false, sinTarjeta = false
    if (porTarjeta && WALLET) {
      if (r.kind === 'sello') await updateStamps(WALLET.issuer, WALLET.sa, a, c).catch(() => false)
      const res = await notify(WALLET.issuer, WALLET.sa, c, a.studio || a.name, r.text, r.id).catch(() => 'error')
      enTarjeta = res === 'enviado'; sinTarjeta = res === 'sin_tarjeta'
    } else if (porTarjeta) {
      console.log('[tarjeta simulada] para', c.phone, ':', r.text) // Google Wallet sin configurar
      enTarjeta = true
    }
    let ok = enTarjeta && !porWhatsApp
    if (!porWhatsApp) {
      // nada más que hacer
    } else if (TOKEN && a?.wa_phone_number_id) {
      const res = await fetch(`https://graph.facebook.com/v23.0/${a.wa_phone_number_id}/messages`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messaging_product: 'whatsapp', to: c.phone, type: 'template',
          template: { name: TEMPLATE, language: { code: 'es' }, components: [{ type: 'body', parameters: [{ type: 'text', text: a.studio || a.name }, { type: 'text', text: r.text }] }] },
        }),
      })
      ok = res.ok || enTarjeta
      if (!ok) console.error('WhatsApp', res.status, await res.text())
    } else {
      console.log('[simulado] para', c.phone, ':', r.text) // sin WhatsApp conectado
      ok = true
    }
    await admin.from('reminders').update({ status: ok ? 'enviado' : sinTarjeta && !porWhatsApp ? 'sin_tarjeta' : 'error', sent_at: new Date().toISOString() }).eq('id', r.id)
    if (ok) sent++
  }
  return json({ sent, skipped })
})
