import Link from 'next/link';
import { getMe } from '@/lib/me';
import { getBrand } from '@/lib/settings';
import { Logo } from '@/components/logo';
import { ThemeToggle } from '@/components/theme-toggle';
import { IconSettings } from '@/components/icons';
import { AppNav } from './app-nav';

export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [{ supabase, user, isWoman, isStaff }, brand] = await Promise.all([getMe(), getBrand()]);
  const [{ count: pending }, { data: members }] = await Promise.all([
    supabase.from('contact_requests').select('id', { count: 'exact', head: true }).eq('recipient_id', user.id).eq('status', 'pending'),
    supabase.from('conversation_members').select('conversation_id, last_read_at, conversations(last_message_at, closed_at)').eq('user_id', user.id),
  ]);
  const unread = (members ?? []).filter((m) => {
    const c = m.conversations as unknown as { last_message_at: string | null; closed_at: string | null } | null;
    return c?.last_message_at && !c.closed_at && (!m.last_read_at || c.last_message_at > m.last_read_at);
  }).length;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-ink-100 bg-white/90 backdrop-blur dark:border-ink-800 dark:bg-ink-900/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-2 sm:px-6">
          <Logo name={brand.name} logoUrl={brand.logo_url} href="/app" />
          <div className="flex items-center gap-1">
            {isStaff && <Link href="/admin" className="btn-secondary h-9 px-3 text-sm">Administración</Link>}
            <ThemeToggle />
            <Link href="/app/ajustes" className="btn-ghost h-11 w-11 px-0" aria-label="Ajustes"><IconSettings /></Link>
          </div>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-6xl flex-1 gap-8 px-4 pb-24 pt-4 sm:px-6 md:pb-10">
        <AppNav isWoman={isWoman} pendingRequests={pending ?? 0} unread={unread} />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
