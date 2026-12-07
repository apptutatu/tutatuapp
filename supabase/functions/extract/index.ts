// POST { conversationId, newCount } — lo llama la app después de guardar mensajes.
// Verifica que la conversación sea del tatuador que llama, lee con IA y actualiza la reserva.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { admin, cors, json } from '../_shared/admin.ts'
import { readConversation } from '../_shared/ai.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const auth = req.headers.get('Authorization') ?? ''
  const user = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } })
  const { conversationId, newCount = 1 } = await req.json()
  // Con el token del usuario: si RLS no lo deja ver la conversación, no es suya.
  const { data: conv } = await user.from('conversations').select('id, artist_id, client_id').eq('id', conversationId).maybeSingle()
  if (!conv) return json({ error: 'No autorizado' }, 403)
  const result = await processConversation(conv.id, conv.artist_id, conv.client_id, newCount)
  return json(result)
})

export async function processConversation(conversationId: string, artistId: string, clientId: string, newCount: number) {
  const { data: msgs } = await admin.from('messages').select('sender, text').eq('conversation_id', conversationId).order('at')
  const ex = await readConversation((msgs ?? []).map((m) => ({ from: m.sender, text: m.text })), newCount)
  await admin.from('conversations').update({ extracted: ex, updated_at: new Date().toISOString() }).eq('id', conversationId)
  const { claimsPaid, ...rest } = ex
  const { data: bookingId, error } = await admin.rpc('apply_extraction', { p_artist: artistId, p_client: clientId, ex: rest, claims_paid: claimsPaid ?? null })
  if (error) throw error
  return { extracted: ex, bookingId }
}
