'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function AdminNav({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  const items = [
    { href: '/admin', label: 'Resumen' },
    { href: '/admin/perfiles', label: 'Perfiles' },
    { href: '/admin/fotos', label: 'Fotos' },
    { href: '/admin/selfies', label: 'Selfies' },
    { href: '/admin/eventos', label: 'Eventos' },
    { href: '/admin/reportes', label: 'Reportes' },
    { href: '/admin/creditos', label: 'Créditos y referidos' },
    ...(isAdmin ? [
      { href: '/admin/configuracion', label: 'Configuración' },
      { href: '/admin/auditoria', label: 'Auditoría' },
    ] : []),
  ];
  const active = (h: string) => (h === '/admin' ? path === h : path === h || path.startsWith(`${h}/`));
  return (
    <nav aria-label="Administración" className="flex gap-1 overflow-x-auto md:w-52 md:shrink-0 md:flex-col">
      {items.map((i) => (
        <Link key={i.href} href={i.href} aria-current={active(i.href) ? 'page' : undefined}
          className={`whitespace-nowrap rounded-sm px-3 py-2.5 text-sm ${active(i.href) ? 'bg-ink-900 font-semibold text-brand-300 dark:bg-brand-500 dark:text-ink-900' : 'text-ink-700 hover:bg-ink-50 dark:text-ink-100 dark:hover:bg-ink-800'}`}>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
