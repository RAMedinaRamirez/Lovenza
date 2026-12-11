# apps/mobile · App Android e iOS (Expo + React Native)

Usa la misma base de datos de Supabase que la web, con las mismas reglas de seguridad (RLS) y funciones.

## Pantallas
- Ingreso (las cuentas se crean en la web).
- Las mismas pestañas para todas las personas (mujeres, hombres, personas trans, no binarias y otras identidades).
- **Explorar**: listado y mapa por zonas aproximadas de ~5 km, filtros por lo que busca cada persona (pareja, citas, casual, amistad…), identidad, distancia y "disponibles ahora"; perfil y solicitud de contacto.
- **Mi panel** (disponible ahora / más tarde / desactivar / ocultarme) y **Solicitudes** recibidas (aceptar o rechazar) y enviadas (cancelar).
- Ambos: **Chats** en tiempo real, **Cuenta** (enlaces a la web para editar perfil, fotos, créditos y privacidad).

## Probar en tu celular con Expo Go
1. Instala **Expo Go** desde App Store o Google Play.
2. En tu computador (Node 22 y pnpm):
   ```
   pnpm install
   cd apps/mobile
   cp .env.example .env   # y pon tu URL de Supabase y la clave publishable
   npx expo start
   ```
3. Escanea el código QR con la cámara (iPhone) o con Expo Go (Android). El celular y el computador deben estar en la misma red Wi‑Fi
   (o usa `npx expo start --tunnel`).

## Publicar en tiendas (cuando toque)
- Cuentas: Apple Developer (USD 99/año) y Google Play Console (USD 25 una vez).
- `npm i -g eas-cli && eas login && eas build --profile production --platform all`, luego `eas submit`.
- Android en producción necesita una clave de Google Maps para el mapa (`android.config.googleMaps.apiKey` en `app.json`).
- Las tiendas exigen: política de privacidad pública, borrado de cuenta desde la app (hoy enlaza a la web),
  y para apps de citas, verificación de edad y herramientas de reporte/bloqueo (ya existen en la plataforma).

## Pendiente
- Edición de perfil y subida de fotos dentro de la app (hoy en la web).
- Notificaciones push (tabla `push_tokens` lista; falta registrar el token con `expo-notifications` y la función de envío).
- Compartir ubicación exacta temporal desde el chat (existe en la web).
