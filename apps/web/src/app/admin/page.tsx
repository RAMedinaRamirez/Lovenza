import Link from 'next/link';
import { genderLabel } from '@lovenza/utils';
import { getMe } from '@/lib/me';

type Stats = {
  users_total: number; approved: number; pending_review: number; by_gender: Record<string, number>;
  active_24h: number; new_7d: number; requests_7d: number; open_conversations: number; open_reports: number;
  photos_pending: number; selfies_pending: number; events_pending: number; events_upcoming: number; by_city: Record<string, number>; by_country: Record<string, number>;
};

export default async function AdminHome() {
  const { supabase } = await getMe();
  const { data, error } = await supabase.rpc('admin_dashboard_stats');
  const s = data as Stats | null;
  if (error || !s) return <p className="muted">No se pudieron cargar las estadísticas.</p>;

  const todo = [
    { n: s.pending_review, label: 'perfiles por revisar', href: '/admin/perfiles' },
    { n: s.photos_pending, label: 'fotos por moderar', href: '/admin/fotos' },
    { n: s.selfies_pending, label: 'selfies por verificar', href: '/admin/selfies' },
    { n: s.events_pending, label: 'planes por revisar', href: '/admin/eventos' },
    { n: s.open_reports, label: 'reportes abiertos', href: '/admin/reportes' },
  ];
  const cards = [
    ['Usuarios (sin demo)', s.users_total], ['Perfiles aprobados', s.approved],
    ['Activos 24 h', s.active_24h], ['Nuevos 7 días', s.new_7d], ['Solicitudes 7 días', s.requests_7d],
    ['Conversaciones abiertas', s.open_conversations], ['Planes próximos', s.events_upcoming],
  ] as const;
  const cities = Object.entries(s.by_city ?? {}).sort((a, b) => b[1] - a[1]);
  const genders = Object.entries(s.by_gender ?? {}).sort((a, b) => b[1] - a[1]);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl">Resumen</h1>
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {todo.map((t) => (
          <Link key={t.href} href={t.href} className={`card p-4 ${t.n ? 'border-brand-500' : ''}`}>
            <div className="font-display text-4xl">{t.n}</div>
            <div className="muted text-sm">{t.label}</div>
          </Link>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(([label, n]) => (
          <div key={label} className="card p-4"><div className="font-display text-3xl">{n}</div><div className="muted text-sm">{label}</div></div>
        ))}
      </div>
      <section className="card p-4">
        <h2 className="mb-2 font-semibold">Usuarios por identidad</h2>
        {genders.length ? (
          <ul className="flex flex-col gap-1 text-sm">
            {genders.map(([g, n]) => <li key={g} className="flex justify-between"><span>{genderLabel(g) || g}</span><span className="font-semibold">{n}</span></li>)}
          </ul>
        ) : <p className="muted text-sm">Aún no hay usuarios reales (los perfiles demo no cuentan).</p>}
      </section>
      <section className="card p-4">
        <h2 className="mb-2 font-semibold">Usuarios por ciudad</h2>
        {cities.length ? (
          <ul className="flex flex-col gap-1 text-sm">
            {cities.map(([c, n]) => <li key={c} className="flex justify-between"><span>{c}</span><span className="font-semibold">{n}</span></li>)}
          </ul>
        ) : <p className="muted text-sm">Aún no hay usuarios reales (los perfiles demo no cuentan).</p>}
      </section>
    </div>
  );
}
