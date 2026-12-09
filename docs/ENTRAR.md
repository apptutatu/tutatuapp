# Entrar a TUTATU / MIMO

La app ofrece tres formas de crear cuenta e iniciar sesión: **Google**, **Apple** y **correo con contraseña**. Si alguien olvida su contraseña, le llega un link para crear una nueva.

En el modo demo (sin Supabase) se ven las mismas pantallas, pero cualquier botón deja entrar con datos de ejemplo.

## Qué activar en Supabase (cuando crees las cuentas)

1. **Authentication → URL Configuration**: en *Site URL* y *Redirect URLs* pon la dirección de la app (por ejemplo `https://apptutatu.github.io/tutatuapp/` y la de MIMO).
2. **Authentication → Providers → Email**: activo. Si no quieres que pidan confirmar el correo al crear la cuenta, apaga *Confirm email* (la app igual muestra "Revisa tu correo" si queda activo).
3. **Google**: crea un *OAuth Client ID* (tipo Web) en Google Cloud Console, con la redirección `https://<tu-proyecto>.supabase.co/auth/v1/callback`, y pega el Client ID y el Secret en *Providers → Google*. Gratis.
4. **Apple**: necesita la cuenta de Apple Developer (US$99 al año). Crea un *Services ID* y una *key* de Sign in with Apple y pégalos en *Providers → Apple*. Apple exige este botón en iPhone si la app ofrece Google.

Mientras un proveedor no esté activo, el botón muestra "Esa forma de entrar aún no está activa. Usa tu correo por ahora."
