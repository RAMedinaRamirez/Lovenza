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
