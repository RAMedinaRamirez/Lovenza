import Link from 'next/link';
import { getDictionary } from '@/lib/i18n';
import { getCities } from '@/lib/catalog';
import { SignupForm } from './signup-form';

export const metadata = { title: 'Crear cuenta' };

export default async function Page({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const [{ t }, cities, sp] = await Promise.all([getDictionary(), getCities(), searchParams]);
  return (
    <div className="flex flex-col gap-8">
      <div>
        <p className="kicker">{t.nav.signup}</p>
        <h1 className="mt-2 font-display text-4xl">{t.auth.signupTitle}</h1>
        <p className="muted mt-2">{t.auth.signupSubtitle}</p>
      </div>
      <SignupForm
        referral={sp.ref && /^[A-Z0-9]{6,12}$/i.test(sp.ref) ? sp.ref.toUpperCase() : undefined}
        cities={cities}
        labels={{
          gender: t.auth.gender, orientation: t.auth.orientation, orientationNone: t.auth.orientationNone,
          interestedIn: t.auth.interestedIn, interestedInHint: t.auth.interestedInHint, lookingFor: t.auth.lookingFor,
          displayName: t.auth.displayName, birthDate: t.auth.birthDate, email: t.auth.email, phone: t.auth.phone,
          city: t.auth.city, password: t.auth.password, referral: t.auth.referral, terms: t.auth.terms,
          submit: t.auth.submitSignup, checkEmail: t.auth.checkEmail,
        }}
      />
      <p className="text-center text-sm">{t.auth.haveAccount} <Link href="/ingresar" className="font-semibold text-brand-600 underline underline-offset-4 dark:text-brand-300">{t.nav.login}</Link></p>
    </div>
  );
}
