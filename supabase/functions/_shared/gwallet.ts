// Tarjeta del cliente en Google Wallet (gratis). Es el canal principal de los avisos: cada aviso
// llega como notificación de la tarjeta. Ver docs/WALLET.md para crear la cuenta de emisor.
//
// Variables de entorno (secrets de Supabase):
//   GOOGLE_WALLET_ISSUER_ID       número de emisor de la consola de Google Pay & Wallet
//   GOOGLE_WALLET_SERVICE_ACCOUNT JSON completo de la cuenta de servicio (client_email, private_key)
//   PUBLIC_URL                    dirección pública de la app, p. ej. https://tutatu.cl
//
// Este archivo no usa nada propio de Deno, así se puede probar con vitest.

export interface WalletArtist { id: string; slug: string; name: string; studio: string; whatsapp?: string | null; stamps_for_reward: number; reward_text: string }
export interface WalletClient { id: string; name: string; stamps: number }
export interface ServiceAccount { client_email: string; private_key: string }

const b64url = (data: Uint8Array | string) => {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function importKey(pem: string) {
  const body = pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')
  const der = Uint8Array.from(atob(body), (c) => c.charCodeAt(0))
  return crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign'])
}

/** Firma un JWT RS256 con la llave de la cuenta de servicio. */
export async function signJwt(payload: Record<string, unknown>, sa: ServiceAccount) {
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const body = b64url(JSON.stringify(payload))
  const key = await importKey(sa.private_key)
  const sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(`${head}.${body}`)))
  return `${head}.${body}.${b64url(sig)}`
}

// Los ids de Google solo aceptan letras, números, punto, guion y guion bajo.
const safe = (s: string) => s.replace(/[^\w.-]/g, '_')
export const classId = (issuer: string, a: WalletArtist) => `${issuer}.tutatu_${safe(a.slug)}`
export const objectId = (issuer: string, c: Pick<WalletClient, 'id'>) => `${issuer}.cliente_${safe(c.id)}`

const stampsText = (a: WalletArtist, c: WalletClient) => `${Math.min(c.stamps, a.stamps_for_reward)}/${a.stamps_for_reward}`

/** La "clase" es el diseño de la tarjeta de un tatuador; el "objeto" es la tarjeta de cada cliente. */
export function loyaltyClass(issuer: string, a: WalletArtist, publicUrl: string) {
  return {
    id: classId(issuer, a),
    issuerName: a.studio || a.name,
    programName: `Clientes de ${a.studio || a.name}`,
    programLogo: { sourceUri: { uri: `${publicUrl}/icon-512.png` }, contentDescription: { defaultValue: { language: 'es', value: 'TUTATU' } } },
    hexBackgroundColor: '#141217',
    reviewStatus: 'UNDER_REVIEW',
    countryCode: 'CL',
    multipleDevicesAndHoldersAllowedStatus: 'ONE_USER_ALL_DEVICES',
  }
}

export function loyaltyObject(issuer: string, a: WalletArtist, c: WalletClient, publicUrl: string) {
  const page = `${publicUrl}/t/${a.slug}`
  const links = [{ uri: page, description: `Página de ${a.name}`, id: 'pagina' }]
  if (a.whatsapp) links.unshift({ uri: `https://wa.me/${a.whatsapp.replace(/\D/g, '')}`, description: `Escribirle a ${a.name} por WhatsApp`, id: 'wa' })
  return {
    id: objectId(issuer, c),
    classId: classId(issuer, a),
    state: 'ACTIVE',
    accountId: c.id.slice(0, 8),
    accountName: c.name,
    loyaltyPoints: { label: 'Sellos', balance: { string: stampsText(a, c) } },
    textModulesData: [{ id: 'premio', header: 'Tu premio', body: `Al completar ${a.stamps_for_reward} sellos: ${a.reward_text}.` }],
    linksModuleData: { uris: links },
    barcode: { type: 'QR_CODE', value: page, alternateText: 'Muéstralo en el estudio' },
  }
}

/** Link "Guardar en Google Wallet". Crea la clase y la tarjeta si no existen. */
export async function saveUrl(issuer: string, sa: ServiceAccount, a: WalletArtist, c: WalletClient, publicUrl: string) {
  const jwt = await signJwt({
    iss: sa.client_email, aud: 'google', typ: 'savetowallet', iat: Math.floor(Date.now() / 1000),
    origins: [publicUrl],
    payload: { loyaltyClasses: [loyaltyClass(issuer, a, publicUrl)], loyaltyObjects: [loyaltyObject(issuer, a, c, publicUrl)] },
  }, sa)
  return `https://pay.google.com/gp/v/save/${jwt}`
}

const API = 'https://walletobjects.googleapis.com/walletobjects/v1'

async function accessToken(sa: ServiceAccount) {
  const now = Math.floor(Date.now() / 1000)
  const assertion = await signJwt({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/wallet_object.issuer', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }, sa)
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  })
  if (!r.ok) throw new Error(`Google token ${r.status}`)
  return (await r.json()).access_token as string
}

export type NotifyResult = 'enviado' | 'sin_tarjeta' | 'error'

/**
 * Manda un aviso como notificación de la tarjeta. Google permite hasta 3 notificaciones
 * por tarjeta cada 24 horas; las demás quedan visibles en la tarjeta sin sonar.
 * 'sin_tarjeta' = el cliente todavía no guardó la tarjeta en su celular.
 */
export async function notify(issuer: string, sa: ServiceAccount, c: Pick<WalletClient, 'id'>, header: string, body: string, msgId: string): Promise<NotifyResult> {
  const token = await accessToken(sa)
  const r = await fetch(`${API}/loyaltyObject/${encodeURIComponent(objectId(issuer, c))}/addMessage`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: { id: safe(msgId), header, body, messageType: 'TEXT_AND_NOTIFY' } }),
  })
  if (r.status === 404) return 'sin_tarjeta'
  if (!r.ok) { console.error('Google Wallet', r.status, await r.text()); return 'error' }
  return 'enviado'
}

/** Actualiza los sellos que muestra la tarjeta. */
export async function updateStamps(issuer: string, sa: ServiceAccount, a: WalletArtist, c: WalletClient) {
  const token = await accessToken(sa)
  const r = await fetch(`${API}/loyaltyObject/${encodeURIComponent(objectId(issuer, c))}?updateMask=loyaltyPoints`, {
    method: 'PATCH', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ loyaltyPoints: { label: 'Sellos', balance: { string: stampsText(a, c) } } }),
  })
  return r.ok
}

/** Lee la configuración desde variables de entorno; null si Google Wallet no está configurado. */
export function walletConfig(env: (k: string) => string | undefined) {
  const issuer = env('GOOGLE_WALLET_ISSUER_ID'), raw = env('GOOGLE_WALLET_SERVICE_ACCOUNT')
  if (!issuer || !raw) return null
  try { return { issuer, sa: JSON.parse(raw) as ServiceAccount, publicUrl: (env('PUBLIC_URL') ?? '').replace(/\/$/, '') } } catch { return null }
}
