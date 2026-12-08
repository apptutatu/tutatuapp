# TUTATU

El manager inteligente de los tatuadores. **Tú tatúas. TUTATU anota, cobra y recuerda.**

El tatuador sigue usando WhatsApp. TUTATU lee las conversaciones y anota solo los clientes,
cotizaciones, precios, descuentos y citas. Hay sólo dos acciones manuales:

1. **Recibí el abono**
2. **Recibí el pago y tatué**

Con esos dos toques se actualizan solos los ingresos, el historial del cliente y los sellos.

**El proceso del tatuador no cambia.** Cotiza y responde por WhatsApp como siempre; la IA nunca
escribe por él. Solo lee el chat para guardar la ficha de cada cliente (qué se tatuó, cuánto pagó),
su agenda del año y sus números (Hoy → Tu año en números).

Los avisos al cliente los escribe el propio tatuador y elige cuándo salen (Perfil → Tus avisos):
por ejemplo "1 hora después del tatuaje: aún no te apliques crema", "al día siguiente: cuidados",
"al mes: ¿se viene el próximo?", "el día antes de la cita", un cupo libre si alguien cancela, y los
descuentos que mande desde Clientes con día y hora. Le llegan al cliente por su tarjeta (Wallet) y
por WhatsApp, solo si aceptó, sin descargar nada. Así el tatuador le aparece directo a quienes se
unieron a su grupo con el QR o el link, sin depender de Instagram.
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


## Ver la app desde GitHub (demo)

Cada vez que se sube un cambio a `main`, GitHub publica la app sola en:

**https://apptutatu.github.io/tutatuapp/**

- Abre en modo demo, con datos de ejemplo (Alex / Lumbre Ink). Nada se envía a clientes reales.
- La página que ve el cliente al escanear el QR: https://apptutatu.github.io/tutatuapp/t/lumbre-ink
- **MIMO** (la misma app para barberos, lashistas, manicuristas y peluqueras): https://apptutatu.github.io/tutatuapp/mimo/ — al entrar se elige el oficio.
- En el celular puedes "Agregar a pantalla de inicio" y queda como app.
- Para volver a los datos de ejemplo, borra los datos del sitio en el navegador.
- El estado de cada publicación se ve en la pestaña **Actions** del repo.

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

## Tarjeta en Google Wallet

Cómo se activa la tarjeta real y qué cuentas crear: ver `docs/WALLET.md`.

## Dos marcas, un motor: TUTATU y MIMO

- `VITE_BRAND=mimo` compila MIMO; sin esa variable se compila TUTATU.
- Lo que cambia entre oficios (palabras, avisos sugeridos, datos de ejemplo) está en `src/lib/oficios.ts`.
- La marca (nombre, lema, logo, colores) está en `src/brand/`; el ícono y el manifest de MIMO, en `brand-mimo/`.
- En la base de datos, `artists.oficio` guarda el oficio (`tatuaje`, `barberia`, `pestanas`, `unas`, `peluqueria`).
