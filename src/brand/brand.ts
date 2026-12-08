// Dos marcas, un mismo motor. Se elige al compilar con VITE_BRAND=mimo (por defecto TUTATU).
// TUTATU: tatuadores. MIMO: barberos, lashistas, manicuristas y peluqueras que agendan por chat.
export type BrandId = 'tutatu' | 'mimo'

export interface Brand {
  id: BrandId
  name: string // como se escribe en textos: "TUTATU", "MIMO"
  storageKey: string // demo: cada marca guarda su propia demo en el navegador
  frase: string // segunda mitad del lema: "TUTATU les recuerda que sigues aquí."
}

const BRANDS: Record<BrandId, Brand> = {
  tutatu: { id: 'tutatu', name: 'TUTATU', storageKey: 'tutatu-app-v1', frase: 'TUTATU les recuerda que sigues aquí.' },
  mimo: { id: 'mimo', name: 'MIMO', storageKey: 'mimo-app-v1', frase: 'MIMO les recuerda que sigues aquí.' },
}

export const BRAND: Brand = BRANDS[(import.meta.env.VITE_BRAND as BrandId) === 'mimo' ? 'mimo' : 'tutatu']
export const isMimo = BRAND.id === 'mimo'

import { palabras, type Oficio } from '../lib/oficios'
/** El lema completo: "Tú tatúas. TUTATU les recuerda que sigues aquí." / "Tú atiendes. MIMO les recuerda…" */
export const lemaDe = (o?: Oficio | null) => `${o || !isMimo ? palabras(o).tagline : 'Tú atiendes.'} ${BRAND.frase}`
