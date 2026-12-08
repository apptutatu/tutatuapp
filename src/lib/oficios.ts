// Oficios: el mismo motor sirve a tatuadores (TUTATU) y a quienes agendan por chat (MIMO):
// barberos, lashistas, manicuristas y peluqueras. Aquí vive todo lo que cambia entre oficios:
// las palabras, los avisos sugeridos y los datos de ejemplo de la demo.
import type { AutoMessages } from './types'

export type Oficio = 'tatuaje' | 'barberia' | 'pestanas' | 'unas' | 'peluqueria'

export interface Palabras {
  oficio: string // "Barbería"
  profesional: string // "barbero"
  servicio: string // "corte"
  servicios: string // "cortes"
  Servicios: string // "Cortes"
  hice: string // "atendí" (en "Recibí el pago y atendí")
  hoy: string // "Hoy atiendes"
  despues: string // "después del corte"
  queSeHace: string // etiqueta del formulario: "Qué se hace"
  cotizar: string // mensaje que abre el cliente por WhatsApp
  tagline: string // "Tú atiendes."
  boton: string // botón de la página pública
  premio: string // premio por sellos
}

export interface OficioDef {
  id: Oficio
  emoji: string
  p: Palabras
  auto: AutoMessages
  demo: {
    slug: string; name: string; studio: string; instagram: string; bio: string; deposit: number
    // [cliente, servicio, precio, meses atrás]
    historia: [string, string, number, number][]
    // c1: viene en 3 días (dijo que transfirió el abono); c2: está cotizando; c3: viene hoy
    c1: { msgs: [string, string, string, string, string]; title: string; price: number; notes?: string }
    c2: { msgs: [string, string]; title: string; design: string; aviso: string }
    c3: { msgs: [string, string]; title: string; price: number; hours: number }
    reactivar: string
  }
}

const antes = (id: string, texto: string) => ({ id, nombre: 'Día antes de la cita', momento: 'antes_cita' as const, cantidad: 1, unidad: 'dias' as const, on: true, texto })

export const OFICIOS: Record<Oficio, OficioDef> = {
  tatuaje: {
    id: 'tatuaje', emoji: '🖋️',
    p: { oficio: 'Tatuaje', profesional: 'tatuador', servicio: 'tatuaje', servicios: 'tatuajes', Servicios: 'Tatuajes', hice: 'tatué', hoy: 'Hoy tatúas', despues: 'después del tatuaje', queSeHace: 'Qué se tatúa', cotizar: 'Quiero cotizar un tatuaje: ', tagline: 'Tú tatúas.', boton: 'Cotizar por WhatsApp', premio: '20% en tu próximo tatuaje' },
    auto: {
      avisos: [
        { id: 'a1', nombre: 'Primera hora', momento: 'despues_tatuaje', cantidad: 1, unidad: 'horas', on: true, texto: '¡Listo tu tatuaje! 🖤 Aún no te apliques crema: espera 3 horas y lávalo con jabón neutro.' },
        { id: 'a2', nombre: 'Cuidados', momento: 'despues_tatuaje', cantidad: 1, unidad: 'dias', on: true, texto: '¿Cómo amaneció tu tatuaje? Crema delgadita 2 o 3 veces al día y nada de sol ni piscina por 2 semanas.' },
        { id: 'a3', nombre: 'Próximo tatuaje', momento: 'despues_tatuaje', cantidad: 1, unidad: 'meses', on: true, texto: 'Ya pasó un mes desde tu tatuaje. ¿Se viene el próximo? Tienes prioridad en mi agenda 👀' },
        antes('a4', 'Mañana es tu sesión. Llega descansado, comido e hidratado ✨'),
      ], cupo: true, cupoWa: false,
    },
    demo: {
      slug: 'lumbre-ink', name: 'Alex', studio: 'Lumbre Ink', instagram: 'lumbre.ink', bio: 'Fine line y blackwork. Agenda abierta.', deposit: 25000,
      historia: [['c3', 'Manga blackwork · sesión 1', 150000, 10], ['c4', 'Golondrina en tobillo', 70000, 9], ['c3', 'Manga blackwork · sesión 2', 150000, 8], ['c4', 'Flores en antebrazo', 90000, 7], ['c3', 'Manga blackwork · sesión 3', 110000, 5], ['c1', 'Luna fine line', 90000, 2], ['c3', 'Manga blackwork · sesión 4', 110000, 1]],
      c1: { msgs: ['Holaa! quiero agendar la luna que hablamos, en la muñeca, fine line', 'Hola Vale! El valor es $70.000. Para reservar es un abono de $25.000', 'perfecto, puede ser el jueves a las 4?', 'Dale, te dejo el jueves a las 16:00 ✨', 'listo! te transferí $25.000'], title: 'luna · en muñeca', price: 70000, notes: 'Estilo: fine line' },
      c2: { msgs: ['Hola! quiero cotizar una golondrina en el antebrazo, como 12 cm', 'algo fine line, te mando referencia'], title: 'golondrina · en antebrazo · 12 cm', design: 'golondrina', aviso: 'Golondrina en antebrazo, 12 cm, fine line. Ya la anoté.' },
      c3: { msgs: ['Matías! nos vemos hoy a las 12:00 para terminar la manga', 'Vamos! 🔥'], title: 'Manga blackwork · sesión 5', price: 180000, hours: 4 },
      reactivar: '¿Se viene el próximo? Tienes prioridad en la agenda 👀',
    },
  },
  barberia: {
    id: 'barberia', emoji: '💈',
    p: { oficio: 'Barbería', profesional: 'barbero', servicio: 'corte', servicios: 'cortes', Servicios: 'Cortes', hice: 'atendí', hoy: 'Hoy atiendes', despues: 'después del corte', queSeHace: 'Qué se hace', cotizar: 'Quiero agendar un corte: ', tagline: 'Tú atiendes.', boton: 'Agendar por WhatsApp', premio: 'un corte gratis' },
    auto: {
      avisos: [
        { id: 'a1', nombre: 'Al otro día', momento: 'despues_tatuaje', cantidad: 1, unidad: 'dias', on: true, texto: '¿Cómo quedó el corte? 💈 Para que el fade se mantenga, el retoque ideal es en 3 semanas.' },
        { id: 'a2', nombre: 'Toca volver', momento: 'despues_tatuaje', cantidad: 21, unidad: 'dias', on: true, texto: 'Ya van 3 semanas desde tu corte. ¿Te guardo hora esta semana?' },
        antes('a3', 'Mañana te espero ✂️ Si vas a llegar tarde, avísame para mover la hora.'),
      ], cupo: true, cupoWa: false,
    },
    demo: {
      slug: 'barberia-norte', name: 'Nico', studio: 'Barbería Norte', instagram: 'barberianorte', bio: 'Fades, barba y perfilado. Agenda por DM.', deposit: 5000,
      historia: [['c3', 'Fade + barba', 18000, 6], ['c4', 'Corte clásico', 12000, 6], ['c3', 'Fade + barba', 18000, 5], ['c1', 'Corte + perfilado', 15000, 4], ['c3', 'Fade + barba', 18000, 4], ['c4', 'Corte clásico', 12000, 3], ['c3', 'Fade + barba', 18000, 2], ['c1', 'Corte + perfilado', 15000, 2], ['c3', 'Fade + barba', 18000, 1], ['c1', 'Corte + perfilado', 15000, 1]],
      c1: { msgs: ['Wena! tení hora para el jueves? corte y perfilado', 'Hola Vale! Sale $15.000. Para reservar es un abono de $5.000', 'perfecto, puede ser a las 4?', 'Dale, te dejo el jueves a las 16:00 💈', 'listo! te transferí $5.000'], title: 'Corte + perfilado', price: 15000 },
      c2: { msgs: ['Hola! cuánto sale el fade con barba?', 'quiero ir la otra semana'], title: 'Fade + barba', design: 'fade con barba', aviso: 'Fade con barba, para la otra semana. Ya lo anoté.' },
      c3: { msgs: ['Matías! hoy a las 12:00 te espero', 'Vamos! 🔥'], title: 'Fade + barba', price: 18000, hours: 1 },
      reactivar: 'Hace rato no pasas por la barbería. ¿Te guardo hora esta semana? 💈',
    },
  },
  pestanas: {
    id: 'pestanas', emoji: '👁️',
    p: { oficio: 'Pestañas', profesional: 'lashista', servicio: 'servicio', servicios: 'servicios', Servicios: 'Servicios', hice: 'atendí', hoy: 'Hoy atiendes', despues: 'después de la atención', queSeHace: 'Qué se hace', cotizar: 'Quiero agendar pestañas: ', tagline: 'Tú atiendes.', boton: 'Agendar por WhatsApp', premio: 'un retoque gratis' },
    auto: {
      avisos: [
        { id: 'a1', nombre: 'Primeras horas', momento: 'despues_tatuaje', cantidad: 2, unidad: 'horas', on: true, texto: '¡Listas tus pestañas! ✨ No las mojes ni les pongas vapor por 24 horas.' },
        { id: 'a2', nombre: 'Cuidados', momento: 'despues_tatuaje', cantidad: 1, unidad: 'dias', on: true, texto: 'Péinalas con el cepillito cada mañana y evita aceites y desmaquillantes grasos cerca de los ojos.' },
        { id: 'a3', nombre: 'Retoque', momento: 'despues_tatuaje', cantidad: 18, unidad: 'dias', on: true, texto: 'Ya van casi 3 semanas: es buen momento para el retoque. ¿Te agendo? 💕' },
        antes('a4', 'Mañana te espero ✨ Ven sin rímel, por fa.'),
      ], cupo: true, cupoWa: false,
    },
    demo: {
      slug: 'lash-studio-fran', name: 'Fran', studio: 'Lash Studio Fran', instagram: 'lashstudio.fran', bio: 'Extensiones clásicas, volumen y lifting.', deposit: 10000,
      historia: [['c3', 'Extensiones volumen', 35000, 5], ['c4', 'Lifting de pestañas', 25000, 5], ['c3', 'Retoque volumen', 22000, 4], ['c1', 'Extensiones clásicas', 30000, 3], ['c3', 'Retoque volumen', 22000, 3], ['c4', 'Lifting de pestañas', 25000, 2], ['c3', 'Retoque volumen', 22000, 2], ['c1', 'Retoque clásicas', 18000, 2], ['c3', 'Retoque volumen', 22000, 1]],
      c1: { msgs: ['Holaa! quiero agendar extensiones clásicas', 'Hola Vale! Sale $30.000. Para reservar es un abono de $10.000', 'perfecto, puede ser el jueves a las 4?', 'Dale, te dejo el jueves a las 16:00 ✨', 'listo! te transferí $10.000'], title: 'Extensiones clásicas', price: 30000 },
      c2: { msgs: ['Hola! cuánto sale el lifting de pestañas?', 'nunca me lo he hecho jaja'], title: 'Lifting de pestañas', design: 'lifting de pestañas', aviso: 'Lifting de pestañas, primera vez. Ya lo anoté.' },
      c3: { msgs: ['Mati! hoy a las 12:00 tu retoque', 'Siii 💕'], title: 'Retoque volumen', price: 22000, hours: 2 },
      reactivar: '¡Hace rato no te veo! ¿Agendamos tus pestañas? 💕',
    },
  },
  unas: {
    id: 'unas', emoji: '💅',
    p: { oficio: 'Uñas', profesional: 'manicurista', servicio: 'servicio', servicios: 'servicios', Servicios: 'Servicios', hice: 'atendí', hoy: 'Hoy atiendes', despues: 'después de la atención', queSeHace: 'Qué se hace', cotizar: 'Quiero agendar uñas: ', tagline: 'Tú atiendes.', boton: 'Agendar por WhatsApp', premio: 'un diseño gratis' },
    auto: {
      avisos: [
        { id: 'a1', nombre: 'Cuidados', momento: 'despues_tatuaje', cantidad: 1, unidad: 'dias', on: true, texto: '¿Cómo están tus uñas? 💅 Usa guantes al lavar y aceite de cutícula en las noches.' },
        { id: 'a2', nombre: 'Retoque', momento: 'despues_tatuaje', cantidad: 18, unidad: 'dias', on: true, texto: 'Ya van casi 3 semanas. ¿Agendamos tu retoque antes de que crezcan?' },
        antes('a3', 'Mañana te espero 💅 Si tienes un diseño de referencia, mándamelo antes.'),
      ], cupo: true, cupoWa: false,
    },
    demo: {
      slug: 'unas-de-cata', name: 'Cata', studio: 'Uñas de Cata', instagram: 'unasdecata', bio: 'Acrílicas, permanente y diseños a mano.', deposit: 5000,
      historia: [['c3', 'Acrílicas con diseño', 28000, 5], ['c4', 'Esmaltado permanente', 16000, 5], ['c3', 'Retoque acrílicas', 20000, 4], ['c1', 'Esmaltado permanente', 16000, 3], ['c3', 'Retoque acrílicas', 20000, 3], ['c4', 'Esmaltado permanente', 16000, 2], ['c3', 'Retoque acrílicas', 20000, 2], ['c1', 'Esmaltado permanente', 16000, 1], ['c3', 'Retoque acrílicas', 20000, 1]],
      c1: { msgs: ['Holaa! quiero agendar esmaltado permanente', 'Hola Vale! Sale $16.000. Para reservar es un abono de $5.000', 'perfecto, puede ser el jueves a las 4?', 'Dale, te dejo el jueves a las 16:00 💅', 'listo! te transferí $5.000'], title: 'Esmaltado permanente', price: 16000 },
      c2: { msgs: ['Hola! cuánto salen las acrílicas con diseño?', 'te mando referencia'], title: 'Acrílicas con diseño', design: 'acrílicas con diseño', aviso: 'Acrílicas con diseño, mandará referencia. Ya lo anoté.' },
      c3: { msgs: ['Mati! hoy a las 12:00 tu retoque', 'Siii 💅'], title: 'Retoque acrílicas', price: 20000, hours: 2 },
      reactivar: '¡Hace rato no te veo! ¿Agendamos tus uñas? 💅',
    },
  },
  peluqueria: {
    id: 'peluqueria', emoji: '💇',
    p: { oficio: 'Peluquería', profesional: 'peluquera', servicio: 'servicio', servicios: 'servicios', Servicios: 'Servicios', hice: 'atendí', hoy: 'Hoy atiendes', despues: 'después de la atención', queSeHace: 'Qué se hace', cotizar: 'Quiero agendar una hora: ', tagline: 'Tú atiendes.', boton: 'Agendar por WhatsApp', premio: '20% en tu próximo color' },
    auto: {
      avisos: [
        { id: 'a1', nombre: 'Cuidado del color', momento: 'despues_tatuaje', cantidad: 1, unidad: 'dias', on: true, texto: 'Para que el color dure: no laves tu pelo por 48 horas y usa shampoo sin sulfatos ✨' },
        { id: 'a2', nombre: 'Retoque', momento: 'despues_tatuaje', cantidad: 6, unidad: 'dias', on: false, texto: '¿Cómo te has sentido con el pelo? Si algo no te gustó, avísame y lo vemos.' },
        { id: 'a3', nombre: 'Toca volver', momento: 'despues_tatuaje', cantidad: 2, unidad: 'meses', on: true, texto: 'Ya van 2 meses. ¿Te agendo para el retoque de raíz o un corte?' },
        antes('a4', 'Mañana te espero 💇 Ven con el pelo seco y sin productos, por fa.'),
      ], cupo: true, cupoWa: false,
    },
    demo: {
      slug: 'salon-aurora', name: 'Aurora', studio: 'Salón Aurora', instagram: 'salon.aurora', bio: 'Color, balayage y cortes.', deposit: 15000,
      historia: [['c3', 'Balayage', 85000, 8], ['c4', 'Corte y brushing', 22000, 7], ['c3', 'Retoque de raíz', 35000, 6], ['c1', 'Corte y brushing', 22000, 5], ['c3', 'Retoque de raíz', 35000, 4], ['c4', 'Corte y brushing', 22000, 3], ['c3', 'Retoque de raíz', 35000, 2], ['c1', 'Mechas', 60000, 1]],
      c1: { msgs: ['Holaa! quiero agendar corte y brushing', 'Hola Vale! Sale $22.000. Para reservar es un abono de $15.000', 'perfecto, puede ser el jueves a las 4?', 'Dale, te dejo el jueves a las 16:00 💇', 'listo! te transferí $15.000'], title: 'Corte y brushing', price: 22000 },
      c2: { msgs: ['Hola! quiero cotizar un balayage', 'tengo el pelo hasta los hombros'], title: 'Balayage', design: 'balayage', aviso: 'Balayage, pelo hasta los hombros. Ya lo anoté.' },
      c3: { msgs: ['Mati! hoy a las 12:00 tu retoque de raíz', 'Siii ✨'], title: 'Retoque de raíz', price: 35000, hours: 2 },
      reactivar: '¡Hace rato no te veo! ¿Te agendo para el color? ✨',
    },
  },
}

export const OFICIOS_MIMO: Oficio[] = ['barberia', 'pestanas', 'unas', 'peluqueria']
export const oficioDe = (o?: Oficio | null): OficioDef => OFICIOS[o ?? 'tatuaje'] ?? OFICIOS.tatuaje
export const palabras = (o?: Oficio | null): Palabras => oficioDe(o).p
