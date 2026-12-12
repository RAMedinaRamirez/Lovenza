# Despliegue del demo: Supabase + Cloudflare Workers

## 1. Supabase
1. Crear proyecto (región São Paulo).
2. SQL Editor → pegar y ejecutar el esquema completo + usuarios demo
   (concatenación de `supabase/migrations/*.sql` y `supabase/seed/seed.sql`, en ese orden).
3. Authentication → URL Configuration: *Site URL* = URL del Worker
   (p. ej. `https://lovenza.<cuenta>.workers.dev`) y añadir `https://lovenza.<cuenta>.workers.dev/**`
   a *Redirect URLs*.
4. Copiar Project URL y clave anon/publishable.

## 2. Cloudflare Workers (OpenNext)
Workers & Pages → Create → Import a repository → Lovenza.

| Campo | Valor |
|---|---|
| Project name | `lovenza` (debe coincidir con `apps/web/wrangler.jsonc`) |
| Root directory | `apps/web` |
| Build command | `pnpm run cf:build` |
| Deploy command | `npx opennextjs-cloudflare deploy` |

Variables de compilación (Build variables; las `NEXT_PUBLIC_*` se incrustan al compilar):

| Variable | Valor |
|---|---|
| `NODE_VERSION` | `22` |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | clave anon/publishable |
| `NEXT_PUBLIC_SITE_URL` | URL del Worker |

## Probar localmente en el runtime de Workers
```
cd apps/web && pnpm cf:build && npx wrangler dev --port 8787
BASE_URL=http://127.0.0.1:8787 node --test apps/web/e2e/flows.test.mjs
```
Nota: el `proxy.ts` de Next 16 corre como middleware de Node, soporte experimental en OpenNext; las pruebas e2e pasan (4/4) en `wrangler dev`.

## Despliegue automático

En **Workers & Pages → lovenza → Settings → Build → Branch control**, la **Production branch** debe ser
la rama del demo (`claude/project-thread-m05xvf`). Así cada push a esa rama compila y despliega solo.
Si un cambio no aparece, revisa en **Deployments** que el build muestre el último commit.
