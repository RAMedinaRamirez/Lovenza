import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { Avatar, Empty, s } from '@/components/ui';
import { colors } from '@/lib/theme';

type Row = { id: string; name: string; last: string; unread: boolean; closed: boolean };

export default function Chats() {
  const { session } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    const me = session.user.id;
    const { data: mine } = await supabase.from('conversation_members').select('conversation_id, last_read_at, conversations(last_message_at, closed_at)').eq('user_id', me);
    const ids = (mine ?? []).map((m) => m.conversation_id);
    if (!ids.length) { setRows([]); setLoading(false); return; }
    const [{ data: others }, { data: msgs }] = await Promise.all([
      supabase.from('conversation_members').select('conversation_id, user_id').in('conversation_id', ids).neq('user_id', me),
      supabase.from('messages').select('conversation_id, body, photo_path, created_at').in('conversation_id', ids).order('created_at', { ascending: false }).limit(200),
    ]);
    const otherIds = (others ?? []).map((o) => o.user_id);
    const { data: ppl } = otherIds.length ? await supabase.from('profiles').select('id, display_name').in('id', otherIds) : { data: [] };
    const out = (mine ?? []).map((m) => {
      const c = m.conversations as unknown as { last_message_at: string | null; closed_at: string | null } | null;
      const oid = (others ?? []).find((o) => o.conversation_id === m.conversation_id)?.user_id;
      const last = (msgs ?? []).find((x) => x.conversation_id === m.conversation_id);
      return {
        id: m.conversation_id,
        name: (ppl ?? []).find((p) => p.id === oid)?.display_name ?? 'Conversación',
        last: last ? (last.body ?? 'Foto') : 'Sin mensajes todavía',
        unread: !!(c?.last_message_at && (!m.last_read_at || c.last_message_at > m.last_read_at)),
        closed: !!c?.closed_at,
        at: c?.last_message_at ?? '',
      };
    }).sort((a, b) => (b.at > a.at ? 1 : -1));
    setRows(out); setLoading(false);
  }, [session]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <FlatList style={s.screen} data={rows} keyExtractor={(r) => r.id} contentContainerStyle={{ padding: 16, gap: 10 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.brand} />}
      ListEmptyComponent={!loading ? <Empty text="Cuando una solicitud sea aceptada, el chat aparecerá aquí." /> : undefined}
      renderItem={({ item: r }) => (
        <Pressable onPress={() => router.push(`/chat/${r.id}`)} style={[s.card, s.row]} accessibilityRole="button">
          <Avatar name={r.name} size={48} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: r.unread ? '800' : '600', fontSize: 16 }}>{r.name}{r.closed ? ' · cerrado' : ''}</Text>
            <Text numberOfLines={1} style={s.muted}>{r.last}</Text>
          </View>
          {r.unread && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.brand }} />}
        </Pressable>
      )}
    />
  );
}
