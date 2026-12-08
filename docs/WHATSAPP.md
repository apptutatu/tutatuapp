# Conectar WhatsApp a TUTATU

Investigado en diciembre de 2026 con la documentación de Meta. Las reglas de Meta cambian seguido:
revisa los links antes de cada paso.

## La idea en una frase

Cada tatuador sigue usando **su app WhatsApp Business de siempre**. Con **Coexistence** ese mismo
número se conecta además a la **Cloud API** de Meta, y TUTATU recibe copia de los mensajes
(los del cliente y las respuestas del tatuador) para leerlos con IA y mandar recordatorios.

## Qué necesita el tatuador

- App **WhatsApp Business** (no la normal) versión 2.24.17 o más nueva.
- Una cuenta de Facebook o Meta Business para el paso de autorización.
- Abrir la app de vez en cuando: si el celular principal pasa unos 14 días sin usarse, Meta desconecta el número.

Qué cambia en su app al conectarse:
- Las **listas de difusión** quedan solo de lectura.
- Se apagan los mensajes temporales, los de "ver una vez" y la ubicación en tiempo real en chats 1 a 1.
- Los grupos no se sincronizan.
- Se desvinculan los dispositivos enlazados, como WhatsApp Web. Puede volver a vincular hasta 4.

Lo que responde desde su app **sigue siendo gratis**.

## Qué necesitas tú (TUTATU) — una sola vez

1. **Constituir la empresa** (por ejemplo una SpA en *Tu Empresa en un Día*) para tener RUT y documentos.
   Meta verifica empresas, no personas.
2. **Portafolio comercial** en https://business.facebook.com con el nombre legal, dirección, teléfono y sitio web (tutatu.cl) iguales a los documentos.
3. **Verificación del negocio** en el Centro de seguridad del portafolio.
4. **App de Meta** en https://developers.facebook.com con el caso de uso *WhatsApp*. No uses la palabra "WhatsApp" en el nombre de la app.
5. **Política de privacidad** publicada en tutatu.cl (la redacta el abogado; todavía no existe).
6. **App Review** para los permisos `whatsapp_business_messaging` y `whatsapp_business_management`. Meta pide dos videos:
   - uno donde se envía un mensaje desde TUTATU y llega a WhatsApp;
   - otro creando una plantilla.
7. **Access Verification**, que según Twilio tarda unos 5 días hábiles.
8. Listo: eres **Tech Provider**. Antes de completar esto puedes conectar hasta **10 tatuadores nuevos por semana**; después, hasta **200 por semana**.

## Cómo se conecta cada tatuador (Embedded Signup)

En el Perfil de TUTATU irá un botón **"Conectar mi WhatsApp"** que abre la ventana oficial de Meta:

1. El tatuador entra con Facebook.
2. Elige o crea su portafolio.
3. Escanea un QR con su app WhatsApp Business.
4. Acepta compartir el historial, si quiere.

TUTATU recibe el `phone_number_id` y lo guarda en la tabla `artists` (columna `wa_phone_number_id`).
Hay **24 horas** para sincronizar contactos e historial.

Webhooks que hay que suscribir:
- `messages`
- `smb_message_echoes`: lo que el tatuador responde desde su app
- `history`
- `smb_app_state_sync`
- `account_update`

La función `supabase/functions/whatsapp-webhook` ya está lista para `messages` y los ecos.
**Falta programar el botón de Embedded Signup y los eventos `history` y `smb_app_state_sync`.**

## Cuánto cuesta (Chile, desde el 1 de octubre de 2026)

| Tipo de mensaje | Precio Meta | Uso en TUTATU |
|---|---|---|
| Lo que el tatuador escribe desde su app | Gratis | Conversación normal |
| Utilidad (plantilla) | US$0,023 | Recordatorios de cita, cuidados, sellos |
| Marketing (plantilla) | US$0,102 (unos $97) | Campañas, en créditos pagados |
| Servicio (respuesta por API) | 1.000 gratis al mes por número, luego US$0,020 | Respuestas automáticas |

Desde octubre de 2026 las plantillas de utilidad se cobran aunque haya una conversación abierta.

## Orden recomendado

1. **Ahora, sin empresa.** Prueba con tu propio número en modo desarrollo: crea la app de Meta, usa el número de prueba que da Meta y conecta el webhook (`docs/PASOS.md`, paso 4).
2. **Antes del piloto.** Constituye la SpA, verifica el negocio y pide App Review. Mientras tanto puedes conectar hasta 10 tatuadores por semana.
3. **Al lanzar.** Con Tech Provider aprobado se abren hasta 200 por semana. Si te demoran, otra opción es partir con un proveedor oficial (BSP) como 360dialog o Twilio, que cobran una mensualidad pero hacen parte del trámite.

## Fuentes

- Meta · Onboard WhatsApp Business app users (Coexistence): https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users
- Meta · Embedded Signup: https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/overview/
- Meta · Become a Tech Provider: https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/get-started-for-tech-providers
- Meta · Pricing: https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing
- SleekFlow · tarifas por país desde el 1 de octubre de 2026: https://help.sleekflow.io/en_US/pricing
- Twilio · Tech Provider integration guide: https://www.twilio.com/docs/whatsapp/isv/tech-provider-program/integration-guide

## Tarjeta primero, WhatsApp opcional (diciembre 2026)

- Todos los avisos salen siempre como notificación de la tarjeta del cliente (Apple/Google Wallet), sin costo para el tatuador.
- WhatsApp es opcional en cada aviso (y en "cupo liberado" y en cada campaña). La app le muestra al tatuador cuánto le costaría al mes.
- Quién paga: como TUTATU es Tech Provider, Meta no le permite pagar por los tatuadores. Cada tatuador agrega su propia tarjeta en WhatsApp Manager y Meta le cobra directo. No se cobra en su plan de celular.
- Desde el 1 de octubre de 2026 Meta cobra cada plantilla, también las de utilidad enviadas dentro de la ventana de 24 h. Por eso todo aviso por WhatsApp tiene costo (≈$22 utilidad, ≈$97 promoción).
- Cada texto que se envíe por WhatsApp fuera de una conversación abierta tiene que ser una plantilla aprobada por Meta, y Meta puede reclasificar un aviso de utilidad como promoción.
- Pendiente: la tarjeta Wallet real (pases firmados de Apple, que requieren la cuenta de desarrollador de Apple de 99 USD al año, y Google Wallet API, que es gratis).
