import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { errorMessage, formatDate } from '@lovenza/utils';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { Button, Empty, ErrorText, s } from '@/components/ui';
import { colors } from '@/lib/theme';

type Req = { id: string; sender_id: string; recipient_id: string; message: string | null; status: string; created_at: string };
const STATUS: Record<string, string> = { pending: 'Pendiente', accepted: 'Aceptada', rejected: 'Rechazada', cancelled: 'Cancelada', blocked: 'Bloqueada' };

export default function Requests() {
  const { session } = useAuth();
  const uid = session?.user.id;
  const [rows, setRows] = useState<Req[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    const { data } = await supabase.from('contact_requests').select('id, sender_id, recipient_id, message, status, created_at')
      .or(`sender_id.eq.${session.user.id},recipient_id.eq.${session.user.id}`).order('created_at', { ascending: false }).limit(100);
    const list = (data ?? []) as Req[];
    const ids = list.map((r) => (r.sender_id === session.user.id ? r.recipient_id : r.sender_id));
    const { data: ppl } = ids.length ? await supabase.from('profiles').select('id, display_name').in('id', ids) : { data: [] };
    setNames(Object.fromEntries((ppl ?? []).map((p) => [p.id, p.display_name])));
    setRows(list); setLoading(false);
  }, [session]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function act(fn: string, args: Record<string, unknown>) {
    setErr(null);
    const { data, error } = await supabase.rpc(fn, args);
    if (error) { setErr(errorMessage(error.message)); return; }
    if (fn === 'respond_contact_request' && data) router.push(`/chat/${data}`); else load();
  }

  return (
    <FlatList style={s.screen} data={rows} keyExtractor={(r) => r.id} contentContainerStyle={{ padding: 16, gap: 10 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.brand} />}
      ListHeaderComponent={<ErrorText text={err} />}
      ListEmptyComponent={!loading ? <Empty text="Aún no tienes solicitudes." /> : undefined}
      renderItem={({ item: r }) => {
        const received = r.recipient_id === uid;
        const other = received ? r.sender_id : r.recipient_id;
        return (
          <View style={[s.card, { gap: 6 }]}>
            <Text style={{ fontWeight: '700', fontSize: 16 }}>{names[other] ?? 'Perfil'}</Text>
            <Text style={s.muted}>{received ? 'Recibida' : 'Enviada'} · {STATUS[r.status] ?? r.status} · {formatDate(r.created_at)}</Text>
            {!!r.message && <Text>“{r.message}”</Text>}
            {r.status === 'pending' && received && (
              <View style={[s.row, { gap: 8 }]}>
                <Button title="Aceptar" onPress={() => act('respond_contact_request', { p_request_id: r.id, p_accept: true })} style={{ flex: 1 }} />
                <Button kind="secondary" title="Rechazar" onPress={() => act('respond_contact_request', { p_request_id: r.id, p_accept: false })} style={{ flex: 1 }} />
              </View>
            )}
            {r.status === 'pending' && !received && <Button kind="secondary" title="Cancelar" onPress={() => act('cancel_contact_request', { p_request_id: r.id })} />}
          </View>
        );
      }}
    />
  );
}
