'use client';
import { useActionState } from 'react';
import Link from 'next/link';
import { signUp } from '../actions';
import { Alert, Field, SubmitButton } from '@/components/form-bits';

type City = { id: number; name: string };

export function SignupForm({ gender, cities, labels, referral }: { gender: 'woman' | 'man'; cities: City[]; labels: Record<string, string>; referral?: string }) {
  const [state, action] = useActionState(signUp, {});
  const fe = state.fieldErrors ?? {};
  if (state.ok) return <Alert kind="ok">{labels.checkEmail}</Alert>;
  const maxBirth = new Date(Date.now() - 18 * 365.25 * 864e5).toISOString().slice(0, 10);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="gender" value={gender} />
      {state.error && <Alert>{state.error}</Alert>}
      <Field label={labels.displayName} name="display_name" error={fe.display_name}>
        <input id="display_name" name="display_name" autoComplete="given-name" required maxLength={40} className="input" aria-invalid={!!fe.display_name} />
      </Field>
      <Field label={labels.birthDate} name="birth_date" error={fe.birth_date} hint="Debes ser mayor de 18 años.">
        <input id="birth_date" name="birth_date" type="date" max={maxBirth} required className="input" aria-invalid={!!fe.birth_date} />
      </Field>
      <Field label={labels.email} name="email" error={fe.email}>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" aria-invalid={!!fe.email} />
      </Field>
      {gender === 'woman' && (
        <>
          <Field label={labels.phone} name="phone" error={fe.phone} hint="Formato +57 3001234567">
            <input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="+57 300 123 4567" required className="input" aria-invalid={!!fe.phone} />
          </Field>
          <Field label={labels.city} name="city_id" error={fe.city_id}>
            <select id="city_id" name="city_id" required className="input" defaultValue="">
              <option value="" disabled>Elige tu ciudad</option>
              {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
        </>
      )}
      <Field label={labels.password} name="password" error={fe.password} hint="Mínimo 10 caracteres, con letras y números.">
        <input id="password" name="password" type="password" autoComplete="new-password" required minLength={10} className="input" aria-invalid={!!fe.password} />
      </Field>
      {gender === 'woman' && (
        <Field label={labels.referral} name="referral_code" error={fe.referral_code}>
          <input id="referral_code" name="referral_code" defaultValue={referral} autoCapitalize="characters" className="input uppercase" />
        </Field>
      )}
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="terms" className="mt-1 h-5 w-5 accent-brand-600" required />
        <span>{labels.terms} <Link href="/legal/terminos" className="text-brand-600 underline">Términos</Link> · <Link href="/legal/privacidad" className="text-brand-600 underline">Privacidad</Link></span>
      </label>
      {fe.terms_accepted && <p className="text-sm text-brand-600" role="alert">{fe.terms_accepted}</p>}
      <SubmitButton>{labels.submit}</SubmitButton>
    </form>
  );
}
