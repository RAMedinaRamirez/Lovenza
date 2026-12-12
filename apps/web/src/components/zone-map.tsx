'use client';
import { useEffect, useRef } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import { env } from '@/lib/env';

export type MapPin = { id: string; lat: number; lng: number; label: string; photoUrl?: string | null; status?: string; selected?: boolean };

/**
 * Mapa con marcadores circulares en ZONAS APROXIMADAS (el servidor solo entrega puntos dentro de celdas de ~5 km).
 * Dibuja un círculo de ~2,5 km alrededor de cada punto para dejar claro que no es una posición exacta.
 */
export function ZoneMap({ center, pins, onSelect, onSelectGroup, onMoveEnd, className = '' }: {
  center: { lat: number; lng: number; zoom: number };
  pins: MapPin[];
  onSelect?: (id: string) => void;
  /** Varias personas en la misma zona: se agrupan en un solo marcador con el número. */
  onSelectGroup?: (ids: string[]) => void;
  /** Se llama al terminar de mover o acercar el mapa, con su nuevo centro. */
  onMoveEnd?: (c: { lat: number; lng: number; zoom: number }) => void;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import('maplibre-gl').Map | null>(null);
  const markers = useRef<import('maplibre-gl').Marker[]>([]);
  const lib = useRef<typeof import('maplibre-gl') | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onGroupRef = useRef(onSelectGroup);
  onGroupRef.current = onSelectGroup;
  const onMoveRef = useRef(onMoveEnd);
  onMoveRef.current = onMoveEnd;
  const pinsRef = useRef(pins);
  pinsRef.current = pins;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const maplibre = await import('maplibre-gl');
      maplibre.setWorkerUrl('/maplibre/maplibre-gl-worker.mjs');
      if (cancelled || !box.current) return;
      const style = await resolveStyle();
      if (cancelled || !box.current) return;
      lib.current = maplibre;
      const map = new maplibre.Map({
        container: box.current,
        style,
        center: [center.lng, center.lat],
        zoom: center.zoom,
        maxZoom: 13, // Sin zoom de calle: la información es por zonas.
        attributionControl: { compact: true },
      });
      map.addControl(new maplibre.NavigationControl({ showCompass: false }), 'top-right');
      mapRef.current = map;
      map.on('moveend', () => {
        const c = map.getCenter();
        onMoveRef.current?.({ lat: c.lat, lng: c.lng, zoom: map.getZoom() });
      });
      map.on('load', () => drawPins());
      drawPins(); // los marcadores no dependen del estilo; se dibujan de inmediato
    })();
    return () => { cancelled = true; mapRef.current?.remove(); mapRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { drawPins(); }); // tras cada render

  // Si cambia el centro pedido (otra ciudad, volver a mi zona), el mapa se desplaza.
  useEffect(() => {
    mapRef.current?.flyTo({ center: [center.lng, center.lat], zoom: center.zoom, essential: true });
  }, [center.lat, center.lng, center.zoom]);

  function drawPins() {
    const map = mapRef.current; const maplibre = lib.current;
    if (!map || !maplibre) return;
    const pins = pinsRef.current;
    for (const m of markers.current) m.remove();
    markers.current = [];
    for (const g of groupPins(pins)) {
      markers.current.push(g.length === 1 ? makeMarker(maplibre, map, g[0]) : makeCluster(maplibre, map, g));
    }
    if (!map.isStyleLoaded()) return;

    const zones = { type: 'FeatureCollection' as const, features: pins.map((p) => ({ type: 'Feature' as const, properties: {}, geometry: { type: 'Polygon' as const, coordinates: [circle(p.lng, p.lat, 2.5)] } })) };
    const src = map.getSource('zones') as import('maplibre-gl').GeoJSONSource | undefined;
    if (src) src.setData(zones);
    else {
      map.addSource('zones', { type: 'geojson', data: zones });
      map.addLayer({ id: 'zones-fill', type: 'fill', source: 'zones', paint: { 'fill-color': '#c69a42', 'fill-opacity': 0.08 } });
      map.addLayer({ id: 'zones-line', type: 'line', source: 'zones', paint: { 'line-color': '#8c6220', 'line-opacity': 0.45, 'line-dasharray': [2, 2] } });
    }
  }

  function makeMarker(maplibre: typeof import('maplibre-gl'), map: import('maplibre-gl').Map, p: MapPin) {
    {
      const el = document.createElement('button');
      el.type = 'button';
      el.setAttribute('aria-label', `Ver ${p.label}`);
      const ring = p.status === 'available_now' ? '#1FA971' : p.status === 'available_soon' ? '#c69a42' : '#ffffff';
      el.style.cssText = `width:${p.selected ? 56 : 48}px;height:${p.selected ? 56 : 48}px;border-radius:50%;border:3px solid ${ring};background:#14110e center/cover no-repeat;color:#e4c88c;font:italic 400 20px 'Bodoni Moda',Georgia,serif;box-shadow:0 4px 14px rgba(0,0,0,.3);cursor:pointer;`;
      if (p.photoUrl) el.style.backgroundImage = `url("${p.photoUrl.replace(/"/g, '')}")`;
      else el.textContent = p.label.slice(0, 1).toUpperCase();
      el.addEventListener('click', () => onSelectRef.current?.(p.id));
      return new maplibre.Marker({ element: el }).setLngLat([p.lng, p.lat]).addTo(map);
    }
  }

  function makeCluster(maplibre: typeof import('maplibre-gl'), map: import('maplibre-gl').Map, g: MapPin[]) {
    const el = document.createElement('button');
    el.type = 'button';
    el.setAttribute('aria-label', `${g.length} personas en esta zona: ${g.map((p) => p.label).join(', ')}`);
    el.style.cssText = 'width:54px;height:54px;border-radius:50%;border:2px solid #c69a42;background:#14110e;color:#e4c88c;font:600 18px Inter,sans-serif;box-shadow:0 0 0 6px rgba(201,162,74,.25),0 4px 14px rgba(0,0,0,.3);cursor:pointer;';
    el.textContent = String(g.length);
    el.addEventListener('click', () => onGroupRef.current?.(g.map((p) => p.id)));
    const lat = g.reduce((a, p) => a + p.lat, 0) / g.length;
    const lng = g.reduce((a, p) => a + p.lng, 0) / g.length;
    return new maplibre.Marker({ element: el }).setLngLat([lng, lat]).addTo(map);
  }

  return <div ref={box} className={`h-full w-full ${className}`} role="region" aria-label="Mapa de zonas aproximadas" />;
}

/** Usa el estilo configurado; si el proveedor de mapas no responde, un fondo liso para que el mapa siga funcionando. */
async function resolveStyle(): Promise<string | import('maplibre-gl').StyleSpecification> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 4000);
    const res = await fetch(env.mapStyleUrl, { signal: ctrl.signal });
    clearTimeout(t);
    if (res.ok) return env.mapStyleUrl;
  } catch {}
  return { version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#eef0ec' } }] };
}

/** Agrupa marcadores a menos de ~1,5 km (evita pines superpuestos en la misma zona). */
function groupPins(pins: MapPin[]): MapPin[][] {
  const groups: MapPin[][] = [];
  for (const p of pins) {
    const g = groups.find((x) => Math.abs(x[0].lat - p.lat) < 0.014 && Math.abs(x[0].lng - p.lng) < 0.014);
    if (g) g.push(p); else groups.push([p]);
  }
  return groups;
}

function circle(lng: number, lat: number, km: number, steps = 40): [number, number][] {
  const out: [number, number][] = [];
  const dLat = km / 110.574;
  const dLng = km / (111.32 * Math.cos((lat * Math.PI) / 180));
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * 2 * Math.PI;
    out.push([lng + dLng * Math.cos(a), lat + dLat * Math.sin(a)]);
  }
  return out;
}
