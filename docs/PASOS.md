# Paso a paso para poner TUTATU en marcha

Hazlo en orden. Cada paso funciona aunque no hayas hecho los siguientes.
Costo hasta el paso 4: **$0**.

## 1. Publicar la app (gratis) — Cloudflare Pages

1. Crea una cuenta en https://dash.cloudflare.com
2. *Workers & Pages* → *Create* → *Pages* → *Connect to Git* → elige el repositorio `tutatuapp`.
3. Configuración:
   - Build command: `npm run build`
   - Output directory: `dist`
4. Para que funcionen los links como `/t/tu-nombre`, ya viene el archivo `public/_redirects`.
5. Listo: queda en `https://tutatuapp.pages.dev` en **modo demo**.

> Cada vez que se suba un cambio a GitHub, Cloudflare publica la nueva versión solo.

## 2. Base de datos (gratis para empezar) — Supabase

1. Crea un proyecto en https://supabase.com (región São Paulo, la más cercana a Chile).
2. *SQL Editor* → *New query* → pega todo `supabase/migrations/0001_init.sql` → *Run*.
3. *Project Settings → API*: copia **Project URL** y **anon public key**.
4. En Cloudflare Pages → *Settings → Environment variables* agrega:
   - `VITE_SUPABASE_URL` = Project URL
   - `VITE_SUPABASE_ANON_KEY` = anon key
   - `VITE_PUBLIC_URL` = tu dominio (ej. `https://tutatu.cl`)
5. *Authentication → URL Configuration*: pon tu dominio en *Site URL*.
6. Vuelve a publicar (*Deployments → Retry*). Ahora la app pide correo y deja de ser demo.

> Nunca pegues la **service_role key** en Cloudflare ni en la app. Esa sólo va en las funciones (paso 3).

## 3. Funciones del servidor — Supabase Edge Functions

Necesitas la terminal una sola vez (o pídele a Claude que lo haga contigo):

```bash
npx supabase login
npx supabase link --project-ref TU-PROYECTO
npx supabase functions deploy extract
npx supabase functions deploy whatsapp-webhook
npx supabase functions deploy reminders
```

Secretos (*Edge Functions → Secrets*):

| Nombre | Para qué |
|---|---|
| `ANTHROPIC_API_KEY` | Que la IA lea los chats (sin esto usa el lector por reglas, gratis) |
| `ANTHROPIC_MODEL` | Opcional, por defecto `claude-haiku-5-5` (el más barato) |
| `WHATSAPP_VERIFY_TOKEN` | Una palabra secreta que inventas tú (paso 4) |
| `WHATSAPP_APP_SECRET` | De Meta (paso 4) |
| `WHATSAPP_TOKEN` | De Meta (paso 4) |
| `WHATSAPP_TEMPLATE` | Nombre de la plantilla aprobada (paso 4) |
| `CRON_SECRET` | Otra palabra secreta para los recordatorios |

Para que los recordatorios salgan cada hora: *Database → Extensions* activa `pg_cron` y `pg_net`,
y corre el bloque de `supabase/migrations/0002_cron.sql` (quitando los `--` y poniendo tus datos).

## 4. WhatsApp Business (Meta)

> Para conectar a muchos tatuadores con su propio número (Coexistence), lee **[WHATSAPP.md](WHATSAPP.md)**: necesitas empresa constituida y ser Tech Provider. Lo de abajo sirve para probar con un número.

1. https://developers.facebook.com → *Crear app* → tipo *Business* → agrega **WhatsApp**.
2. Conecta el número del estudio. Con **Coexistence** el tatuador sigue usando su app de
   WhatsApp Business normal y TUTATU recibe copia de los mensajes.
3. *WhatsApp → Configuration → Webhook*:
   - URL: `https://TU-PROYECTO.supabase.co/functions/v1/whatsapp-webhook`
   - Verify token: el mismo `WHATSAPP_VERIFY_TOKEN`
   - Suscribe: `messages` (y `smb_message_echoes` si usas Coexistence)
4. Copia el *Phone number ID* y guárdalo en la tabla `artists`, columna `wa_phone_number_id`
   (Supabase → *Table editor*).
5. Crea una plantilla de mensaje categoría **Utility**, idioma español, por ejemplo:
   `Hola! Te escribe {{1}}: {{2}}` y ponle el nombre que usaste en `WHATSAPP_TEMPLATE`.

Costos en Chile desde octubre de 2026: utilidad US$0,023 por mensaje; marketing US$0,102; respuestas de servicio 1.000 gratis al mes. Lo que el tatuador responde desde su app WhatsApp Business es gratis.

## 5. Dominio

`tutatu.cl` en https://nic.cl (~$9.940 + IVA al año). En Cloudflare Pages → *Custom domains*.

## 6. Pendiente (siguientes etapas)

- **Apple Wallet**: cuenta Apple Developer (US$99/año) y un certificado *Pass Type ID*.
- **Google Wallet**: cuenta de emisor en Google Pay & Wallet Console (gratis).
- **Cobro de planes**: Flow (3,19% + IVA por transacción).
- **Anuncios**: cuenta de Google AdSense; reemplazar el contenido de `src/components/Ad.tsx`.
- **App en tiendas**: por ahora es PWA (se instala desde el navegador con "Agregar a inicio").
- Notificaciones push al tatuador: generar claves VAPID y guardar la suscripción.
- Protección anti-spam en el formulario público (Cloudflare Turnstile, gratis).
- Registrar la marca TUTATU en INAPI.

## Seguridad y datos (Ley 21.719)

- Cada tatuador sólo ve sus datos (Row Level Security en todas las tablas).
- Los pagos sólo se crean con las funciones `confirm_*`: no se pueden insertar a mano.
- Los recordatorios sólo se programan si el cliente dio permiso; las promos tienen permiso aparte.
- Si el cliente responde "BAJA", se apagan sus permisos automáticamente.
