# Servicios externos que requieren contratación o aprobación

| Servicio | Para qué | Opciones | Necesario para la demo |
|---|---|---|---|
| Supabase | Base de datos, Auth, Storage, Realtime | Plan Free para demo; Pro para producción | Sí |
| Mapas | Mapa interactivo | Mapbox (recomendado) o Google Maps | Sí |
| SMS | Verificación telefónica | Twilio, MessageBird, Vonage (configurar en Supabase Auth) | No (se puede simular en local) |
| Verificación de identidad | Documento + selfie + edad de las usuarias | Truora (fuerte en Colombia), Veriff, Persona | No (aprobación manual en demo) |
| Captcha | Frenar registros automatizados | Cloudflare Turnstile, hCaptcha | Recomendado |
| Correo transaccional | Confirmación y recuperación | Resend, SendGrid, Postmark (SMTP en Supabase) | Recomendado |
| Push | Notificaciones móviles | Expo Push + Firebase Cloud Messaging | No |
| Pagos | Registro de pago único de mujeres | Wompi o Mercado Pago (Colombia), Stripe; compras dentro de la app en iOS/Android si aplica | No (desactivado) |
| Monitorización | Errores y rendimiento | Sentry | Recomendado |
| Hosting web | Next.js | Vercel | Sí, para compartir la demo |
| Tiendas | Publicación móvil | Apple Developer (USD 99/año), Google Play (USD 25) | No |

**Antes de activar pagos reales:** confirmar con Apple, Google y el proveedor que el modelo
(registro pagado solo para mujeres, gratuito para hombres) cumple sus políticas, y revisar con un
abogado en Colombia la Ley 1581 de 2012 (protección de datos personales) y los términos del servicio.
