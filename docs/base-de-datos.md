# Base de datos

Migraciones en `supabase/migrations` (orden por fecha). Todas las tablas tienen RLS activado.

## Tablas

| Grupo | Tablas |
|---|---|
| Catálogo y configuración | `countries`, `cities`, `interests`, `app_settings` |
| Perfiles | `profiles` (públicos), `profile_private`, `profile_photos`, `profile_interests`, `user_roles` |
| Verificación | `user_verifications` (correo, teléfono, edad), `identity_verifications` (proveedor externo) |
| Ubicación | `locations_private`, `availability`, `location_shares`, `rate_limits` |
| Social | `contact_requests`, `conversations`, `conversation_members`, `messages`, `favorites`, `blocks`, `reports`, `notifications`, `push_tokens` |
| Créditos y pagos | `referral_codes`, `referrals`, `credit_wallets`, `credit_transactions`, `profile_boosts`, `payments` |
| Administración | `moderation_events`, `admin_audit_logs` (inmutable) |

## Funciones RPC para usuarios

| Función | Qué hace |
|---|---|
| `submit_profile_for_review()` | La usuaria envía su perfil a moderación (requiere foto principal). |
| `update_my_location(lat, lng, precisión)` | Guarda la ubicación privada; devuelve solo la celda pública. |
| `set_availability(estado, visible, permitir_ubicación, hasta)` | Disponible ahora / próximamente / no disponible / oculto. |
| `search_nearby_profiles(radio, edad, idiomas, intereses, solo_ahora, límite)` | Búsqueda por radio con zonas aproximadas. |
| `search_profiles_in_city(ciudad)` | Listado sin mapa ni distancias (visitantes). |
| `get_profile_card(id)` | Perfil con edad calculada, fotos aprobadas e intereses. |
| `send_contact_request`, `respond_contact_request`, `cancel_contact_request` | Solicitudes de contacto. |
| `block_user(id)` | Bloquea, anula solicitudes, favoritos y ubicaciones compartidas. |
| `mark_conversation_read`, `close_conversation`, `mark_notifications_read` | Chat y avisos. |
| `share_exact_location`, `revoke_location_share`, `get_shared_location` | Ubicación exacta consentida. |
| `boost_profile(horas)` | Gasta créditos para destacar el perfil. |
| `request_account_deletion()` | Oculta el perfil y marca la cuenta para borrado. |

Los mensajes se envían con `insert` directo en `messages` (RLS + disparador con límite de envío y
bloqueos), lo que permite usar Supabase Realtime en el chat.

## Funciones de administración

`admin_dashboard_stats`, `admin_set_profile_status`, `admin_review_identity`, `admin_moderate_photo`,
`admin_moderate_bio`, `admin_resolve_report`, `admin_adjust_credits`, `admin_update_setting`,
`admin_grant_role`. Roles: `moderator` < `admin` < `superadmin`. Todas quedan en `admin_audit_logs`.

## Reglas de créditos (configurables en `app_settings.credits`)

- Primeras 100 personas aprobadas: 500 créditos.
- Cada referida verificada: 100 créditos. Hitos: 5 referidas → +500; 10 referidas → +1.500.
- Destacar perfil: 50 créditos por hora.
- Sin valor monetario, no retirables ni transferibles. Cada premio se otorga una sola vez.
