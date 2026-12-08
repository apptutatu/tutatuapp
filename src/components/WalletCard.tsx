// Vista previa de la tarjeta que el cliente guarda en Google Wallet (y más adelante en Apple Wallet).
// Se ve igual que el pase real: fondo oscuro, nombre del estudio, sellos y QR a la página del tatuador.
import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Mark } from '../brand/Logo'

export interface WalletCardProps {
  studio: string
  clientName: string
  stamps: number
  goal: number
  reward: string
  link: string
  aviso?: string // aviso de ejemplo que se muestra como notificación arriba de la tarjeta
}

export function WalletCard({ studio, clientName, stamps, goal, reward, link, aviso }: WalletCardProps) {
  const [qr, setQr] = useState('')
  useEffect(() => { QRCode.toDataURL(link, { margin: 1, width: 240, color: { dark: '#141217', light: '#FFFFFF' } }).then(setQr) }, [link])
  return (
    <div className="wallet">
      {aviso && (
        <div className="wallet-notif" role="note">
          <span className="wallet-notif-icon"><Mark size={20} /></span>
          <span><b>{studio}</b><br />{aviso}</span>
        </div>
      )}
      <div className="wallet-card" aria-label={`Tarjeta de ${clientName} en ${studio}`}>
        <div className="row between">
          <div className="row" style={{ gap: 10 }}><span className="wallet-logo"><Mark size={22} /></span><b>{studio}</b></div>
          <span className="tiny" style={{ opacity: .7 }}>Sellos</span>
        </div>
        <div className="row between" style={{ alignItems: 'flex-end' }}>
          <div>
            <span className="tiny" style={{ opacity: .7 }}>Cliente</span>
            <div style={{ fontWeight: 800, fontSize: 18 }}>{clientName}</div>
          </div>
          <span className="wallet-count">{Math.min(stamps, goal)}/{goal}</span>
        </div>
        <div className="stamps" style={{ color: 'var(--li)' }}>{Array.from({ length: goal }, (_, i) => <i key={i} className={i < stamps ? 'on' : ''} />)}</div>
        <span className="small" style={{ opacity: .8 }}>Tu premio: {reward}</span>
        <div className="wallet-qr">{qr && <img src={qr} alt="Código QR de la página del tatuador" />}<span className="tiny">Muéstralo en el estudio</span></div>
      </div>
    </div>
  )
}
