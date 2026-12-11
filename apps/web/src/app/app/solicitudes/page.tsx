import Link from 'next/link';
import { getMe } from '@/lib/me';
import { signPhotos } from '@/lib/photos';
import { formatDate } from '@lovenza/utils';
import { Avatar } from '@/components/avatar';
import { RequestButtons } from './request-buttons';

export const metadata = { title: 'Solicitudes' };

const STATUS: Record<string, string> = { pending: 'Pendiente', accepted: 'Aceptada', rejected: 'Rechazada', cancelled: 'Cancelada', blocked: 'Bloqueada' };

export default async function RequestsPage() {
  const { supabase, user } = await getMe();
  const { data: requests } = await supabase
    .from('contact_requests')
    .select('id, sender_id, recipient_id, message, status, created_at')
    .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`)
    .order('created_at', { ascending: false })
    .limit(100);

  const otherOf = (r: { sender_id: string; recipient_id: string }) => (r.sender_id === user.id ? r.recipient_id : r.sender_id);
  const ids = [...new Set((requests ?? []).map(otherOf))];
  const [{ data: people }, { data: photos }, { data: convs }] = await Promise.all([
    ids.length ? supabase.from('profiles').select('id, display_name').in('id', ids) : Promise.resolve({ data: [] as { id: string; display_name: string }[] }),
    ids.length ? supabase.from('profile_photos').select('user_id, storage_path').in('user_id', ids).eq('is_primary', true).eq('moderation_status', 'approved') : Promise.resolve({ data: [] as { user_id: string; storage_path: string }[] }),
    supabase.from('conversations').select('id, request_id').in('request_id', (requests ?? []).map((r) => r.id).concat('00000000-0000-0000-0000-000000000000')),
  ]);
  const urls = await signPhotos(supabase, (photos ?? []).map((p) => p.storage_path));
  const byId = Object.fromEntries((people ?? []).map((p) => [p.id, p.display_name]));
  const photoOf = Object.fromEntries((photos ?? []).map((p) => [p.user_id, urls[p.storage_path]]));
  const convOf = Object.fromEntries((convs ?? []).map((c) => [c.request_id, c.id]));

  const received = (requests ?? []).filter((r) => r.status === 'pending' && r.recipient_id === user.id);
  const sent = (requests ?? []).filter((r) => r.status === 'pending' && r.sender_id === user.id);
  const rest = (requests ?? []).filter((r) => r.status !== 'pending');

  const card = (r: NonNullable<typeof requests>[number], mode: 'respond' | 'cancel') => {
    const pid = otherOf(r);
    return (
      <div key={r.id} className="card flex flex-col gap-3 sm:flex-row sm:items-center">
        <Link href={`/app/perfil/${pid}`} className="flex flex-1 items-center gap-3">
          <Avatar name={byId[pid] ?? '?'} url={photoOf[pid]} size={56} />
          <span className="min-w-0">
            <span className="block font-display text-xl">{byId[pid] ?? 'Perfil'}</span>
            {r.message && <span className="muted block text-sm italic">“{r.message}”</span>}
            <span className="muted block text-xs uppercase tracking-[0.16em]">{formatDate(r.created_at)}</span>
          </span>
        </Link>
        <RequestButtons requestId={r.id} mode={mode} senderId={pid} />
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-8">
      <div>
        <p className="kicker">Conexiones</p>
        <h1 className="mt-1 font-display text-4xl">Solicitudes</h1>
        <p className="muted mt-1 text-sm">Tú decides quién puede escribirte. El chat se abre solo cuando ambas personas quieren.</p>
      </div>
      {!requests?.length && (
        <div className="card text-center">
          <p className="font-display text-xl">Aún no tienes solicitudes.</p>
          <Link href="/app/explorar" className="btn-primary mt-4">Explorar perfiles</Link>
        </div>
      )}
      {!!received.length && (
        <section className="flex flex-col gap-3" aria-label="Recibidas">
          <h2 className="kicker text-ink-900 dark:text-ink-100">Recibidas ({received.length})</h2>
          {received.map((r) => card(r, 'respond'))}
        </section>
      )}
      {!!sent.length && (
        <section className="flex flex-col gap-3" aria-label="Enviadas">
          <h2 className="kicker text-ink-900 dark:text-ink-100">Enviadas ({sent.length})</h2>
          {sent.map((r) => card(r, 'cancel'))}
        </section>
      )}
      {!!rest.length && (
        <section className="flex flex-col gap-3" aria-label="Historial">
          <h2 className="kicker text-ink-900 dark:text-ink-100">Historial</h2>
          {rest.map((r) => {
            const pid = otherOf(r);
            return (
              <div key={r.id} className="card flex items-center gap-3 p-4">
                <Avatar name={byId[pid] ?? '?'} url={photoOf[pid]} size={44} />
                <span className="flex-1 font-medium">{byId[pid] ?? 'Perfil no disponible'}</span>
                <span className="muted text-xs uppercase tracking-[0.16em]">{r.sender_id === user.id ? 'Enviada · ' : 'Recibida · '}{STATUS[r.status]}</span>
                {convOf[r.id] && r.status === 'accepted' && <Link href={`/app/chats/${convOf[r.id]}`} className="btn-primary">Abrir chat</Link>}
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
