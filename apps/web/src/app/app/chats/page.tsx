import Link from 'next/link';
import { getMe } from '@/lib/me';
import { signPhotos } from '@/lib/photos';
import { formatDate } from '@lovenza/utils';
import { Avatar } from '@/components/avatar';

export const metadata = { title: 'Chats' };

export default async function ChatsPage() {
  const { supabase, user, isWoman } = await getMe();
  const { data: mine } = await supabase
    .from('conversation_members')
    .select('conversation_id, last_read_at, conversations(id, last_message_at, closed_at, created_at)')
    .eq('user_id', user.id);
  const convIds = (mine ?? []).map((m) => m.conversation_id);
  const { data: others } = convIds.length
    ? await supabase.from('conversation_members').select('conversation_id, user_id').in('conversation_id', convIds).neq('user_id', user.id)
    : { data: [] as { conversation_id: string; user_id: string }[] };
  const otherIds = [...new Set((others ?? []).map((o) => o.user_id))];
  const [{ data: people }, { data: photos }, { data: lasts }] = await Promise.all([
    otherIds.length ? supabase.from('profiles').select('id, display_name').in('id', otherIds) : Promise.resolve({ data: [] as { id: string; display_name: string }[] }),
    otherIds.length ? supabase.from('profile_photos').select('user_id, storage_path').in('user_id', otherIds).eq('is_primary', true).eq('moderation_status', 'approved') : Promise.resolve({ data: [] as { user_id: string; storage_path: string }[] }),
    convIds.length ? supabase.from('messages').select('conversation_id, body, photo_path, sender_id, created_at').in('conversation_id', convIds).order('created_at', { ascending: false }).limit(200) : Promise.resolve({ data: [] as { conversation_id: string; body: string | null; photo_path: string | null; sender_id: string; created_at: string }[] }),
  ]);
  const urls = await signPhotos(supabase, (photos ?? []).map((p) => p.storage_path));
  const nameOf = Object.fromEntries((people ?? []).map((p) => [p.id, p.display_name]));
  const photoOf = Object.fromEntries((photos ?? []).map((p) => [p.user_id, urls[p.storage_path]]));
  const otherOf = Object.fromEntries((others ?? []).map((o) => [o.conversation_id, o.user_id]));
  const lastOf: Record<string, { body: string | null; photo_path: string | null; sender_id: string }> = {};
  for (const m of lasts ?? []) lastOf[m.conversation_id] ??= m;

  const rows = (mine ?? []).map((m) => {
    const c = m.conversations as unknown as { id: string; last_message_at: string | null; closed_at: string | null; created_at: string };
    return { id: m.conversation_id, other: otherOf[m.conversation_id], closed: !!c?.closed_at, at: c?.last_message_at ?? c?.created_at,
      unread: !!c?.last_message_at && (!m.last_read_at || c.last_message_at > m.last_read_at) };
  }).sort((a, b) => (b.at ?? '').localeCompare(a.at ?? ''));

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl">Chats</h1>
      {!rows.length ? (
        <div className="card text-center">
          <p className="font-semibold">Todavía no tienes conversaciones.</p>
          <p className="muted mt-1 text-sm">{isWoman ? 'Cuando aceptes una solicitud se abrirá un chat aquí.' : 'Cuando una persona acepte tu solicitud podrás escribirle aquí.'}</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((r) => {
            const last = lastOf[r.id];
            return (
              <li key={r.id}>
                <Link href={`/app/chats/${r.id}`} className="card flex items-center gap-3 p-4 hover:border-brand-300">
                  <Avatar name={nameOf[r.other] ?? '?'} url={photoOf[r.other]} size={52} />
                  <span className="min-w-0 flex-1">
                    <span className={`block ${r.unread ? 'font-bold' : 'font-semibold'}`}>{nameOf[r.other] ?? 'Perfil no disponible'}</span>
                    <span className="muted block truncate text-sm">
                      {r.closed ? 'Conversación cerrada' : last ? `${last.sender_id === user.id ? 'Tú: ' : ''}${last.body ?? 'Foto'}` : 'Di hola'}
                    </span>
                  </span>
                  <span className="flex flex-col items-end gap-1">
                    {r.at && <span className="muted text-xs">{formatDate(r.at)}</span>}
                    {r.unread && <span className="h-2.5 w-2.5 rounded-full bg-brand-600" aria-label="Sin leer" />}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
