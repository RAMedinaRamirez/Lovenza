'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import type { EventRow } from '@lovenza/types';
import { errorMessage, EVENT_CATEGORIES, eventCategoryLabel } from '@lovenza/utils';
import { supabaseBrowser } from '@/lib/supabase/client';
import { signPhotos } from '@/lib/photos';
import { Avatar } from '@/components/avatar';
import { Alert } from '@/components/form-bits';
import { ReportButton } from '@/components/report-dialog';

type Attendee = { user_id: string; display_name: string; primary_photo_path: string | null; url?: string };
const STATUS: Record<string, string> = { pending: 'En revisión', rejected: 'No aprobado', cancelled: 'Cancelado', published: 'Publicado' };

function when(iso: string) {
  const d = new Date(iso);
  return {
    day: d.toLocaleDateString('es-CO', { day: '2-digit', timeZone: 'America/Bogota' }),
    month: d.toLocaleDateString('es-CO', { month: 'short', timeZone: 'America/Bogota' }).replace('.', ''),
    full: d.toLocaleString('es-CO', { weekday: 'long', hour: 'numeric', minute: '2-digit', timeZone: 'America/Bogota' }),
  };
}

export function EventsClient({ cities, defaultCityId, approved }: { cities: { id: number; name: string }[]; defaultCityId: number | null; approved: boolean }) {
  const supabase = supabaseBrowser();
  const [cityId, setCityId] = useState<number | null>(defaultCityId);
  const [tab, setTab] = useState<'all' | 'mine'>('all');
  const [cat, setCat] = useState<string | null>(null);
  const [rows, setRows] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [people, setPeople] = useState<Record<string, Attendee[]>>({});

  const load = useCallback(async () => {
    setLoading(true); setErr(null);
    const { data, error } = await supabase.rpc('list_events', { p_city_id: tab === 'mine' ? null : cityId, p_only_mine: tab === 'mine' });
    setLoading(false);
    if (error) setErr(errorMessage(error.message)); else setRows((data ?? []) as EventRow[]);
  }, [supabase, cityId, tab]);
  useEffect(() => { load(); }, [load]);

  async function loadPeople(id: string) {
    const { data, error } = await supabase.rpc('list_event_attendees', { p_event: id });
    if (error) return;
    const list = (data ?? []) as Attendee[];
    const urls = await signPhotos(supabase, list.map((a) => a.primary_photo_path));
    setPeople((p) => ({ ...p, [id]: list.map((a) => ({ ...a, url: a.primary_photo_path ? urls[a.primary_photo_path] : undefined })) }));
  }

  async function act(fn: 'join_event' | 'leave_event' | 'cancel_event', id: string) {
    setErr(null);
    if (fn === 'cancel_event' && !window.confirm('¿Cancelar este plan? Se avisará a quienes iban a ir.')) return;
    const { error } = await supabase.rpc(fn, { p_event: id });
    if (error) { setErr(errorMessage(error.message)); return; }
    await load();
    if (fn === 'join_event') { setOpen(id); loadPeople(id); }
  }

  const shown = rows.filter((r) => !cat || r.category === cat);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="kicker">En tu ciudad</p>
          <h1 className="mt-1 font-display text-4xl">Planes y eventos</h1>
          <p className="muted mt-1 max-w-xl text-sm">Encuentros gratuitos en lugares públicos para conocer gente: un café, una caminata, una clase de baile. Cada plan pasa revisión del equipo.</p>
        </div>
        {approved
          ? <Link href="/app/eventos/nuevo" className="btn-primary">Proponer un plan</Link>
          : <span className="muted text-xs">Podrás proponer planes cuando tu perfil esté aprobado.</span>}
      </div>

      <section aria-label="Filtros" className="flex flex-col gap-3 border-y border-ink-100 py-4 dark:border-ink-700">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex border border-ink-900 dark:border-brand-500" role="group" aria-label="Vista">
            {(['all', 'mine'] as const).map((t) => (
              <button key={t} type="button" onClick={() => setTab(t)} aria-pressed={tab === t}
                className={`btn h-9 min-h-9 px-3 ${tab === t ? 'bg-ink-900 text-brand-300 dark:bg-brand-500 dark:text-ink-900' : ''}`}>
                {t === 'all' ? 'Próximos' : 'Mis planes'}
              </button>
            ))}
          </div>
          {tab === 'all' && (
            <select aria-label="Ciudad" className="input h-9 min-h-9 w-auto" value={cityId ?? ''} onChange={(e) => setCityId(Number(e.target.value))}>
              {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          )}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Categoría">
          <button type="button" onClick={() => setCat(null)} aria-pressed={!cat} className={`chip ${!cat ? 'chip-active' : ''}`}>Todos</button>
          {EVENT_CATEGORIES.map((c) => (
            <button key={c.value} type="button" onClick={() => setCat(cat === c.value ? null : c.value)} aria-pressed={cat === c.value} className={`chip ${cat === c.value ? 'chip-active' : ''}`}>{c.label}</button>
          ))}
        </div>
      </section>

      {err && <Alert>{err}</Alert>}
      {loading && !rows.length && <div className="grid gap-4 md:grid-cols-2">{[0, 1].map((i) => <div key={i} className="card h-48 animate-pulse bg-ink-50 dark:bg-ink-800" />)}</div>}
      {!loading && !shown.length && (
        <div className="card text-center">
          <p className="font-display text-xl">{tab === 'mine' ? 'Aún no te has apuntado a ningún plan.' : 'No hay planes próximos aquí.'}</p>
          <p className="muted mt-1 text-sm">{approved ? 'Anímate a proponer el primero.' : 'Vuelve pronto o prueba otra ciudad.'}</p>
        </div>
      )}

      <ul className="grid gap-5 md:grid-cols-2">
        {shown.map((e) => {
          const w = when(e.starts_at);
          const full = e.capacity != null && e.attendee_count >= e.capacity;
          return (
            <li key={e.id} className="flex flex-col border border-ink-100 dark:border-ink-700">
              <div className="flex gap-4 p-5">
                <div className="flex w-16 shrink-0 flex-col items-center border-r border-brand-500/60 pr-4 text-center">
                  <span className="font-display text-4xl leading-none">{w.day}</span>
                  <span className="kicker mt-1">{w.month}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="kicker">{eventCategoryLabel(e.category)}{tab === 'mine' ? ` · ${e.city_name}` : ''}{e.status !== 'published' ? ` · ${STATUS[e.status]}` : ''}</p>
                  <h2 className="mt-1 font-display text-2xl leading-tight">{e.title}</h2>
                  <p className="muted mt-1 text-xs uppercase tracking-[0.14em]">{w.full} · {e.venue}</p>
                  {e.description && <p className="mt-3 text-sm leading-relaxed">{e.description}</p>}
                  <p className="muted mt-3 text-xs">Organiza <Link href={`/app/perfil/${e.creator_id}`} className="underline">{e.creator_name}</Link> · {e.attendee_count}{e.capacity ? ` de ${e.capacity}` : ''} {e.attendee_count === 1 ? 'persona va' : 'personas van'}</p>
                </div>
              </div>
              <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-ink-100 px-5 py-3 dark:border-ink-700">
                {e.is_mine ? (
                  e.status === 'pending' || e.status === 'published'
                    ? <button type="button" className="btn-secondary h-9 min-h-9" onClick={() => act('cancel_event', e.id)}>Cancelar plan</button>
                    : <span className="muted text-xs">{STATUS[e.status]}</span>
                ) : e.going ? (
                  <>
                    <span className="kicker">Vas a ir</span>
                    <button type="button" className="btn-ghost h-9 min-h-9" onClick={() => act('leave_event', e.id)}>Ya no voy</button>
                  </>
                ) : (
                  <button type="button" className="btn-primary h-9 min-h-9" disabled={full || !approved} onClick={() => act('join_event', e.id)}>{full ? 'Sin cupos' : 'Me apunto'}</button>
                )}
                {(e.going || e.is_mine) && (
                  <button type="button" className="btn-ghost h-9 min-h-9" aria-expanded={open === e.id}
                    onClick={() => { const next = open === e.id ? null : e.id; setOpen(next); if (next && !people[next]) loadPeople(next); }}>
                    Quién va
                  </button>
                )}
                {!e.is_mine && <span className="ml-auto"><ReportButton targetUserId={e.creator_id} eventId={e.id} label="Reportar" className="btn-ghost h-9 min-h-9" /></span>}
              </div>
              {open === e.id && (
                <ul className="flex flex-wrap gap-3 border-t border-ink-100 px-5 py-4 dark:border-ink-700" aria-label="Asistentes">
                  {(people[e.id] ?? []).map((a) => (
                    <li key={a.user_id}>
                      <Link href={`/app/perfil/${a.user_id}`} className="flex flex-col items-center gap-1 text-xs">
                        <Avatar name={a.display_name} url={a.url} size={44} />{a.display_name}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
      <p className="muted text-xs">Por tu seguridad: encuéntrate siempre en el lugar público indicado, avisa a alguien de confianza y reporta cualquier plan con cobros, anuncios o servicios.</p>
    </div>
  );
}
