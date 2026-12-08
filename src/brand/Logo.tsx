import { isMimo } from './brand'

// Marca TUTATU: gota de una sola línea con rulo y ojo + wordmark con la última U propia.
function MarkTutatu({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size * 0.74} height={size} viewBox="4 0 92 124" aria-hidden="true">
      <path d="M66 30 C58 18 50 8 50 8 C50 8 16 48 16 76 A34 34 0 0 0 84 76 C84 62 74 54 62 58" fill="none" stroke="currentColor" strokeWidth="13" strokeLinecap="round" />
      <circle cx="40" cy="66" r="7.5" fill="currentColor" />
    </svg>
  )
}

function WordmarkTutatu({ height = 22, className }: { height?: number; className?: string }) {
  return (
    <svg className={className} style={{ height, display: 'block' }} viewBox="0 -30 669 140" role="img" aria-label="TUTATU">
      <g transform="translate(0 100) scale(0.13333333333333333 -0.13333333333333333)"><path transform="translate(0 0)" d="M310 666H499V0H310ZM18 750H791V583H18Z" fill="currentColor"/><path transform="translate(789 0)" d="M252 332Q252 277 273.5 236.5Q295 196 336.0 174.5Q377 153 437 153Q497 153 538.0 174.5Q579 196 600.5 236.5Q622 277 622 332V750H811V323Q811 221 764.0 145.0Q717 69 633.0 26.5Q549 -16 437 -16Q325 -16 241.0 26.5Q157 69 110.0 145.0Q63 221 63 323V750H252Z" fill="currentColor"/><path transform="translate(1643 0)" d="M310 666H499V0H310ZM18 750H791V583H18Z" fill="currentColor"/><path transform="translate(2432 0)" d="M208 151V304H726V151ZM594 750 940 0H739L442 671H500L204 0H2L349 750Z" fill="currentColor"/><path transform="translate(3355 0)" d="M310 666H499V0H310ZM18 750H791V583H18Z" fill="currentColor"/><path transform="translate(4144 0)" d="M156 750 V332 Q156 68 437 68 Q718 68 718 332 V400 C718 560 640 620 530 575" fill="none" stroke="currentColor" strokeWidth="192" strokeLinecap="butt"/><circle transform="translate(4144 0)" cx="530" cy="575" r="96" fill="currentColor"/></g>
    </svg>
  )
}

// Marca MIMO: una "m" de una sola línea, como un abrazo, con un punto de cariño.
function MarkMimo({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <path d="M14 78 V46 Q14 28 31 28 Q48 28 48 46 V78 M48 46 Q48 28 65 28 Q82 28 82 46 V78" fill="none" stroke="currentColor" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="82" cy="14" r="7" fill="currentColor" />
    </svg>
  )
}
function WordmarkMimo({ height = 22, className }: { height?: number; className?: string }) {
  return (
    <svg className={className} style={{ height, display: 'block' }} viewBox="0 0 148 40" role="img" aria-label="MIMO">
      <text x="0" y="33" fill="currentColor" style={{ font: '700 38px Unbounded, Manrope, sans-serif', letterSpacing: '-1px' }}>mimo</text>
    </svg>
  )
}

export const Mark = isMimo ? MarkMimo : MarkTutatu
export const Wordmark = isMimo ? WordmarkMimo : WordmarkTutatu
