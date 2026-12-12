import Link from 'next/link';
import { formatDate } from '@lovenza/utils';
import { getMe } from '@/lib/me';
import { RpcButton } from '../rpc-button';

const REASONS: Record<string, string> = {
  spam: 'Spam', harassment: 'Acoso', threat: 'Amenaza', fake_profile: 'Perfil falso', underage: 'Posible menor de edad',
  inappropriate_content: 'Contenido inapropiado', scam: 'Estafa', other: 'Otro',
};

export default async function AdminReports({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {
  const sp = await searchParams;
  const closed = sp.ver === 'cerrados';
  const { supabase } = await getMe();
  const { data } = await supabase.from('reports')
    .select('id, reason, details, status, created_at, resolution_notes, target_user_id, message_id, reporter:profiles!reports_reporter_id_fkey(display_name), target:profiles!reports_target_user_id_fkey(display_name, status), messages(body)')
    .in('status', closed ? ['resolved', 'dismissed'] : ['open', 'reviewing'])
    .order('created_at', { ascending: !closed }).limit(50);
  const rows = data ?? [];
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-3xl">Reportes</h1>
      <div className="flex gap-2">
        <Link href="/admin/reportes" className={`chip ${!closed ? 'chip-active' : ''}`}>Abiertos</Link>
        <Link href="/admin/reportes?ver=cerrados" className={`chip ${closed ? 'chip-active' : ''}`}>Cerrados</Link>
      </div>
      {!rows.length && <p className="muted">No hay reportes {closed ? 'cerrados' : 'abiertos'}.</p>}
      <ul className="flex flex-col gap-3">
        {rows.map((r) => {
          const reporter = r.reporter as unknown as { display_name: string } | null;
          const target = r.target as unknown as { display_name: string; status: string } | null;
          const msg = r.messages as unknown as { body: string | null } | null;
          const urgent = r.reason === 'underage' || r.reason === 'threat';
          return (
            <li key={r.id} className={`card flex flex-col gap-2 p-4 ${urgent && !closed ? 'ring-2 ring-brand-300' : ''}`}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="chip">{REASONS[r.reason] ?? r.reason}</span>
                <span className="text-sm"><b>{reporter?.display_name}</b> reportó a <b>{target?.display_name}</b> ({target?.status})</span>
                <span className="muted ml-auto text-sm">{formatDate(r.created_at)} · {r.status}</span>
              </div>
              {r.details && <p className="text-sm">{r.details}</p>}
              {msg?.body && <blockquote className="rounded-sm bg-ink-50 px-3 py-2 text-sm dark:bg-ink-800">Mensaje reportado: “{msg.body}”</blockquote>}
              {r.resolution_notes && <p className="muted text-sm">Nota: {r.resolution_notes}</p>}
              {!closed && (
                <div className="flex flex-wrap gap-2">
                  {r.status === 'open' && <RpcButton fn="admin_resolve_report" args={{ p_report_id: r.id, p_status: 'reviewing' }}>Marcar en revisión</RpcButton>}
                  <RpcButton fn="admin_resolve_report" args={{ p_report_id: r.id, p_status: 'resolved' }} notes className="btn-primary">Resolver</RpcButton>
                  <RpcButton fn="admin_resolve_report" args={{ p_report_id: r.id, p_status: 'dismissed' }} notes>Descartar</RpcButton>
                  {r.message_id && <RpcButton fn="admin_moderate_message" args={{ p_message_id: r.message_id, p_status: 'rejected' }} confirm="¿Ocultar este mensaje?">Ocultar mensaje</RpcButton>}
                  {target?.status === 'approved' && <RpcButton fn="admin_set_profile_status" args={{ p_user: r.target_user_id, p_status: 'suspended' }} notes confirm="¿Suspender a la persona reportada?" className="btn-ghost text-brand-700">Suspender reportado</RpcButton>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
