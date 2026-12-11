'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { AvailabilityStatus, NearbyProfile } from '@lovenza/types';
import { errorMessage, formatApproxDistance, LAUNCH_MARKET } from '@lovenza/utils';
import { supabaseBrowser } from '@/lib/supabase/client';
import { signPhotos } from '@/lib/photos';
import { getBrowserPosition } from '@/components/geo';
import { ZoneMap } from '@/components/zone-map';
import { Avatar, AvailabilityBadge } from '@/components/avatar';
import { Alert } from '@/components/form-bits';
import { IconList, IconMap, IconRefresh } from '@/components/icons';

type CityRow = { profile_id: string; display_name: string; age: number; city_name: string; primary_photo_path: string | null; availability: AvailabilityStatus };
type Result = (NearbyProfile | (CityRow & { distance_km?: undefined; display_lat?: undefined; display_lng?: undefined })) & { photoUrl?: string };

export function ExploreClient({ cities, defaultCityId, radii, defaultRadius }: {
  cities: { id: number; name: string }[]; defaultCityId: number | null; radii: number[]; defaultRadius: number;
}) {
  const supabase = supabaseBrowser();
  const [mode, setMode] = useState<'locating' | 'nearby' | 'city'>('locating');
  const [view, setView] = useState<'map' | 'list'>('map');
  const [radius, setRadius] = useState(defaultRadius);
  const [onlyNow, setOnlyNow] = useState(false);
  const [minAge, setMinAge] = useState(18);
  const [maxAge, setMaxAge] = useState(60);
  const [cityId, setCityId] = useState<number | null>(defaultCityId ?? cities[0]?.id ?? null);
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [center, setCenter] = useState(LAUNCH_MARKET.mapCenter);

  const withPhotos = useCallback(async (rows: Result[]) => {
    const urls = await signPhotos(supabase, rows.map((r) => r.primary_photo_path));
    return rows.map((r) => ({ ...r, photoUrl: r.primary_photo_path ? urls[r.primary_photo_path] : undefined }));
  }, [supabase]);

  const search = useCallback(async () => {
    setLoading(true); setError(null);
    if (mode === 'nearby') {
      const { data, error: e } = await supabase.rpc('search_nearby_profiles', {
        p_radius_km: radius, p_min_age: minAge, p_max_age: maxAge, p_only_available_now: onlyNow, p_limit: 50,
      });
      if (e) { setError(errorMessage(e.message)); setResults([]); }
      else setResults(await withPhotos((data ?? []) as Result[]));
    } else if (mode === 'city' && cityId) {
      const { data, error: e } = await supabase.rpc('search_profiles_in_city', { p_city_id: cityId, p_limit: 50 });
      if (e) { setError(errorMessage(e.message)); setResults([]); }
      else {
        const rows = ((data ?? []) as Result[]).filter((r) => (!onlyNow || r.availability === 'available_now') && r.age >= minAge && r.age <= maxAge);
        setResults(await withPhotos(rows));
      }
    }
    setLoading(false);
  }, [mode, radius, minAge, maxAge, onlyNow, cityId, supabase, withPhotos]);

  // 1) Ubicación: se guarda en el servidor (privada). Si se niega, búsqueda por ciudad.
  const locate = useCallback(async () => {
    setMode('locating'); setError(null);
    try {
      const pos = await getBrowserPosition();
      const { error: e } = await supabase.rpc('update_my_location', {
        p_lat: pos.coords.latitude, p_lng: pos.coords.longitude, p_accuracy_m: Math.round(pos.coords.accuracy),
      });
      if (e && !/rate_limited/.test(e.message)) throw new Error(e.message);
      setCenter({ lat: pos.coords.latitude, lng: pos.coords.longitude, zoom: 11 });
      setMode('nearby');
    } catch (e) {
      // Sin GPS: intentamos con la última ubicación guardada; si no hay, por ciudad.
      const { error: e2 } = await supabase.rpc('search_nearby_profiles', { p_radius_km: radius, p_limit: 1 });
      if (!e2) setMode('nearby');
      else { setMode('city'); if (e instanceof Error && e.message !== 'unsupported') setError('No pudimos usar tu ubicación. Te mostramos perfiles por ciudad.'); }
    }
  }, [supabase, radius]);

  useEffect(() => { locate(); }, [locate]);
  useEffect(() => { if (mode !== 'locating') search(); }, [mode, search]);

  const mapCenter = useMemo(() => {
    if (mode === 'city') {
      const first = results.find((r) => r.display_lat);
      return first ? { lat: first.display_lat!, lng: first.display_lng!, zoom: 11 } : center;
    }
    return center;
  }, [mode, results, center]);

  const pins = results.filter((r) => r.display_lat != null).map((r) => ({
    id: r.profile_id, lat: r.display_lat!, lng: r.display_lng!, label: r.display_name, photoUrl: r.photoUrl, status: r.availability, selected: r.profile_id === selected,
  }));
  const current = results.find((r) => r.profile_id === selected) ?? null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">Explorar</h1>
          <p className="muted text-sm" aria-live="polite">
            {mode === 'locating' ? 'Buscando tu zona…' : loading ? 'Actualizando…' : `${results.length} ${results.length === 1 ? 'persona' : 'personas'} ${mode === 'nearby' ? 'cerca de ti' : 'en tu ciudad'}`}
          </p>
        </div>
        <div className="flex gap-2">
          <div className="flex rounded-2xl border border-ink-100 p-1 dark:border-ink-700" role="group" aria-label="Vista">
            <button type="button" onClick={() => setView('map')} aria-pressed={view === 'map'} className={`btn h-10 min-h-10 px-3 ${view === 'map' ? 'bg-brand-600 text-white' : ''}`}><IconMap />Mapa</button>
            <button type="button" onClick={() => setView('list')} aria-pressed={view === 'list'} className={`btn h-10 min-h-10 px-3 ${view === 'list' ? 'bg-brand-600 text-white' : ''}`}><IconList />Listado</button>
          </div>
          <button type="button" onClick={search} className="btn-secondary h-12 w-12 px-0" aria-label="Actualizar resultados" disabled={loading}><IconRefresh /></button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {mode === 'city' ? (
          <label className="flex items-center gap-2 text-sm">
            <span className="muted">Ciudad</span>
            <select className="input h-10 min-h-10 w-auto" value={cityId ?? ''} onChange={(e) => setCityId(Number(e.target.value))}>
              {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <button type="button" className="btn-ghost" onClick={locate}>Usar mi ubicación</button>
          </label>
        ) : (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Distancia">
            {radii.map((r) => (
              <button key={r} type="button" onClick={() => setRadius(r)} aria-pressed={radius === r} className={`chip ${radius === r ? 'chip-active' : ''}`}>{r} km</button>
            ))}
          </div>
        )}
        <button type="button" onClick={() => setOnlyNow((v) => !v)} aria-pressed={onlyNow} className={`chip ${onlyNow ? 'chip-active' : ''}`}>Disponibles ahora</button>
        <label className="chip gap-2">
          Edad
          <input aria-label="Edad mínima" type="number" min={18} max={99} value={minAge} onChange={(e) => setMinAge(Math.max(18, Number(e.target.value) || 18))} className="w-12 bg-transparent text-center" />
          –
          <input aria-label="Edad máxima" type="number" min={18} max={99} value={maxAge} onChange={(e) => setMaxAge(Math.min(99, Number(e.target.value) || 99))} className="w-12 bg-transparent text-center" />
        </label>
      </div>

      {error && <Alert>{error}</Alert>}

      {view === 'map' && mode !== 'city' ? (
        <div className="relative h-[60dvh] min-h-[420px] overflow-hidden rounded-(--radius-card) border border-ink-100 bg-[#eef0ec] dark:border-ink-700 dark:bg-ink-800">
          {mode !== 'locating' && <ZoneMap center={mapCenter} pins={pins} onSelect={setSelected} />}
          <p className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs text-ink-700 shadow dark:bg-ink-900/90 dark:text-ink-100">Zonas aproximadas de ~5 km</p>
          {current && (
            <div className="absolute inset-x-3 bottom-3"><ResultCard r={current} /></div>
          )}
        </div>
      ) : (
        <ResultList results={results} loading={loading || mode === 'locating'} />
      )}
      {view === 'map' && mode === 'city' && <p className="muted text-sm">El mapa necesita tu ubicación. Mientras tanto te mostramos el listado de tu ciudad.</p>}
    </div>
  );
}

function ResultCard({ r }: { r: Result }) {
  return (
    <div className="flex items-center gap-4 rounded-3xl bg-white p-3 shadow-xl dark:bg-ink-900">
      <Avatar name={r.display_name} url={r.photoUrl} size={72} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-lg font-bold">{r.display_name}, {r.age}</p>
        <p className="muted text-sm">{r.distance_km != null ? formatApproxDistance(r.distance_km) : r.city_name}</p>
        <AvailabilityBadge status={r.availability} />
      </div>
      <Link href={`/app/perfil/${r.profile_id}`} className="btn-primary">Ver perfil</Link>
    </div>
  );
}

function ResultList({ results, loading }: { results: Result[]; loading: boolean }) {
  if (loading && !results.length) {
    return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="card h-64 animate-pulse bg-ink-50 dark:bg-ink-800" />)}</div>;
  }
  if (!results.length) {
    return (
      <div className="card text-center">
        <p className="font-semibold">No hay personas disponibles con estos filtros.</p>
        <p className="muted mt-1 text-sm">Prueba con una distancia mayor o quita el filtro de disponibilidad.</p>
      </div>
    );
  }
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {results.map((r) => (
        <li key={r.profile_id}>
          <Link href={`/app/perfil/${r.profile_id}`} className="card flex flex-col gap-3 p-3 transition hover:border-brand-300">
            <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-brand-50 dark:bg-ink-700">
              {r.photoUrl
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={r.photoUrl} alt="" className="h-full w-full object-cover" />
                : <span aria-hidden="true" className="flex h-full items-center justify-center font-display text-6xl text-brand-500">{r.display_name.slice(0, 1)}</span>}
              {'is_boosted' in r && r.is_boosted && <span className="absolute left-2 top-2 rounded-full bg-gold-400 px-2 py-0.5 text-xs font-bold text-ink-900">Destacada</span>}
            </div>
            <div className="px-1 pb-1">
              <p className="font-bold">{r.display_name}, {r.age}</p>
              <p className="muted text-sm">{r.distance_km != null ? formatApproxDistance(r.distance_km) : r.city_name}</p>
              <AvailabilityBadge status={r.availability} />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
