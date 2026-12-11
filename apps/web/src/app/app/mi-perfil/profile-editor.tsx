'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { GenderIdentity, Profile, SexualOrientation } from '@lovenza/types';
import { GENDERS, LOOKING_FOR, ORIENTATIONS } from '@lovenza/utils';
import { supabaseBrowser } from '@/lib/supabase/client';
import { Alert, Field } from '@/components/form-bits';

const LANGS: [string, string][] = [['es', 'Español'], ['en', 'Inglés'], ['pt', 'Portugués'], ['fr', 'Francés'], ['it', 'Italiano'], ['de', 'Alemán']];

export function ProfileEditor({ profile, cities, interests, selectedInterests }: {
  profile: Profile; cities: { id: number; name: string }[]; interests: { id: number; slug: string; label_es: string }[]; selectedInterests: number[];
}) {
  const supabase = supabaseBrowser();
  const router = useRouter();
  const [name, setName] = useState(profile.display_name);
  const [bio, setBio] = useState(profile.bio ?? '');
  const [city, setCity] = useState(profile.city_id ?? '');
  const [langs, setLangs] = useState<string[]>(profile.languages);
  const [looking, setLooking] = useState<string[]>(profile.looking_for);
  const [gender, setGender] = useState<GenderIdentity>(profile.gender);
  const [pronouns, setPronouns] = useState(profile.pronouns ?? '');
  const [orientation, setOrientation] = useState<string>(profile.orientation ?? '');
  const [interestedIn, setInterestedIn] = useState<string[]>(profile.interested_in ?? []);
  const [ints, setInts] = useState<number[]>(selectedInterests);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) { setMsg({ kind: 'error', text: 'El nombre debe tener al menos 2 caracteres.' }); return; }
    if (!looking.length) { setMsg({ kind: 'error', text: 'Elige al menos una opción en «Estoy buscando».' }); return; }
    if (ints.length > 10) { setMsg({ kind: 'error', text: 'Elige como máximo 10 intereses.' }); return; }
    setBusy(true); setMsg(null);
    const { error } = await supabase.from('profiles').update({
      display_name: name.trim(), bio: bio.trim() || null, city_id: city || null, languages: langs, looking_for: looking,
      gender, pronouns: pronouns.trim() || null, orientation: (orientation || null) as SexualOrientation | null,
      interested_in: interestedIn as GenderIdentity[],
    }).eq('id', profile.id);
    if (!error) {
      const remove = selectedInterests.filter((i) => !ints.includes(i));
      const add = ints.filter((i) => !selectedInterests.includes(i));
      if (remove.length) await supabase.from('profile_interests').delete().eq('user_id', profile.id).in('interest_id', remove);
      if (add.length) await supabase.from('profile_interests').insert(add.map((interest_id) => ({ user_id: profile.id, interest_id })));
    }
    setBusy(false);
    setMsg(error ? { kind: 'error', text: 'No se pudieron guardar los cambios.' } : { kind: 'ok', text: bio !== (profile.bio ?? '') ? 'Guardado. Tu nueva descripción se mostrará tras la moderación.' : 'Cambios guardados.' });
    router.refresh();
  }

  return (
    <form onSubmit={save} className="card flex flex-col gap-5" aria-label="Datos del perfil">
      <h2 className="font-display text-2xl">Datos del perfil</h2>
      <Field label="Nombre visible" name="display_name"><input id="display_name" className="input" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} /></Field>
      <Field label="Descripción" name="bio" hint={`${bio.length}/600`}>
        <textarea id="bio" className="input py-2" rows={4} maxLength={600} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Cuéntanos algo de ti: planes que te gustan, qué buscas…" />
      </Field>
      <Field label="Ciudad" name="city_id">
        <select id="city_id" className="input" value={city} onChange={(e) => setCity(Number(e.target.value))}>
          <option value="">Sin ciudad</option>
          {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      <fieldset>
        <legend className="label">Me identifico como</legend>
        <div className="flex flex-wrap gap-2">
          {GENDERS.map((g) => (
            <button key={g.value} type="button" aria-pressed={gender === g.value} onClick={() => setGender(g.value)} className={`chip ${gender === g.value ? 'chip-active' : ''}`}>{g.label}</button>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Pronombres (opcional)" name="pronouns">
          <input id="pronouns" className="input" value={pronouns} maxLength={20} placeholder="ella, él, elle…" onChange={(e) => setPronouns(e.target.value)} />
        </Field>
        <Field label="Orientación (opcional)" name="orientation">
          <select id="orientation" className="input" value={orientation} onChange={(e) => setOrientation(e.target.value)}>
            <option value="">Prefiero no decirlo</option>
            {ORIENTATIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </Field>
      </div>
      <ChipGroup label="Quiero conocer a (vacío = todas las personas)" options={GENDERS.map((g) => [g.value, g.plural] as [string, string])} value={interestedIn} onToggle={(v) => setInterestedIn(toggle(interestedIn, v))} />
      <ChipGroup label="Estoy buscando" options={LOOKING_FOR.map((l) => [l.value, l.label] as [string, string])} value={looking} onToggle={(v) => setLooking(toggle(looking, v))} />
      <ChipGroup label="Idiomas" options={LANGS} value={langs} onToggle={(v) => setLangs(toggle(langs, v))} />
      <ChipGroup label="Intereses" options={interests.map((i) => [String(i.id), i.label_es] as [string, string])} value={ints.map(String)} onToggle={(v) => setInts(toggle(ints, Number(v)))} />
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      <button type="submit" className="btn-primary w-fit" disabled={busy}>{busy ? 'Guardando…' : 'Guardar cambios'}</button>
    </form>
  );
}

function ChipGroup({ label, options, value, onToggle }: { label: string; options: [string, string][]; value: string[]; onToggle: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, l]) => (
          <button key={v} type="button" aria-pressed={value.includes(v)} onClick={() => onToggle(v)} className={`chip ${value.includes(v) ? 'chip-active' : ''}`}>{l}</button>
        ))}
      </div>
    </fieldset>
  );
}
