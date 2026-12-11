'use client';
import { useEffect, useRef } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import { env } from '@/lib/env';

export type MapPin = { id: string; lat: number; lng: number; label: string; photoUrl?: string | null; status?: string; selected?: boolean };

/**
 * Mapa con marcadores circulares en ZONAS APROXIMADAS (el servidor solo entrega puntos dentro de celdas de ~5 km).
 * Dibuja un círculo de ~2,5 km alrededor de cada punto para dejar claro que no es una posición exacta.
 */
export function ZoneMap({ center, pins, onSelect, className = '' }: {
  center: { lat: number; lng: number; zoom: number };
  pins: MapPin[];
  onSelect?: (id: string) => void;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import('maplibre-gl').Map | null>(null);
  const markers = useRef<import('maplibre-gl').Marker[]>([]);
  const lib = useRef<typeof import('maplibre-gl') | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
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
      map.on('load', () => drawPins());
      drawPins(); // los marcadores no dependen del estilo; se dibujan de inmediato
    })();
    return () => { cancelled = true; mapRef.current?.remove(); mapRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { drawPins(); }); // tras cada render

  function drawPins() {
    const map = mapRef.current; const maplibre = lib.current;
    if (!map || !maplibre) return;
    const pins = pinsRef.current;
    for (const m of markers.current) m.remove();
    markers.current = [];
    for (const p of pins) markers.current.push(makeMarker(maplibre, map, p));
    if (!map.isStyleLoaded()) return;

    const zones = { type: 'FeatureCollection' as const, features: pins.map((p) => ({ type: 'Feature' as const, properties: {}, geometry: { type: 'Polygon' as const, coordinates: [circle(p.lng, p.lat, 2.5)] } })) };
    const src = map.getSource('zones') as import('maplibre-gl').GeoJSONSource | undefined;
    if (src) src.setData(zones);
    else {
      map.addSource('zones', { type: 'geojson', data: zones });
      map.addLayer({ id: 'zones-fill', type: 'fill', source: 'zones', paint: { 'fill-color': '#C8325F', 'fill-opacity': 0.08 } });
      map.addLayer({ id: 'zones-line', type: 'line', source: 'zones', paint: { 'line-color': '#C8325F', 'line-opacity': 0.35, 'line-dasharray': [2, 2] } });
    }
  }

  function makeMarker(maplibre: typeof import('maplibre-gl'), map: import('maplibre-gl').Map, p: MapPin) {
    {
      const el = document.createElement('button');
      el.type = 'button';
      el.setAttribute('aria-label', `Ver ${p.label}`);
      const ring = p.status === 'available_now' ? '#1FA971' : p.status === 'available_soon' ? '#E8A33D' : '#ffffff';
      el.style.cssText = `width:${p.selected ? 56 : 48}px;height:${p.selected ? 56 : 48}px;border-radius:50%;border:3px solid ${ring};background:#C8325F center/cover no-repeat;color:#fff;font:700 18px Inter,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer;`;
      if (p.photoUrl) el.style.backgroundImage = `url("${p.photoUrl.replace(/"/g, '')}")`;
      else el.textContent = p.label.slice(0, 1).toUpperCase();
      el.addEventListener('click', () => onSelectRef.current?.(p.id));
      return new maplibre.Marker({ element: el }).setLngLat([p.lng, p.lat]).addTo(map);
    }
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
