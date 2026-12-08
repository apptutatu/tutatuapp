import { describe, it, expect } from 'vitest'
import { generateKeyPairSync, createVerify } from 'node:crypto'
import { saveUrl, signJwt, loyaltyObject, objectId, walletConfig } from '../../supabase/functions/_shared/gwallet'

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
const sa = { client_email: 'tutatu@demo.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString() }
const artist = { id: 'a1', slug: 'lumbre-ink', name: 'Alex', studio: 'Lumbre Ink', whatsapp: '+56 9 1234 5678', stamps_for_reward: 5, reward_text: '20% en tu próximo tatuaje' }
const client = { id: '8f1c2d3e-0000-4000-8000-000000000001', name: 'Camila R.', stamps: 7 }
const decode = (part: string) => JSON.parse(Buffer.from(part, 'base64url').toString())

describe('Google Wallet', () => {
  it('firma un JWT RS256 que se puede verificar', async () => {
    const jwt = await signJwt({ hola: 'mundo' }, sa)
    const [h, b, s] = jwt.split('.')
    expect(decode(h)).toEqual({ alg: 'RS256', typ: 'JWT' })
    const v = createVerify('RSA-SHA256'); v.update(`${h}.${b}`)
    expect(v.verify(publicKey, Buffer.from(s, 'base64url'))).toBe(true)
  })
  it('arma el link para guardar la tarjeta con la clase y la tarjeta del cliente', async () => {
    const url = await saveUrl('3388000000012345', sa, artist, client, 'https://tutatu.cl')
    expect(url.startsWith('https://pay.google.com/gp/v/save/')).toBe(true)
    const p = decode(url.split('/save/')[1].split('.')[1])
    expect(p.aud).toBe('google'); expect(p.typ).toBe('savetowallet')
    expect(p.payload.loyaltyClasses[0].id).toBe('3388000000012345.tutatu_lumbre-ink')
    const o = p.payload.loyaltyObjects[0]
    expect(o.id).toBe(objectId('3388000000012345', client))
    expect(o.accountName).toBe('Camila R.')
    expect(o.loyaltyPoints.balance.string).toBe('5/5') // no pasa del máximo
    expect(o.barcode.value).toBe('https://tutatu.cl/t/lumbre-ink')
  })
  it('incluye el botón de WhatsApp del tatuador', () => {
    const o = loyaltyObject('1', artist, client, 'https://tutatu.cl')
    expect(o.linksModuleData.uris[0].uri).toBe('https://wa.me/56912345678')
  })
  it('sin variables de entorno, la tarjeta queda desactivada', () => {
    expect(walletConfig(() => undefined)).toBeNull()
    expect(walletConfig((k) => ({ GOOGLE_WALLET_ISSUER_ID: '1', GOOGLE_WALLET_SERVICE_ACCOUNT: JSON.stringify(sa), PUBLIC_URL: 'https://tutatu.cl/' } as Record<string, string>)[k])?.publicUrl).toBe('https://tutatu.cl')
  })
})
