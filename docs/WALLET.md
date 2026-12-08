# Tarjeta en Google Wallet

La tarjeta del cliente es el canal principal de TUTATU: ahí ve sus sellos, le escribe al tatuador por WhatsApp con un toque y le llegan los avisos como notificación, gratis.

## Cómo funciona

1. El cliente escanea el QR o entra al link del tatuador y toca **Unirme al grupo**.
2. `public_join` lo guarda y devuelve un código de tarjeta (`wallet_token`). No es el id del cliente, así nadie puede pedir la tarjeta de otra persona.
3. La página llama a la función `wallet-save`, que arma el link firmado **Guardar en Google Wallet**. Con un toque, la tarjeta queda en su celular.
4. La función `reminders` (cada 15 minutos) manda cada aviso como notificación de la tarjeta (`addMessage` con `TEXT_AND_NOTIFY`). Cuando el tatuador confirma una sesión, también actualiza los sellos.
5. Si el cliente nunca guardó la tarjeta, el aviso queda como `sin_tarjeta`. Si el tatuador activó WhatsApp en ese aviso, igual sale por WhatsApp.

Límite de Google: hasta 3 notificaciones con sonido por tarjeta cada 24 horas. Las demás quedan visibles en la tarjeta, sin sonar.

## Lo que tienes que hacer tú (una vez, gratis)

1. **Cuenta de emisor:** entra a pay.google.com/business/console con la cuenta de Google de TUTATU y crea un perfil de emisor ("Google Wallet API"). Anota el **Issuer ID** (un número largo).
2. **Proyecto de Google Cloud:** en console.cloud.google.com crea un proyecto "tutatu" y activa la **Google Wallet API**.
3. **Cuenta de servicio:** en IAM → Cuentas de servicio, crea una ("tutatu-wallet") y descarga una llave en formato **JSON**. Guárdala bien: es una contraseña.
4. **Darle permiso:** en la consola de Google Pay & Wallet → Usuarios, invita el correo de la cuenta de servicio (termina en `iam.gserviceaccount.com`) como **Developer**.
5. **Modo demo:** mientras Google no apruebe la cuenta, las tarjetas funcionan solo para las cuentas de prueba. Agrega tu correo y el de algunos tatuadores en la consola (Usuarios de prueba) para probar en sus celulares.
6. **Secrets en Supabase** (Project Settings → Edge Functions → Secrets):
   - `GOOGLE_WALLET_ISSUER_ID` = el Issuer ID
   - `GOOGLE_WALLET_SERVICE_ACCOUNT` = el contenido completo del archivo JSON
   - `PUBLIC_URL` = la dirección de la app, por ejemplo `https://tutatu.cl`
7. **Publicar la función:** `supabase functions deploy wallet-save --no-verify-jwt` (la usa la página pública, sin sesión).
8. **Pedir la aprobación** en la consola ("Request publishing access") cuando la tarjeta se vea bien. Google la revisa en unos días; desde ahí funciona para cualquier persona.

Sin estos pasos, la app sigue funcionando: la página muestra cómo se verá la tarjeta y los avisos quedan simulados en los registros.

## Apple Wallet (después)

Necesita la cuenta Apple Developer (US$99 al año), un certificado de pases y un servidor que firme archivos `.pkpass` y avise a los iPhone cuando cambia la tarjeta. Queda para cuando haya tatuadores pagando. Mientras tanto, en iPhone los avisos llegan por WhatsApp si el tatuador lo activa.
