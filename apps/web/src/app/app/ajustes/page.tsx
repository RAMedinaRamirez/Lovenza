import { getMe } from '@/lib/me';
import { getLocale } from '@/lib/i18n';
import { signOut } from '@/app/(auth)/actions';
import { LanguageSwitcher } from '@/components/language-switcher';
import { InstallPrompt } from '@/components/install-prompt';
import { PhoneVerification, PrivacySettings, DeleteAccount } from './settings-client';

export const metadata = { title: 'Ajustes' };

export default async function SettingsPage() {
  const [{ user, profile, isWoman, phoneVerified }, locale] = await Promise.all([getMe(), getLocale()]);
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="font-display text-3xl">Ajustes</h1>
      <InstallPrompt />
      <section id="telefono" className="card flex flex-col gap-3">
        <h2 className="font-semibold">Teléfono</h2>
        {phoneVerified
          ? <p className="text-sm">Verificado: {user.phone ? `+${user.phone}`.replace('++', '+') : 'sí'}</p>
          : <PhoneVerification required={!isWoman} />}
      </section>
      {isWoman && (
        <section className="card flex flex-col gap-3">
          <h2 className="font-semibold">Privacidad</h2>
          <PrivacySettings profileId={profile.id} initial={profile.accepts_requests_from} />
        </section>
      )}
      <section className="card flex items-center justify-between gap-3">
        <h2 className="font-semibold">Idioma</h2>
        <LanguageSwitcher current={locale} />
      </section>
      <section className="card flex flex-col gap-3">
        <h2 className="font-semibold">Cuenta</h2>
        <p className="muted text-sm">{user.email}</p>
        <form action={signOut}><button type="submit" className="btn-secondary">Cerrar sesión</button></form>
        <DeleteAccount />
      </section>
    </div>
  );
}
