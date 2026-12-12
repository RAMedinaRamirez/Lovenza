import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getMe } from '@/lib/me';
import { getBrand } from '@/lib/settings';
import { Logo } from '@/components/logo';
import { ThemeToggle } from '@/components/theme-toggle';
import { AdminNav } from './admin-nav';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Administración', robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [{ supabase, user, isStaff }, brand] = await Promise.all([getMe(), getBrand()]);
  if (!isStaff) redirect('/app');
  const { data: roles } = await supabase.from('user_roles').select('role').eq('user_id', user.id);
  const roleNames = (roles ?? []).map((r) => r.role as string);
  const isAdmin = roleNames.some((r) => r === 'admin' || r === 'superadmin');

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-ink-100 bg-white/90 backdrop-blur dark:border-ink-800 dark:bg-ink-900/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2 sm:px-6">
          <div className="flex items-center gap-3">
            <Logo name={brand.name} logoUrl={brand.logo_url} href="/admin" />
            <span className="chip">Administración · {roleNames.join(', ')}</span>
          </div>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Link href="/app" className="btn-ghost">Volver a la app</Link>
          </div>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 pb-10 pt-4 sm:px-6 md:flex-row md:gap-8">
        <AdminNav isAdmin={isAdmin} />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
