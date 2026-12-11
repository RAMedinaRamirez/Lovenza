import Link from 'next/link';
import { getDictionary } from '@/lib/i18n';

export const metadata = { title: 'Crear cuenta' };

export default async function ChooseSignup() {
  const { t } = await getDictionary();
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl">{t.auth.chooseTitle}</h1>
        <p className="muted mt-1">{t.auth.chooseSubtitle}</p>
      </div>
      <Link href="/registro/mujer" className="card flex flex-col gap-2 transition hover:border-brand-300">
        <span className="text-lg font-semibold text-brand-600">{t.auth.womanCard}</span>
        <span className="muted text-sm">{t.auth.womanCardText}</span>
      </Link>
      <Link href="/registro/hombre" className="card flex flex-col gap-2 transition hover:border-brand-300">
        <span className="text-lg font-semibold">{t.auth.manCard}</span>
        <span className="muted text-sm">{t.auth.manCardText}</span>
      </Link>
      <p className="text-center text-sm">{t.auth.haveAccount} <Link href="/ingresar" className="font-semibold text-brand-600">{t.nav.login}</Link></p>
    </div>
  );
}
