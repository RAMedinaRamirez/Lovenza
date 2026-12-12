# Privacidad de la ubicación

Objetivo: que nadie pueda conocer ni deducir la ubicación exacta de una usuaria.

1. **Almacenamiento separado.** La coordenada GPS vive solo en `locations_private`. RLS: cada
   persona ve su propia fila; nadie más (ni moderación). No hay políticas de escritura: solo
   `update_my_location()` la escribe.
2. **Zona pública agregada.** Al publicar disponibilidad se guarda la celda geohash (~5 × 5 km) y un
   punto de visualización determinista dentro de esa celda (cambia cada día, nunca se acerca a la
   posición real más de lo que revela la propia celda).
3. **Distancias en tramos.** `search_nearby_profiles` calcula la distancia entre centros de celda y la
   redondea hacia arriba a múltiplos de 5 km ("A menos de 5 km", "A unos 15 km").
4. **Origen no manipulable.** La búsqueda no acepta coordenadas: usa la ubicación guardada de quien
   busca, también reducida a su celda. Mover el origen exige `update_my_location()`, limitada a
   30 cambios por hora y con control de velocidad imposible (> 900 km/h se rechaza).
   **"Buscar en esta zona"** (`search_area_profiles`) sí recibe un punto del mapa, pero solo para perfiles
   aprobados, y lo ajusta al centro de su celda antes de buscar; la pertenencia al radio usa centros de celda y
   la distancia mostrada es desde la zona propia. Así no revela nada más fino que la celda pública (~5 km) y
   mover el punto dentro de la misma celda no cambia el resultado. Comparte el límite de 60 búsquedas por hora.
5. **Límites de consultas.** 60 búsquedas por hora por cuenta (configurable). Contra la extracción
   masiva, además: captcha en el registro y verificación telefónica para contactar.
6. **Desactivar es inmediato.** Al pasar a "No disponible" u "Oculto" se borran la celda y el punto
   públicos; deja de aparecer en la siguiente consulta.
7. **Ubicación exacta solo con consentimiento.** `share_exact_location(persona, minutos)` exige una
   conversación abierta, dura como máximo 24 h, se revoca con `revoke_location_share()` y se anula
   automáticamente al bloquear o cerrar la conversación.
8. **Nunca domicilios.** La plataforma no guarda direcciones, solo puntos GPS que no se publican.

Las pruebas `supabase/tests/location-privacy.test.mjs` verifican cada punto.
