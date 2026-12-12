'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { AvailabilityStatus } from '@lovenza/types';
import { errorMessage, formatTime } from '@lovenza/utils';
import { supabaseBrowser } from '@/lib/supabase/client';
import { getBrowserPosition } from '@/components/geo';
import { Alert } from '@/components/form-bits';

type Avail = { status: AvailabilityStatus; visible_in_search: boolean; allow_location_updates: boolean; location_updated_at: string | null; public_cell: string | null };

const OPTIONS: { value: AvailabilityStatus; label: string; hint: string }[] = [
  { value: 'available_now', label: 'Disponible ahora', hint: 'Apareces en el mapa con tu zona aproximada.' },
  { value: 'available_soon', label: 'Disponible pronto', hint: 'Apareces, indicando que estarás libre más tarde.' },
  { value: 'unavailable', label: 'No disponible', hint: 'Desapareces del mapa. Tus chats siguen abiertos.' },
  { value: 'hidden', label: 'Perfil oculto', hint: 'Nadie nuevo puede ver tu perfil.' },
];

export function AvailabilityPanel({ initial, approved, shares }: { initial: Avail; approved: boolean; shares: { id: string; name: string; expiresAt: string }[] }) {
  const supabase = supabaseBrowser();
  const router = useRouter();
  const [a, setA] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const live = (a.status === 'available_now' || a.status === 'available_soon') && a.visible_in_search;

  async function apply(next: Partial<Avail>, refreshLocation = false) {
    setBusy(true); setMsg(null);
    const status = next.status ?? a.status;
    const allow = next.allow_location_updates ?? a.allow_location_updates;
    try {
      if (refreshLocation || ((status === 'available_now' || status === 'available_soon') && allow)) {
        try {
          const pos = await getBrowserPosition();
          const { error } = await supabase.rpc('update_my_location', { p_lat: pos.coords.latitude, p_lng: pos.coords.longitude, p_accuracy_m: Math.round(pos.coords.accuracy) });
          if (error && !/rate_limited/.test(error.message)) throw new Error(error.message);
        } catch (e) {
          if (refreshLocation) throw e;
        }
      }
      const { data, error } = await supabase.rpc('set_availability', {
        p_status: status,
        p_visible_in_search: next.visible_in_search ?? null,
        p_allow_location_updates: allow,
        p_available_until: null,
      });
      if (error) throw new Error(error.message);
      setA(data as Avail);
      setMsg({ kind: 'ok', text: (data as Avail).public_cell || status === 'unavailable' || status === 'hidden' ? 'Listo, cambios guardados.' : 'Guardado. Activa tu ubicación para aparecer en el mapa.' });
      router.refresh();
    } catch (e) {
      setMsg({ kind: 'error', text: e instanceof GeolocationPositionError ? 'No pudimos leer tu ubicación. Revisa los permisos del navegador.' : errorMessage(e instanceof Error ? e.message : '') });
    } finally { setBusy(false); }
  }

  async function revoke(id: string) {
    await supabase.rpc('revoke_location_share', { p_share_id: id });
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <section className={`flex flex-col gap-4 rounded-(--radius-card) p-6 text-white ${live ? 'bg-brand-600' : 'bg-ink-700'}`} aria-live="polite">
        <span className="text-sm opacity-90">Estado actual</span>
        <span className="text-2xl font-bold">{OPTIONS.find((o) => o.value === a.status)?.label}</span>
        <span className="text-sm leading-relaxed opacity-90">
          {live
            ? a.public_cell ? 'Apareces en búsquedas con una zona aproximada de 5 km. Nadie ve tu ubicación exacta.' : 'Estás disponible pero sin zona publicada: actualiza tu ubicación.'
            : 'No apareces en el mapa ni en los listados.'}
          {!approved && ' Tu perfil aún no está aprobado, así que todavía no se muestra.'}
        </span>
        <button
          type="button"
          disabled={busy}
          onClick={() => apply(live ? { status: 'unavailable' } : { status: 'available_now', visible_in_search: true, allow_location_updates: true })}
          className="btn h-12 bg-white text-base text-brand-700 hover:bg-brand-50"
        >
          {busy ? 'Guardando…' : live ? 'Desactivar disponibilidad' : 'Activar disponibilidad'}
        </button>
      </section>

      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}

      <fieldset className="grid gap-2 sm:grid-cols-2" disabled={busy}>
        <legend className="label">Estado</legend>
        {OPTIONS.map((o) => (
          <button key={o.value} type="button" onClick={() => apply({ status: o.value })} aria-pressed={a.status === o.value}
            className={`card flex flex-col items-start gap-1 p-4 text-left ${a.status === o.value ? 'border-2 border-ok' : ''}`}>
            <span className="font-semibold">{o.label}</span>
            <span className="muted text-xs">{o.hint}</span>
          </button>
        ))}
      </fieldset>

      <section className="card flex flex-col divide-y divide-ink-100 p-0 dark:divide-ink-700" aria-label="Controles de visibilidad">
        <Toggle label="Aparecer en búsquedas" checked={a.visible_in_search} disabled={busy} onChange={(v) => apply({ visible_in_search: v })} />
        <Toggle label="Actualizar mi zona automáticamente" checked={a.allow_location_updates} disabled={busy} onChange={(v) => apply({ allow_location_updates: v })} />
        <div className="flex min-h-14 items-center justify-between gap-3 px-5">
          <span className="text-sm">
            Zona publicada{a.location_updated_at ? ` · actualizada a las ${formatTime(a.location_updated_at)}` : ': ninguna'}
          </span>
          <button type="button" className="btn-secondary" disabled={busy} onClick={() => apply({}, true)}>Actualizar ubicación</button>
        </div>
      </section>

      <section className="card flex flex-col gap-3" aria-label="Ubicación exacta compartida">
        <h2 className="font-semibold">Ubicación exacta compartida</h2>
        {shares.length ? shares.map((s) => (
          <div key={s.id} className="flex items-center justify-between gap-3">
            <span className="text-sm">Con {s.name} hasta las {formatTime(s.expiresAt)}</span>
            <button type="button" className="btn-secondary" onClick={() => revoke(s.id)}>Dejar de compartir</button>
          </div>
        )) : <p className="muted text-sm">No la compartes con nadie. Desde un chat abierto puedes darla a una persona por tiempo limitado y retirarla cuando quieras.</p>}
      </section>
    </div>
  );
}

function Toggle({ label, checked, disabled, onChange }: { label: string; checked: boolean; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center justify-between gap-3 px-5 text-sm">
      {label}
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="h-6 w-6 accent-brand-600" />
    </label>
  );
}
