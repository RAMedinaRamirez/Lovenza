# Arquitectura y decisiones técnicas

## Visión general

```
 Web (Next.js/PWA) ─┐
 Admin (Next.js) ───┼──► Supabase: Auth · PostgREST (RPC + tablas con RLS) · Realtime · Storage · Edge Functions
 Móvil (Expo) ──────┘                          │
                                     PostgreSQL 15+ con PostGIS
```

Los clientes solo usan la clave **anónima**. Toda autorización vive en la base de datos (RLS y
funciones `security definer`). Ocultar un botón nunca es una medida de seguridad.

## Decisiones

| Decisión | Motivo |
|---|---|
| Monorepo pnpm (`apps/*`, `packages/*`) | Compartir tipos, validación y diseño entre web, admin y móvil. |
| Esquema `private` para funciones internas | PostgREST solo expone `public`; las auxiliares de RLS no son invocables por la API. |
| Escrituras sensibles solo por RPC | Ubicación, disponibilidad, solicitudes, créditos y moderación tienen reglas que una política RLS sola no expresa bien (transiciones de estado, límites de uso, premios únicos). |
| Datos privados separados (`profile_private`, `locations_private`) | Una consulta pública a `profiles` no puede filtrar fecha de nacimiento, teléfono ni coordenadas, ni por error. |
| Geohash de precisión 5 (~5 km) | Zona pública agregada; configurable en `app_settings.search.grid_precision`. |
| Origen de búsqueda tomado del servidor | Evita la triangulación con coordenadas falsas (ver privacidad-ubicacion.md). |
| Perfiles inclusivos: mismo perfil para todas las identidades (`gender_identity`), con orientación opcional, "quiero conocer a" e "interés mutuo" por defecto en la búsqueda | Nadie queda en una categoría aparte; cada persona controla quién la ve y quién puede escribirle. |
| Todos los perfiles empiezan en borrador y pasan moderación; la verificación de identidad y la de teléfono son ajustes (`verification`, `messaging`) | Se pueden endurecer al lanzar sin cambiar código. |
| Créditos con historial inmutable y premios con índice único | Antifraude: un premio no puede cobrarse dos veces. |
| Módulo de pagos desactivado por configuración | Hasta validar el modelo con Apple, Google y el proveedor de pagos. |
| `search_path = pg_catalog, extensions` en funciones | Evita secuestro de `search_path` y permite usar PostGIS (Supabase lo instala en `extensions`). |
| Datos demo con `is_demo = true` y correos `@demo.lovenza.invalid` | Identificables y excluidos de las estadísticas del panel. |

## Entornos

`development` (Supabase local), `staging` y `production` (proyectos Supabase separados).
Las migraciones son la única forma de cambiar el esquema; CI las aplica sobre PostGIS y ejecuta
las pruebas de RLS en cada PR (`.github/workflows/ci.yml`).
