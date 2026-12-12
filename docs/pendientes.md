# Problemas y tareas pendientes

- [ ] Edge Function `identity-webhook` que reciba el resultado del proveedor de identidad y cree
      `identity_verifications` (paso 3). Hoy la aprobación es manual desde administración.
- [ ] Edge Function de envío de notificaciones push desde `notifications` (paso 4).
- [ ] Moderación automática de imágenes (p. ej. AWS Rekognition o Google Vision) antes de la revisión humana.
- [ ] Trabajo programado (pg_cron) que limpie `rate_limits` antiguos y caduque disponibilidades.
- [ ] Borrado definitivo de cuentas marcadas con `deletion_requested_at` tras el periodo de gracia.
- [ ] Exportación de datos personales (derecho de acceso, Ley 1581).
- [ ] Límite de consultas para visitantes anónimos en el borde (Vercel / Cloudflare), ya que la base no
      puede identificarlos por cuenta.
- [ ] Revisión legal de términos, política de privacidad y modelo comercial.

## Web (paso 2)

- [ ] Traducir al inglés y portugués las pantallas internas (hoy solo la página pública cambia de idioma).
- [ ] Página de notificaciones (hoy se muestran como contadores en el menú).
- [ ] Content-Security-Policy estricta (requiere inventariar dominios de mapas, Supabase y Turnstile).
- [ ] Ejecutar las pruebas de punta a punta en CI (necesitan Supabase local con Docker).
- [ ] Turnstile en registro e ingreso cuando haya clave del sitio.

## Administración (paso 3)

- [ ] El panel vive en `/admin` dentro de la app web (un solo despliegue para el demo). `apps/admin` queda reservado
      por si se separa en otro dominio más adelante.
- [ ] Doble factor (TOTP) obligatorio para cuentas con rol de equipo.
- [ ] Vista de chats reportados con contexto (hoy se muestra solo el mensaje reportado).
- [ ] Exportar estadísticas a CSV.

## Perfiles inclusivos y rediseño (2026-12-12)

- [ ] Etiquetas de identidad, orientación y "estoy buscando" solo en español (`packages/utils/src/labels.ts`); traducir.
- [ ] La portada usa ilustraciones tipográficas; cambiarlas por fotografías con licencia y personas modelo que den su consentimiento.
- [ ] La app móvil aún no permite editar identidad, orientación ni "quiero conocer a" (se hace en la web).
- [ ] Pines del mapa que caen en la misma zona se solapan; agruparlos (clustering).

## Selfies, planes y destacados (2026-12-13)

- [ ] Verificación con selfie: hoy la compara una persona del equipo; se puede sumar un proveedor de prueba de vida
      (p. ej. Veriff, Truora en Colombia) más adelante.
- [ ] Borrar las selfies del almacenamiento tras la revisión (hoy quedan en el bucket privado `selfies`).
- [ ] Planes: proponer y editar desde la app móvil (hoy se proponen en la web); recordatorio el día del plan.
- [ ] Planes: ajuste `events.auto_publish` está en falso; mantenerlo así salvo que haya moderación automática de texto.
