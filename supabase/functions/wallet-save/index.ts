// Devuelve el link "Guardar en Google Wallet" para un cliente que acaba de unirse al grupo del tatuador.
// Lo llama la página pública con el código que devolvió public_join (no con el id del cliente).
import { admin, cors, json } from '../_shared/admin.ts'
import { saveUrl, walletConfig } from '../_shared/gwallet.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const cfg = walletConfig((k) => Deno.env.get(k))
  if (!cfg) return json({ error: 'Google Wallet todavía no está configurado' }, 503)
  const { token } = await req.json().catch(() => ({}))
  if (typeof token !== 'string' || !/^[0-9a-f-]{36}$/i.test(token)) return json({ error: 'Código inválido' }, 400)
  const { data: c } = await admin.from('clients')
    .select('id, name, stamps, artists(id, slug, name, studio, whatsapp, stamps_for_reward, reward_text)')
    .eq('wallet_token', token).maybeSingle()
  if (!c) return json({ error: 'No encontramos tu tarjeta' }, 404)
  // deno-lint-ignore no-explicit-any
  const a = c.artists as any
  const url = await saveUrl(cfg.issuer, cfg.sa, a, { id: c.id, name: c.name, stamps: c.stamps }, cfg.publicUrl)
  return json({ url })
})
