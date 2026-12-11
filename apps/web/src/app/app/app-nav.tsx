'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconChat, IconHeart, IconInbox, IconMap, IconPulse, IconSettings, IconStar, IconUser } from '@/components/icons';

type Item = { href: string; label: string; icon: React.ReactNode; badge?: number };

export function AppNav({ isWoman, pendingRequests, unread }: { isWoman: boolean; pendingRequests: number; unread: number }) {
  const path = usePathname();
  const items: Item[] = isWoman
    ? [
        { href: '/app/panel', label: 'Mi panel', icon: <IconPulse /> },
        { href: '/app/solicitudes', label: 'Solicitudes', icon: <IconInbox />, badge: pendingRequests },
        { href: '/app/chats', label: 'Chats', icon: <IconChat />, badge: unread },
        { href: '/app/creditos', label: 'Créditos', icon: <IconStar /> },
        { href: '/app/mi-perfil', label: 'Mi perfil', icon: <IconUser /> },
      ]
    : [
        { href: '/app/explorar', label: 'Explorar', icon: <IconMap /> },
        { href: '/app/solicitudes', label: 'Solicitudes', icon: <IconInbox /> },
        { href: '/app/chats', label: 'Chats', icon: <IconChat />, badge: unread },
        { href: '/app/favoritos', label: 'Favoritos', icon: <IconHeart /> },
        { href: '/app/mi-perfil', label: 'Perfil', icon: <IconUser /> },
      ];
  const extra: Item[] = [
    ...(isWoman ? [{ href: '/app/favoritos', label: 'Favoritos', icon: <IconHeart /> }] : []),
    { href: '/app/ajustes', label: 'Ajustes', icon: <IconSettings /> },
  ];
  const isActive = (href: string) => path === href || path.startsWith(`${href}/`);

  const link = (i: Item, mobile: boolean) => (
    <Link
      key={i.href}
      href={i.href}
      aria-current={isActive(i.href) ? 'page' : undefined}
      className={mobile
        ? `relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] ${isActive(i.href) ? 'font-semibold text-brand-600 dark:text-brand-300' : 'muted'}`
        : `relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm ${isActive(i.href) ? 'bg-brand-50 font-semibold text-brand-700 dark:bg-brand-900 dark:text-brand-100' : 'text-ink-700 hover:bg-ink-50 dark:text-ink-100 dark:hover:bg-ink-800'}`}
    >
      {i.icon}
      <span>{i.label}</span>
      {!!i.badge && (
        <span className={`${mobile ? 'absolute right-[calc(50%-22px)] top-1.5' : 'ml-auto'} min-w-5 rounded-full bg-brand-600 px-1.5 text-center text-[11px] font-bold leading-5 text-white`}>
          {i.badge > 9 ? '9+' : i.badge}
        </span>
      )}
    </Link>
  );

  return (
    <>
      <nav aria-label="Aplicación" className="hidden w-60 shrink-0 flex-col gap-1 md:flex">
        {items.map((i) => link(i, false))}
        <div className="my-2 border-t border-ink-100 dark:border-ink-800" />
        {extra.map((i) => link(i, false))}
      </nav>
      <nav aria-label="Aplicación" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-ink-100 bg-white pb-[env(safe-area-inset-bottom)] dark:border-ink-800 dark:bg-ink-900 md:hidden">
        {items.map((i) => link(i, true))}
      </nav>
    </>
  );
}
