# Lovenza

> **Lovenza** es un nombre provisional y configurable (`app_settings.brand`).

Plataforma de conexiones sociales entre personas adultas que descubren perfiles cercanos en un
mapa con **zonas aproximadas**, nunca con ubicaciones exactas. Lanzamiento inicial: **Colombia**
(español, COP, +57), preparada para México y Estados Unidos.

## Estado

| Paso | Contenido | Estado |
|---|---|---|
| 1 | Monorepo, base de datos (PostgreSQL + PostGIS), RLS, RPC, pruebas de privacidad | ✅ Hecho |
| 2 | Aplicación web (Next.js) y PWA | Hecho (demo) |
| 3 | Panel administrativo, créditos y referidos | Hecho (demo, en /admin) |
| 4 | App móvil (Expo) y despliegue | Hecho (demo, ver apps/mobile) |

## Estructura

```
apps/web        Next.js + PWA (paso 2)
apps/admin      Panel administrativo (paso 3)
apps/mobile     Expo / React Native (paso 4)
packages/types       Tipos de dominio compartidos
packages/validation  Esquemas zod (registro, filtros, imágenes…)
packages/utils       Mensajes de error es/en/pt, formatos, mercados
packages/ui          Tokens de diseño
supabase/migrations  Esquema, RLS, funciones RPC, almacenamiento, configuración
supabase/seed        Datos de demostración (is_demo = true)
supabase/tests       Pruebas de privacidad y permisos contra PostgreSQL real
docs/                Arquitectura, privacidad, base de datos, servicios externos, pendientes
```

## Puesta en marcha

Requisitos: Node 22, pnpm 10, PostgreSQL 15/16 con PostGIS (o Docker).

```bash
pnpm install
pnpm typecheck && pnpm test          # paquetes compartidos

# Base de datos local de pruebas (PostgreSQL con PostGIS escuchando en 54329)
docker run -d --name lovenza-db -e POSTGRES_HOST_AUTH_METHOD=trust -p 54329:5432 postgis/postgis:16-3.4
node scripts/db-reset-local.mjs      # aplica migraciones + datos demo
pnpm test:db                         # 28 pruebas de RLS y privacidad
```

Con Supabase CLI: `supabase start` aplica `supabase/migrations` y `supabase/seed/seed.sql`.
Para un proyecto en la nube: `supabase link --project-ref … && supabase db push`.

Variables de entorno: ver [.env.example](.env.example). Servicios que hay que contratar:
[docs/servicios-externos.md](docs/servicios-externos.md).
