'use client';
import { useActionState } from 'react';
import Link from 'next/link';
import { GENDERS, LOOKING_FOR, ORIENTATIONS } from '@lovenza/utils';
import { signUp } from '../actions';
import { Alert, Field, SubmitButton } from '@/components/form-bits';

type City = { id: number; name: string };

// Casilla con aspecto de chip (radio o checkbox), accesible con teclado.
function ChoiceChip({ type, name, value, label, defaultChecked }: { type: 'radio' | 'checkbox'; name: string; value: string; label: string; defaultChecked?: boolean }) {
  return (
    <label className="chip cursor-pointer has-[:checked]:border-ink-900 has-[:checked]:bg-ink-900 has-[:checked]:text-brand-300 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-500 dark:has-[:checked]:border-brand-500 dark:has-[:checked]:bg-brand-500 dark:has-[:checked]:text-ink-900">
      <input type={type} name={name} value={value} defaultChecked={defaultChecked} className="sr-only" />
      {label}
    </label>
  );
}

function Group({ legend, hint, error, children }: { legend: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="label">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">{children}</div>
      {hint && !error && <p className="muted mt-2 text-xs">{hint}</p>}
      {error && <p className="mt-2 text-sm text-danger dark:text-red-300" role="alert">{error}</p>}
    </fieldset>
  );
}

export function SignupForm({ cities, labels, referral }: { cities: City[]; labels: Record<string, string>; referral?: string }) {
  const [state, action] = useActionState(signUp, {});
  const fe = state.fieldErrors ?? {};
  if (state.ok) return <Alert kind="ok">{labels.checkEmail}</Alert>;
  const maxBirth = new Date(Date.now() - 18 * 365.25 * 864e5).toISOString().slice(0, 10);
  return (
    <form action={action} className="flex flex-col gap-7" noValidate>
      {state.error && <Alert>{state.error}</Alert>}
      <Group legend={labels.gender} error={fe.gender}>
        {GENDERS.map((g) => <ChoiceChip key={g.value} type="radio" name="gender" value={g.value} label={g.label} />)}
      </Group>
      <Field label={labels.orientation} name="orientation" error={fe.orientation}>
        <select id="orientation" name="orientation" className="input" defaultValue="">
          <option value="">{labels.orientationNone}</option>
          {ORIENTATIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </Field>
      <Group legend={labels.interestedIn} hint={labels.interestedInHint} error={fe.interested_in}>
        {GENDERS.map((g) => <ChoiceChip key={g.value} type="checkbox" name="interested_in" value={g.value} label={g.plural} />)}
      </Group>
      <Group legend={labels.lookingFor} error={fe.looking_for}>
        {LOOKING_FOR.map((l) => <ChoiceChip key={l.value} type="checkbox" name="looking_for" value={l.value} label={l.label} />)}
      </Group>
      <div className="rule opacity-20" />
      <Field label={labels.displayName} name="display_name" error={fe.display_name}>
        <input id="display_name" name="display_name" autoComplete="given-name" required maxLength={40} className="input" aria-invalid={!!fe.display_name} />
      </Field>
      <Field label={labels.birthDate} name="birth_date" error={fe.birth_date} hint="Debes ser mayor de 18 años.">
        <input id="birth_date" name="birth_date" type="date" max={maxBirth} required className="input" aria-invalid={!!fe.birth_date} />
      </Field>
      <Field label={labels.city} name="city_id" error={fe.city_id}>
        <select id="city_id" name="city_id" required className="input" defaultValue="">
          <option value="" disabled>Elige tu ciudad</option>
          {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      <Field label={labels.email} name="email" error={fe.email}>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" aria-invalid={!!fe.email} />
      </Field>
      <Field label={labels.phone} name="phone" error={fe.phone} hint="Formato +57 3001234567">
        <input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="+57 300 123 4567" className="input" aria-invalid={!!fe.phone} />
      </Field>
      <Field label={labels.password} name="password" error={fe.password} hint="Mínimo 10 caracteres, con letras y números.">
        <input id="password" name="password" type="password" autoComplete="new-password" required minLength={10} className="input" aria-invalid={!!fe.password} />
      </Field>
      <Field label={labels.referral} name="referral_code" error={fe.referral_code}>
        <input id="referral_code" name="referral_code" defaultValue={referral} autoCapitalize="characters" className="input uppercase" />
      </Field>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="terms" className="mt-1 h-5 w-5 accent-brand-600" required />
        <span>{labels.terms} <Link href="/legal/terminos" className="text-brand-600 underline dark:text-brand-300">Términos</Link> · <Link href="/legal/privacidad" className="text-brand-600 underline dark:text-brand-300">Privacidad</Link></span>
      </label>
      {fe.terms_accepted && <p className="text-sm text-danger dark:text-red-300" role="alert">{fe.terms_accepted}</p>}
      <SubmitButton>{labels.submit}</SubmitButton>
    </form>
  );
}
