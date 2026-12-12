import { eventCategoryLabel, formatDate } from '@lovenza/utils';
import { getMe } from '@/lib/me';
import { RpcButton } from '../rpc-button';

type Row = { id: string; title: string; description: string | null; category: string; venue: string; starts_at: string; capacity: number | null; status: string; created_at: string; profiles: { display_name: string } | null; cities: { name: string } | null };

export default async function AdminEvents() {
  const { supabase } = await getMe();
  const sel = 'id, title, description, category, venue, starts_at, capacity, status, created_at, profiles!events_creator_id_fkey(display_name), cities(name)';
  const [{ data: pending }, { data: upcoming }] = await Promise.all([
    supabase.from('events').select(sel).eq('status', 'pending').order('created_at').limit(50),
    supabase.from('events').select(sel).eq('status', 'published').gt('starts_at', new Date().toISOString()).order('starts_at').limit(50),
  ]);
  const card = (e: Row, actions: React.ReactNode) => (
    <li key={e.id} className="card flex flex-col gap-2">
      <p className="kicker">{eventCategoryLabel(e.category)} · {e.cities?.name}</p>
      <h3 className="font-display text-xl">{e.title}</h3>
      <p className="muted text-sm">{formatDate(e.starts_at)} · {e.venue}{e.capacity ? ` · cupo ${e.capacity}` : ''} · organiza {e.profiles?.display_name}</p>
      {e.description && <p className="text-sm">{e.description}</p>}
      <div className="flex gap-2">{actions}</div>
    </li>
  );
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl">Eventos y planes</h1>
      <p className="muted text-sm">Publica solo encuentros sociales gratuitos en lugares públicos. Rechaza cualquier plan con precios, anuncios, servicios, direcciones privadas o datos de contacto.</p>
      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Por revisar ({pending?.length ?? 0})</h2>
        {!pending?.length && <p className="muted text-sm">No hay planes pendientes.</p>}
        <ul className="grid gap-3 lg:grid-cols-2">
          {((pending ?? []) as unknown as Row[]).map((e) => card(e, <>
            <RpcButton fn="admin_moderate_event" args={{ p_event: e.id, p_status: 'published' }} className="btn-primary flex-1">Publicar</RpcButton>
            <RpcButton fn="admin_moderate_event" args={{ p_event: e.id, p_status: 'rejected' }} notes className="btn-secondary flex-1">Rechazar</RpcButton>
          </>))}
        </ul>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Publicados próximos</h2>
        <ul className="grid gap-3 lg:grid-cols-2">
          {((upcoming ?? []) as unknown as Row[]).map((e) => card(e,
            <RpcButton fn="admin_moderate_event" args={{ p_event: e.id, p_status: 'cancelled' }} notes confirm="¿Retirar este plan?" className="btn-secondary">Retirar</RpcButton>,
          ))}
        </ul>
      </section>
    </div>
  );
}
