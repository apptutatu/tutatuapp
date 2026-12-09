# Cobrar las suscripciones con Flow.cl

Los profesionales pagan su plan con **tarjeta de crédito o débito**. El cobro es mensual y automático, a través de [Flow](https://www.flow.cl), la pasarela de pago chilena. La app nunca ve ni guarda los datos de la tarjeta: la persona los ingresa en la página segura de Flow.

Mientras no hagas estos pasos, la demo sigue con el **pago de prueba** (no cobra nada).

## Cómo funciona

1. En **Planes** la persona elige Ink/Plus o Pro y toca **Continuar a Flow**.
2. La función `pagos` crea su ficha de cliente en Flow y la manda a la página de Flow para registrar su tarjeta.
3. Flow la devuelve a la función, que revisa el registro con Flow, crea la suscripción y deja el plan activo.
4. La persona vuelve a la app, a **Pago listo** o a **Pago rechazado**.
5. Cada mes Flow cobra solo. La función se sincroniza con Flow cuando Flow avisa y una vez al día. Si un cobro falla, el plan pasa a **pausa** (plan Free) y la persona no pierde ningún dato.

El plan solo lo puede cambiar el servidor: la base de datos rechaza cualquier intento de subirse de plan desde la app sin pagar (`0002_pagos.sql`).

## Pasos para activarlo

1. **Crea tu cuenta en Flow** (persona natural o empresa) y pide activar **Suscripciones**. Primero prueba todo en el sandbox: https://sandbox.flow.cl.
2. En Flow → *Suscripciones → Planes* crea los planes mensuales en CLP, con *URL callback* `https://<tu-proyecto>.supabase.co/functions/v1/pagos?accion=aviso`:

| Plan de la app | Id sugerido en Flow | Monto |
|---|---|---|
| TUTATU Ink | `tutatu-ink` | 6990 |
| TUTATU Pro | `tutatu-pro` | 14990 |
| MIMO Plus | `mimo-plus` | 6990 |
| MIMO Pro | `mimo-pro` | 14990 |

3. En Supabase → *Edge Functions → Secrets* agrega:

```
FLOW_API_KEY=...            # Flow → Integraciones → API
FLOW_SECRET_KEY=...
FLOW_SANDBOX=1              # cambia a 0 cuando pases a producción
FLOW_PLAN_TUTATU_INK=tutatu-ink
FLOW_PLAN_TUTATU_PRO=tutatu-pro
FLOW_PLAN_MIMO_INK=mimo-plus
FLOW_PLAN_MIMO_PRO=mimo-pro
APP_URLS=https://apptutatu.github.io/tutatuapp/,https://apptutatu.github.io/tutatuapp/mimo/
```

4. Corre la migración `supabase/migrations/0002_pagos.sql` y publica la función: `supabase functions deploy pagos --no-verify-jwt` (Flow la llama sin sesión; la función revisa la sesión ella misma).
5. Programa la sincronización diaria (Supabase → *Integrations → Cron*): un POST a `/functions/v1/pagos` con `{"accion":"sincronizar"}` y el header `Authorization: Bearer <service role key>`.
6. En la app, agrega `VITE_PAGOS=flow` al build para que el botón lleve a Flow de verdad.

## Antes de cobrar de verdad

- Prueba en sandbox: una tarjeta que pasa, una rechazada, cancelar y un cobro que falla. Confirma que los estados de Flow coinciden con los que asume `estadoDe()` en `_shared/flow.ts` (por ejemplo, factura `status 1 = pagada`).
- Revisa las comisiones de Flow y emite boletas (Flow puede enviar el comprobante por correo; la boleta electrónica del SII depende de tu inicio de actividades).
- Si después publicas la app en la App Store, Apple puede exigir que las suscripciones se paguen con su sistema dentro de la app. Mientras sea una app web (como ahora) no aplica.
