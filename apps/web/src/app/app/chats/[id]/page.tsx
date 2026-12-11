import { notFound } from 'next/navigation';
import { getMe } from '@/lib/me';
import { signPhotos } from '@/lib/photos';
import { ChatRoom } from './chat-room';

export const metadata = { title: 'Chat' };

export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase, user, isWoman } = await getMe();
  const { data: conv } = await supabase.from('conversations').select('id, closed_at').eq('id', id).maybeSingle();
  if (!conv) notFound();
  const { data: other } = await supabase.from('conversation_members').select('user_id').eq('conversation_id', id).neq('user_id', user.id).maybeSingle();
  const otherId = other?.user_id as string | undefined;
  const [{ data: person }, { data: photo }, { data: messages }, { data: incomingShare }, { data: outgoingShare }] = await Promise.all([
    otherId ? supabase.from('profiles').select('id, display_name').eq('id', otherId).maybeSingle() : Promise.resolve({ data: null }),
    otherId ? supabase.from('profile_photos').select('storage_path').eq('user_id', otherId).eq('is_primary', true).eq('moderation_status', 'approved').maybeSingle() : Promise.resolve({ data: null }),
    supabase.from('messages').select('id, sender_id, body, photo_path, moderation_status, created_at').eq('conversation_id', id).order('created_at', { ascending: true }).limit(200),
    otherId ? supabase.from('location_shares').select('id, expires_at').eq('owner_id', otherId).eq('viewer_id', user.id).is('revoked_at', null).gt('expires_at', new Date().toISOString()).maybeSingle() : Promise.resolve({ data: null }),
    otherId ? supabase.from('location_shares').select('id, expires_at').eq('owner_id', user.id).eq('viewer_id', otherId).is('revoked_at', null).gt('expires_at', new Date().toISOString()).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const urls = await signPhotos(supabase, [photo?.storage_path]);
  await supabase.rpc('mark_conversation_read', { p_conversation: id });

  return (
    <ChatRoom
      conversationId={id}
      me={user.id}
      isWoman={isWoman}
      closed={!!conv.closed_at}
      other={{ id: otherId ?? '', name: (person?.display_name as string | undefined) ?? 'Perfil no disponible', photoUrl: photo?.storage_path ? urls[photo.storage_path] : undefined }}
      initialMessages={messages ?? []}
      incomingShare={incomingShare ?? null}
      outgoingShare={outgoingShare ?? null}
    />
  );
}
