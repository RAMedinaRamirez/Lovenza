'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { AvailabilityStatus, GenderIdentity, LookingFor, NearbyProfile, SexualOrientation } from '@lovenza/types';
import { errorMessage, formatApproxDistance, genderLabel, GENDERS, LAUNCH_MARKET, LOOKING_FOR, lookingForLabel, ORIENTATIONS } from '@lovenza/utils';
import { supabaseBrowser } from '@/lib/supabase/client';
import { signPhotos } from '@/lib/photos';
import { getBrowserPosition } from '@/components/geo';
import { ZoneMap } from '@/components/zone-map';
import { Avatar, AvailabilityBadge, VerifiedBadge } from '@/components/avatar';
import { Alert } from '@/components/form-bits';
import { IconList, IconMap, IconRefresh } from '@/components/icons';

// Centros aproximados de las ciudades de lanzamiento (para mover el mapa al elegir ciudad).
const CITY_CENTERS: Record<string, { lat: number; lng: number }> = {
  'Bogotá': { lat: 4.711, lng: -74.072 }, 'Medellín': { lat: 6.244, lng: -75.581 }, 'Cali': { lat: 3.452, lng: -76.532 },
  'Barranquilla': { lat: 10.964, lng: -74.796 }, 'Cartagena': { lat: 10.391, lng: -75.479 }, 'Bucaramanga': { lat: 7.119, lng: -73.122 },
  'Pereira': { lat: 4.813, lng: -75.696 }, 'Santa Marta': { lat: 11.24, lng: -74.199 },
};
const kmBetween = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) =>
  Math.hypot((a.lat - b.lat) * 111, (a.lng - b.lng) * 111 * Math.cos((a.lat * Math.PI) / 180));

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

type CityRow = { profile_id: string; display_name: string; age: number; city_name: string; primary_photo_path: string | null; availability: AvailabilityStatus; gender: GenderIdentity; looking_for: string[] };
type Result = (NearbyProfile | (CityRow & { distance_km?: undefined; display_lat?: undefined; display_lng?: undefined; is_boosted?: undefined })) & { photoUrl?: string; verified?: boolean };

export function ExploreClient({ cities, defaultCityId, radii, defaultRadius, myInterestedIn }: {
  cities: { id: number; name: string }[]; defaultCityId: number | null; radii: number[]; defaultRadius: number; myInterestedIn: GenderIdentity[];
}) {
  const supabase = supabaseBrowser();
  const [mode, setMode] = useState<'locating' | 'nearby' | 'city' | 'area'>('locating');
  const [area, setArea] = useState<{ lat: number; lng: number } | null>(null);
  const [home, setHome] = useState<'nearby' | 'city'>('nearby');
  const [mapAt, setMapAt] = useState<{ lat: number; lng: number } | null>(null);
  const [view, setView] = useState<'map' | 'list'>('map');
  const [radius, setRadius] = useState(defaultRadius);
  const [onlyNow, setOnlyNow] = useState(false);
  const [minAge, setMinAge] = useState(18);
  const [maxAge, setMaxAge] = useState(60);
  const [genders, setGenders] = useState<GenderIdentity[]>(myInterestedIn);
  const [wants, setWants] = useState<LookingFor[]>([]);
  const [orients, setOrients] = useState<SexualOrientation[]>([]);
  const [mutual, setMutual] = useState(true);
  const [showMore, setShowMore] = useState(false);
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [cityId, setCityId] = useState<number | null>(defaultCityId ?? cities[0]?.id ?? null);
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [group, setGroup] = useState<string[] | null>(null);
  const [center, setCenter] = useState(LAUNCH_MARKET.mapCenter);

  const withPhotos = useCallback(async (rows: Result[]) => {
    const ids = rows.map((r) => r.profile_id);
    const [urls, { data: ver }] = await Promise.all([
      signPhotos(supabase, rows.map((r) => r.primary_photo_path)),
      ids.length ? supabase.from('profiles').select('id').in('id', ids).not('selfie_verified_at', 'is', null) : Promise.resolve({ data: [] as { id: string }[] }),
    ]);
    const verified = new Set((ver ?? []).map((v) => v.id));
    return rows.map((r) => ({ ...r, verified: verified.has(r.profile_id), photoUrl: r.primary_photo_path ? urls[r.primary_photo_path] : undefined }));
  }, [supabase]);

  // Lista vacía de géneros = todas las personas (el servidor no usa entonces mi preferencia guardada).
  const filters = useMemo(() => ({
    p_genders: genders.length ? genders : GENDERS.map((g) => g.value),
    p_looking_for: wants.length ? wants : null,
    p_orientations: orients.length ? orients : null,
    p_mutual: mutual,
  }), [genders, wants, orients, mutual]);

  const search = useCallback(async () => {
    setLoading(true); setError(null);
    if (mode === 'nearby') {
      const { data, error: e } = await supabase.rpc('search_nearby_profiles', {
        p_radius_km: radius, p_min_age: minAge, p_max_age: maxAge, p_only_available_now: onlyNow, p_limit: 50,
        ...filters,
      });
      if (e) { setError(errorMessage(e.message)); setResults([]); }
      else setResults(await withPhotos((data ?? []) as Result[]));
    } else if (mode === 'area' && area) {
      const { data, error: e } = await supabase.rpc('search_area_profiles', {
        p_lat: area.lat, p_lng: area.lng, p_radius_km: radius, p_min_age: minAge, p_max_age: maxAge,
        p_only_available_now: onlyNow, p_limit: 50, ...filters,
      });
      if (e) { setError(errorMessage(e.message)); setResults([]); }
      else setResults(await withPhotos((data ?? []) as Result[]));
    } else if (mode === 'city' && cityId) {
      const { data, error: e } = await supabase.rpc('search_profiles_in_city', { p_city_id: cityId, p_limit: 50, ...filters });
      if (e) { setError(errorMessage(e.message)); setResults([]); }
      else {
        const rows = ((data ?? []) as Result[]).filter((r) => (!onlyNow || r.availability === 'available_now') && r.age >= minAge && r.age <= maxAge);
        setResults(await withPhotos(rows));
      }
    }
    setLoading(false);
  }, [mode, area, radius, minAge, maxAge, onlyNow, cityId, filters, supabase, withPhotos]);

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
      setMode('nearby'); setHome('nearby');
    } catch (e) {
      // Sin GPS: intentamos con la última ubicación guardada; si no hay, por ciudad.
      const { error: e2 } = await supabase.rpc('search_nearby_profiles', { p_radius_km: radius, p_limit: 1 });
      if (!e2) { setMode('nearby'); setHome('nearby'); }
      else { setMode('city'); setHome('city'); if (e instanceof Error && e.message !== 'unsupported') setError('No pudimos usar tu ubicación. Te mostramos perfiles por ciudad.'); }
    }
  }, [supabase, radius]);

  useEffect(() => { locate(); }, [locate]);
  useEffect(() => { if (mode !== 'locating') search(); }, [mode, search]);

  // En modo ciudad el mapa se centra en la ciudad elegida.
  const cityName = cities.find((c) => c.id === cityId)?.name;
  useEffect(() => {
    if (mode === 'city' && cityName && CITY_CENTERS[cityName]) setCenter({ ...CITY_CENTERS[cityName], zoom: 11 });
  }, [mode, cityName]);
  const mapCenter = center;
  const origin = mode === 'area' && area ? area : center;
  const moved = !!mapAt && kmBetween(mapAt, origin) > 2;
  function searchHere() {
    if (!mapAt) return;
    setSelected(null); setGroup(null);
    setArea({ lat: mapAt.lat, lng: mapAt.lng });
    setMode('area');
  }
  function backHome() {
    setArea(null); setMapAt(null); setMode(home);
    if (home === 'city' && cityName && CITY_CENTERS[cityName]) setCenter({ ...CITY_CENTERS[cityName], zoom: 11 });
    else setCenter((c) => ({ ...c, zoom: c.zoom === 11 ? 11.0001 : 11 })); // fuerza el regreso del mapa
  }

  const visible = onlyVerified ? results.filter((r) => r.verified) : results;
  const boosted = visible.filter((r) => r.is_boosted);
  const pins = visible.filter((r) => r.display_lat != null).map((r) => ({
    id: r.profile_id, lat: r.display_lat!, lng: r.display_lng!, label: r.display_name, photoUrl: r.photoUrl, status: r.availability, selected: r.profile_id === selected,
  }));
  const current = visible.find((r) => r.profile_id === selected) ?? null;

  const activeExtra = orients.length + (mutual ? 0 : 1);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="kicker">Cerca de ti</p>
          <h1 className="mt-1 font-display text-4xl">Explorar</h1>
          <p className="muted mt-1 text-xs uppercase tracking-[0.18em]" aria-live="polite">
            {mode === 'locating' ? 'Buscando tu zona…' : loading ? 'Actualizando…' : `${visible.length} ${visible.length === 1 ? 'persona' : 'personas'} ${mode === 'nearby' ? 'cerca de ti' : mode === 'area' ? 'en esta zona' : 'en tu ciudad'}`}
          </p>
        </div>
        <div className="flex gap-2">
          <div className="flex border border-ink-900 dark:border-brand-500" role="group" aria-label="Vista">
            <button type="button" onClick={() => setView('map')} aria-pressed={view === 'map'} className={`btn h-10 min-h-10 px-3 ${view === 'map' ? 'bg-ink-900 text-brand-300 dark:bg-brand-500 dark:text-ink-900' : ''}`}><IconMap />Mapa</button>
            <button type="button" onClick={() => setView('list')} aria-pressed={view === 'list'} className={`btn h-10 min-h-10 px-3 ${view === 'list' ? 'bg-ink-900 text-brand-300 dark:bg-brand-500 dark:text-ink-900' : ''}`}><IconList />Listado</button>
          </div>
          <button type="button" onClick={search} className="btn-secondary h-10 min-h-10 w-10 px-0" aria-label="Actualizar resultados" disabled={loading}><IconRefresh /></button>
        </div>
      </div>

      <section aria-label="Filtros" className="flex flex-col gap-4 border-y border-ink-100 py-4 dark:border-ink-700">
        <FilterRow label="Busco">
          {LOOKING_FOR.map((l) => (
            <button key={l.value} type="button" onClick={() => setWants(toggle(wants, l.value))} aria-pressed={wants.includes(l.value)} className={`chip ${wants.includes(l.value) ? 'chip-active' : ''}`}>{l.label}</button>
          ))}
        </FilterRow>
        <FilterRow label="Mostrar">
          <button type="button" onClick={() => setGenders([])} aria-pressed={!genders.length} className={`chip ${!genders.length ? 'chip-active' : ''}`}>Todas las personas</button>
          {GENDERS.map((g) => (
            <button key={g.value} type="button" onClick={() => setGenders(toggle(genders, g.value))} aria-pressed={genders.includes(g.value)} className={`chip ${genders.includes(g.value) ? 'chip-active' : ''}`}>{g.plural}</button>
          ))}
        </FilterRow>
        <FilterRow label={mode === 'city' ? 'Ciudad' : 'Distancia'}>
          {mode === 'area' && (
            <button type="button" className="btn-ghost h-9 min-h-9 px-2" onClick={backHome}>Volver a {home === 'nearby' ? 'mi zona' : 'mi ciudad'}</button>
          )}
          {mode === 'city' ? (
            <>
              <select aria-label="Ciudad" className="input h-9 min-h-9 w-auto" value={cityId ?? ''} onChange={(e) => setCityId(Number(e.target.value))}>
                {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <button type="button" className="btn-ghost h-9 min-h-9" onClick={locate}>Usar mi ubicación</button>
            </>
          ) : radii.map((r) => (
            <button key={r} type="button" onClick={() => setRadius(r)} aria-pressed={radius === r} className={`chip ${radius === r ? 'chip-active' : ''}`}>{r} km</button>
          ))}
          <span className="mx-1 hidden h-5 w-px bg-ink-100 sm:block dark:bg-ink-700" aria-hidden="true" />
          <label className="chip gap-2">
            Edad
            <input aria-label="Edad mínima" type="number" min={18} max={99} value={minAge} onChange={(e) => setMinAge(Math.max(18, Number(e.target.value) || 18))} className="w-10 bg-transparent text-center" />
            –
            <input aria-label="Edad máxima" type="number" min={18} max={99} value={maxAge} onChange={(e) => setMaxAge(Math.min(99, Number(e.target.value) || 99))} className="w-10 bg-transparent text-center" />
          </label>
          <button type="button" onClick={() => setOnlyNow((v) => !v)} aria-pressed={onlyNow} className={`chip ${onlyNow ? 'chip-active' : ''}`}>Disponibles ahora</button>
          <button type="button" onClick={() => setOnlyVerified((v) => !v)} aria-pressed={onlyVerified} className={`chip ${onlyVerified ? 'chip-active' : ''}`}>Solo verificados</button>
          <button type="button" onClick={() => setShowMore((v) => !v)} aria-expanded={showMore} className="btn-ghost h-9 min-h-9 px-2">
            Más filtros{activeExtra ? ` (${activeExtra})` : ''}
          </button>
        </FilterRow>
        {showMore && (
          <>
            <FilterRow label="Orientación">
              {ORIENTATIONS.map((o) => (
                <button key={o.value} type="button" onClick={() => setOrients(toggle(orients, o.value))} aria-pressed={orients.includes(o.value)} className={`chip ${orients.includes(o.value) ? 'chip-active' : ''}`}>{o.label}</button>
              ))}
            </FilterRow>
            <label className="flex items-center gap-3 text-sm">
              <input type="checkbox" checked={mutual} onChange={(e) => setMutual(e.target.checked)} className="h-5 w-5 accent-brand-600" />
              <span>Solo personas que también quieren conocer a alguien como yo</span>
            </label>
          </>
        )}
      </section>

      {error && <Alert>{error}</Alert>}

      {!!boosted.length && (
        <section aria-label="Destacados" className="flex flex-col gap-3">
          <h2 className="kicker">Destacados</h2>
          <ul className="flex gap-4 overflow-x-auto pb-1">
            {boosted.map((r) => (
              <li key={r.profile_id} className="w-36 shrink-0">
                <Link href={`/app/perfil/${r.profile_id}`} className="group flex flex-col gap-2">
                  <div className="relative aspect-[3/4] overflow-hidden bg-ink-900 ring-1 ring-brand-500">
                    {r.photoUrl
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={r.photoUrl} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                      : <span aria-hidden="true" className="flex h-full items-center justify-center font-display text-6xl italic text-brand-500/60">{r.display_name.slice(0, 1)}</span>}
                  </div>
                  <p className="font-display text-lg leading-tight">{r.display_name}, <em>{r.age}</em></p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {view === 'map' ? (
        <div className="relative h-[60dvh] min-h-[420px] overflow-hidden border border-ink-100 bg-[#eceae4] dark:border-ink-700 dark:bg-ink-800">
          {mode !== 'locating' && <ZoneMap center={mapCenter} pins={pins} onMoveEnd={(c) => setMapAt(c)} onSelect={(id) => { setGroup(null); setSelected(id); }} onSelectGroup={(ids) => { setSelected(null); setGroup(ids); }} />}
          <p className="absolute left-3 top-3 bg-ink-900/90 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-brand-300">Zonas aproximadas de ~5 km</p>
          {moved && (
            <button type="button" onClick={searchHere} disabled={loading}
              className="btn-gold absolute left-1/2 top-12 h-10 min-h-10 -translate-x-1/2 shadow-xl">
              Buscar en esta zona
            </button>
          )}
          {current && !group && (
            <div className="absolute inset-x-3 bottom-3"><ResultCard r={current} /></div>
          )}
          {group && (
            <div className="absolute inset-x-3 bottom-3 flex max-h-[60%] flex-col gap-2 overflow-y-auto">
              <div className="flex items-center justify-between bg-ink-900 px-3 py-1.5 text-[10px] uppercase tracking-[0.2em] text-brand-300">
                {group.length} personas en esta zona
                <button type="button" onClick={() => setGroup(null)} className="text-brand-300" aria-label="Cerrar">✕</button>
              </div>
              {visible.filter((r) => group.includes(r.profile_id)).map((r) => <ResultCard key={r.profile_id} r={r} />)}
            </div>
          )}
        </div>
      ) : (
        <ResultList results={visible} loading={loading || mode === 'locating'} />
      )}
      {view === 'map' && <p className="muted text-xs">Mueve el mapa a otro barrio o ciudad y pulsa «Buscar en esta zona». Siempre se muestran zonas aproximadas, nunca ubicaciones exactas.</p>}
    </div>
  );
}

function ResultCard({ r }: { r: Result }) {
  return (
    <div className="flex items-center gap-4 border-t-2 border-brand-500 bg-white p-3 shadow-xl dark:bg-ink-900">
      <Avatar name={r.display_name} url={r.photoUrl} size={72} />
      <div className="min-w-0 flex-1">
        <p className="kicker">{profileMeta(r)}</p>
        <p className="truncate font-display text-2xl">{r.display_name}, {r.age}</p>
        {r.verified && <VerifiedBadge />}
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
        <p className="font-display text-xl">No hay personas con estos filtros.</p>
        <p className="muted mt-1 text-sm">Prueba con una distancia mayor, quita algún filtro o desactiva «solo interés mutuo» en Más filtros.</p>
      </div>
    );
  }
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {results.map((r) => (
        <li key={r.profile_id}>
          <Link href={`/app/perfil/${r.profile_id}`} className="group flex flex-col gap-3">
            <div className="relative aspect-[3/4] overflow-hidden bg-ink-900">
              {r.photoUrl
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={r.photoUrl} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                : <span aria-hidden="true" className="flex h-full items-center justify-center font-display text-8xl italic text-brand-500/60">{r.display_name.slice(0, 1)}</span>}
              {'is_boosted' in r && r.is_boosted && <span className="absolute left-2 top-2 bg-brand-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-ink-900">Destacado</span>}
            </div>
            <div className="border-t border-ink-900 pt-2 dark:border-brand-500/60">
              <p className="kicker">{profileMeta(r)}</p>
              <p className="flex items-center gap-2 font-display text-2xl">{r.display_name}, <em>{r.age}</em>{r.verified && <VerifiedBadge compact />}</p>
              <p className="muted text-sm">{r.distance_km != null ? formatApproxDistance(r.distance_km) : r.city_name}</p>
              <AvailabilityBadge status={r.availability} />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function profileMeta(r: Result) {
  const g = 'gender' in r && r.gender ? genderLabel(r.gender) : '';
  const l = 'looking_for' in r && r.looking_for?.length ? lookingForLabel(r.looking_for[0]) : '';
  return [g, l].filter(Boolean).join(' · ');
}

function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <span className="label mb-0 w-24 shrink-0">{label}</span>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={label}>{children}</div>
    </div>
  );
}
