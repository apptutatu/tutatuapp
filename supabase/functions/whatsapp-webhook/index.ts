// Webhook de WhatsApp Business Cloud API (Meta).
// GET: verificación del webhook. POST: mensajes entrantes (y "ecos" de lo que el tatuador
// responde desde su app de WhatsApp Business, si usa Coexistence).
import { admin } from '../_shared/admin.ts'
import { readConversation } from '../_shared/ai.ts'

const VERIFY = Deno.env.get('WHATSAPP_VERIFY_TOKEN') ?? ''
const APP_SECRET = Deno.env.get('WHATSAPP_APP_SECRET') ?? ''

async function validSignature(body: string, header: string | null) {
  if (!APP_SECRET) return true // en desarrollo; en producción configura el secreto
  if (!header?.startsWith('sha256=')) return false
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(APP_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body))
  const hex = [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('')
  return hex === header.slice(7)
}

Deno.serve(async (req) => {
  const url = new URL(req.url)
  if (req.method === 'GET') {
    const ok = url.searchParams.get('hub.mode') === 'subscribe' && url.searchParams.get('hub.verify_token') === VERIFY
    return new Response(ok ? url.searchParams.get('hub.challenge') : 'forbidden', { status: ok ? 200 : 403 })
  }
  const raw = await req.text()
  if (!(await validSignature(raw, req.headers.get('x-hub-signature-256')))) return new Response('bad signature', { status: 401 })
  const payload = JSON.parse(raw)

  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const v = change.value ?? {}
      const phoneId: string | undefined = v.metadata?.phone_number_id
      if (!phoneId) continue
      const { data: artist } = await admin.from('artists').select('id').eq('wa_phone_number_id', phoneId).maybeSingle()
      if (!artist) continue
      const names: Record<string, string> = Object.fromEntries((v.contacts ?? []).map((c: { wa_id: string; profile?: { name?: string } }) => [c.wa_id, c.profile?.name ?? c.wa_id]))
      // Mensajes del cliente (messages) y ecos de lo que respondió el tatuador (message_echoes)
      const incoming = (v.messages ?? []).map((m: WaMsg) => ({ m, from: 'client' as const, phone: m.from }))
      const echoes = (v.message_echoes ?? []).map((m: WaMsg) => ({ m, from: 'artist' as const, phone: m.to! }))
      for (const { m, from, phone } of [...incoming, ...echoes]) {
        const text = m.text?.body ?? m.caption ?? (m.type !== 'text' ? `[${m.type}]` : '')
        if (!text) continue
        if (from === 'client' && /^\s*baja\s*$/i.test(text)) {
          await admin.from('clients').update({ consent_reminders: false, consent_promos: false }).eq('artist_id', artist.id).eq('phone', phone)
          continue
        }
        const clientId = await upsertClient(artist.id, phone, names[phone])
        const convId = await upsertConversation(artist.id, clientId)
        const { error } = await admin.from('messages').insert({ conversation_id: convId, artist_id: artist.id, sender: from, text, wa_message_id: m.id, at: new Date(Number(m.timestamp) * 1000).toISOString() })
        if (error?.code === '23505') continue // ya lo teníamos
        const { data: msgs } = await admin.from('messages').select('sender, text').eq('conversation_id', convId).order('at')
        const ex = await readConversation((msgs ?? []).map((x) => ({ from: x.sender, text: x.text })), 1)
        await admin.from('conversations').update({ extracted: ex, updated_at: new Date().toISOString() }).eq('id', convId)
        const { claimsPaid, ...rest } = ex
        await admin.rpc('apply_extraction', { p_artist: artist.id, p_client: clientId, ex: rest, claims_paid: from === 'client' ? claimsPaid ?? null : null })
      }
    }
  }
  return new Response('ok')
})

interface WaMsg { id: string; from: string; to?: string; timestamp: string; type: string; text?: { body: string }; caption?: string }

async function upsertClient(artistId: string, phone: string, name?: string) {
  const { data } = await admin.from('clients').select('id').eq('artist_id', artistId).eq('phone', phone).maybeSingle()
  if (data) return data.id as string
  // Quien escribe por WhatsApp queda como cliente, pero SIN permisos de recordatorio/promos
  // hasta que los acepte (desde el QR/link o respondiendo que sí).
  const { data: c } = await admin.from('clients').insert({ artist_id: artistId, phone, name: name ?? phone, source: 'whatsapp' }).select('id').single()
  return c!.id as string
}
async function upsertConversation(artistId: string, clientId: string) {
  const { data } = await admin.from('conversations').select('id').eq('client_id', clientId).maybeSingle()
  if (data) return data.id as string
  const { data: v } = await admin.from('conversations').insert({ artist_id: artistId, client_id: clientId }).select('id').single()
  return v!.id as string
}
