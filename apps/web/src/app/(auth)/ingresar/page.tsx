import Link from 'next/link';
import { getDictionary } from '@/lib/i18n';
import { Alert } from '@/components/form-bits';
import { LoginForm } from './login-form';

export const metadata = { title: 'Iniciar sesión' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const [{ t }, sp] = await Promise.all([getDictionary(), searchParams]);
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl">{t.auth.loginTitle}</h1>
        <p className="muted mt-1">{t.auth.loginSubtitle}</p>
      </div>
      {sp.error === 'link' && <Alert>El enlace no es válido o ya caducó.</Alert>}
      {sp.error === 'profile' && <Alert>Ingresaste, pero tu cuenta no tiene perfil en la base de datos (código: profile).</Alert>}
      {sp.error === 'session' && <Alert>Ingresaste, pero el servidor no pudo leer tu sesión (código: session).</Alert>}
      <LoginForm next={sp.next} labels={{ email: t.auth.email, password: t.auth.password, submit: t.auth.submitLogin, forgot: t.auth.forgot }} />
      <Alert kind="info">{t.auth.demoHint}</Alert>
      <p className="text-center text-sm">{t.auth.noAccount} <Link href="/registro" className="font-semibold text-brand-600">{t.nav.signup}</Link></p>
    </div>
  );
}
