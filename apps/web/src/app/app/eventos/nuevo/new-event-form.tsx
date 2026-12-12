'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { errorMessage, EVENT_CATEGORIES } from '@lovenza/utils';
import { supabaseBrowser } from '@/lib/supabase/client';
import { Alert, Field } from '@/components/form-bits';

/** Convierte "AAAA-MM-DDTHH:mm" (hora de Colombia, UTC−5 sin horario de verano) a ISO. */
const bogotaToIso = (local: string) => new Date(`${local}:00-05:00`).toISOString();

export function NewEventForm({ cities, defaultCityId }: { cities: { id: number; name: string }[]; defaultCityId: number | null }) {
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cat, setCat] = useState('coffee');

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const title = String(f.get('title') ?? '').trim();
    const venue = String(f.get('venue') ?? '').trim();
    const start = String(f.get('starts_at') ?? '');
    const cap = Number(f.get('capacity') ?? 0) || null;
    if (title.length < 4) return setErr('Escribe un título de al menos 4 caracteres.');
    if (venue.length < 3) return setErr('Indica el lugar público del encuentro.');
    if (!start) return setErr('Elige fecha y hora.');
    setBusy(true); setErr(null);
    const { error } = await supabaseBrowser().rpc('create_event', {
      p_city_id: Number(f.get('city_id')), p_title: title, p_description: String(f.get('description') ?? '').trim() || null,
      p_category: cat, p_venue: venue, p_starts_at: bogotaToIso(start), p_capacity: cap,
    });
    setBusy(false);
    if (error) setErr(errorMessage(error.message));
    else { router.push('/app/eventos'); router.refresh(); }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
      {err && <Alert>{err}</Alert>}
      <fieldset>
        <legend className="label">Tipo de plan</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {EVENT_CATEGORIES.map((c) => (
            <button key={c.value} type="button" aria-pressed={cat === c.value} onClick={() => setCat(c.value)} className={`chip ${cat === c.value ? 'chip-active' : ''}`}>{c.label}</button>
          ))}
        </div>
      </fieldset>
      <Field label="Título" name="title"><input id="title" name="title" maxLength={80} required className="input" placeholder="Café y conversación en Usaquén" /></Field>
      <Field label="Descripción (opcional)" name="description" hint="Qué harán y qué traer. Sin precios ni datos de contacto.">
        <textarea id="description" name="description" rows={3} maxLength={1000} className="input py-2" />
      </Field>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Ciudad" name="city_id">
          <select id="city_id" name="city_id" className="input" defaultValue={defaultCityId ?? cities[0]?.id}>
            {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Fecha y hora" name="starts_at"><input id="starts_at" name="starts_at" type="datetime-local" required className="input" /></Field>
      </div>
      <Field label="Lugar público" name="venue" hint="Un parque, café, biblioteca o sitio conocido. Nunca una casa o dirección privada.">
        <input id="venue" name="venue" maxLength={120} required className="input" placeholder="Parque de Usaquén, costado norte" />
      </Field>
      <Field label="Cupo máximo (opcional)" name="capacity"><input id="capacity" name="capacity" type="number" min={2} max={200} className="input w-32" /></Field>
      <button type="submit" className="btn-primary w-fit" disabled={busy}>{busy ? 'Enviando…' : 'Enviar a revisión'}</button>
    </form>
  );
}
