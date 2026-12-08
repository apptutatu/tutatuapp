# TUTATU

El manager inteligente de los tatuadores. **Tú tatúas. TUTATU anota, cobra y recuerda.**

El tatuador sigue usando WhatsApp. TUTATU lee las conversaciones y anota solo los clientes,
cotizaciones, precios, descuentos y citas. Hay sólo dos acciones manuales:

1. **Recibí el abono**
2. **Recibí el pago y tatué**

Con esos dos toques se actualizan solos los ingresos, el historial del cliente y los sellos.

**El tatuador cotiza y responde como siempre.** La IA solo lee el chat para anotar; nunca escribe
por él. TUTATU le escribe al cliente solo en los momentos que el tatuador elige en Perfil →
Mensajes automáticos: el día antes de la cita, los cuidados después del tatuaje, un recordatorio
al mes ("¿se viene el próximo?"), un cupo que se liberó por una cancelación, y los descuentos que él
mande. Solo a clientes que dieron permiso.
Un "te transferí" en el chat **nunca** marca algo como pagado: sólo crea un aviso para confirmar.

El cliente no descarga nada: escanea el QR o abre el link de la bio, guarda al tatuador
y empieza a recibir recordatorios.

## Probarla ahora (modo demo, sin backend)

```bash
npm install
npm run dev
```

Abre http://localhost:5173. Sin claves de Supabase la app funciona en **modo demo**
(datos de ejemplo guardados en el navegador, con la etiqueta "DEMO").
La página pública de ejemplo está en http://localhost:5173/t/lumbre-ink

## Qué hay

| Parte | Dónde | Estado |
|---|---|---|
| App del tatuador (Hoy, Chats, Agenda, Clientes, Perfil, Asistente) | `src/screens` | ✅ |
| Confirmar abono / pago + sesión, excepciones (cancelar, devolver, reagendar, no asistió) | `src/components/BookingSheets.tsx` | ✅ |
| Perfil público con QR, cotizar por WhatsApp, guardar con permisos | `src/screens/Publico.tsx` | ✅ |
| Pegar un chat de WhatsApp y que se lea solo | `src/screens/Chats.tsx` | ✅ |
| Lector de chats por reglas (gratis) | `src/lib/extract.ts` | ✅ con tests |
| Reglas de negocio | `src/lib/engine.ts` | ✅ con tests |
| Campañas con permisos y límite de 1 cada 30 días | `src/screens/Clientes.tsx` | ✅ |
| Base de datos con seguridad por tatuador (RLS) | `supabase/migrations/0001_init.sql` | ✅ probada en Postgres |
| Lectura de chats con IA (Claude) con respaldo por reglas | `supabase/functions/extract` | ✅ falta tu clave |
| Webhook de WhatsApp Business | `supabase/functions/whatsapp-webhook` | ✅ falta conectar Meta |
| Envío de recordatorios cada hora | `supabase/functions/reminders` | ✅ falta plantilla en Meta |
| App instalable (PWA) | `public/manifest.webmanifest`, `public/sw.js` | ✅ |
| Tarjeta Apple Wallet / Google Wallet | — | ⏳ pendiente (necesita certificados) |
| Cobro de planes con Flow | — | ⏳ pendiente |
| Anuncios (AdSense) | `src/components/Ad.tsx` | ⏳ espacio listo, falta cuenta |

## Comandos

```bash
npm run dev        # desarrollo
npm test           # tests
npm run build      # versión para publicar (carpeta dist)
```

## Ponerla en internet de verdad

Sigue **[docs/PASOS.md](docs/PASOS.md)**: paso a paso, sin saber programar.
