import { getDictionary } from '@/lib/i18n';
import { getCities } from '@/lib/catalog';
import { SignupForm } from '../signup-form';

export const metadata = { title: 'Registro' };

export default async function Page({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const [{ t }, cities, sp] = await Promise.all([getDictionary(), getCities(), searchParams]);
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl">{t.auth.womanTitle}</h1>
      <SignupForm
        gender="woman"
        referral={sp.ref && /^[A-Z0-9]{6,12}$/i.test(sp.ref) ? sp.ref.toUpperCase() : undefined}
        cities={cities}
        labels={{
          displayName: t.auth.displayName, birthDate: t.auth.birthDate, email: t.auth.email, phone: t.auth.phone,
          city: t.auth.city, password: t.auth.password, referral: t.auth.referral, terms: t.auth.terms,
          submit: t.auth.submitSignup, checkEmail: t.auth.checkEmail,
        }}
      />
    </div>
  );
}
