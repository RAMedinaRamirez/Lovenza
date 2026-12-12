import { formatDate, formatTime } from '@lovenza/utils';
import { getMe } from '@/lib/me';

export default async function AdminAudit() {
  const { supabase } = await getMe();
  const [{ data: logs }, { data: mod }] = await Promise.all([
    supabase.from('admin_audit_logs').select('id, actor_id, action, target_type, target_id, details, created_at').order('created_at', { ascending: false }).limit(100),
    supabase.from('moderation_events').select('id, moderator_id, target_type, target_id, action, notes, created_at').order('created_at', { ascending: false }).limit(50),
  ]);
  const ids = [...new Set([...(logs ?? []).map((l) => l.actor_id), ...(mod ?? []).map((m) => m.moderator_id)].filter(Boolean))] as string[];
  const { data: people } = ids.length ? await supabase.from('profiles').select('id, display_name').in('id', ids) : { data: [] };
  const name = (id: string | null) => (people ?? []).find((p) => p.id === id)?.display_name ?? (id ? id.slice(0, 8) : 'sistema');
  const when = (iso: string) => `${formatDate(iso)} ${formatTime(iso)}`;
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl">Auditoría</h1>
      <p className="muted text-sm">Registro inmutable de acciones administrativas. No se puede editar ni borrar.</p>
      <section className="card overflow-x-auto p-4">
        <table className="w-full text-left text-sm">
          <thead className="muted text-xs"><tr><th className="py-1 pr-3">Fecha</th><th className="pr-3">Quién</th><th className="pr-3">Acción</th><th className="pr-3">Objetivo</th><th>Detalle</th></tr></thead>
          <tbody>
            {(logs ?? []).map((l) => (
              <tr key={l.id} className="border-t border-ink-100 align-top dark:border-ink-800">
                <td className="whitespace-nowrap py-1.5 pr-3">{when(l.created_at)}</td>
                <td className="pr-3">{name(l.actor_id)}</td>
                <td className="pr-3"><code>{l.action}</code></td>
                <td className="pr-3">{l.target_type} {l.target_id?.slice(0, 8)}</td>
                <td className="max-w-md truncate font-mono text-xs">{JSON.stringify(l.details)}</td>
              </tr>
            ))}
            {!logs?.length && <tr><td colSpan={5} className="muted py-2">Sin registros.</td></tr>}
          </tbody>
        </table>
      </section>
      <section className="card p-4">
        <h2 className="mb-2 font-semibold">Moderación reciente</h2>
        <ul className="flex flex-col gap-1 text-sm">
          {(mod ?? []).map((m) => <li key={m.id}>{when(m.created_at)} · {name(m.moderator_id)} · {m.target_type} {m.action}{m.notes ? ` · ${m.notes}` : ''}</li>)}
          {!mod?.length && <li className="muted">Sin eventos.</li>}
        </ul>
      </section>
    </div>
  );
}
