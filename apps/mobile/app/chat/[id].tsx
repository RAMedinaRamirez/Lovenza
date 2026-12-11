import { useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Text, TextInput, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { errorMessage, formatTime } from '@lovenza/utils';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { Button, ErrorText, s } from '@/components/ui';
import { colors } from '@/lib/theme';

type Msg = { id: string; sender_id: string; body: string | null; photo_path: string | null; moderation_status: string; created_at: string };

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const me = session?.user.id;
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [title, setTitle] = useState('Chat');
  const [closed, setClosed] = useState(false);
  const [text, setText] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const list = useRef<FlatList<Msg>>(null);

  const merge = (incoming: Msg[]) => setMsgs((prev) => {
    const map = new Map(prev.map((m) => [m.id, m]));
    for (const m of incoming) map.set(m.id, m);
    return [...map.values()].sort((a, b) => (a.created_at > b.created_at ? 1 : -1));
  });

  useEffect(() => {
    if (!me) return;
    (async () => {
      const [{ data: conv }, { data: other }, { data }] = await Promise.all([
        supabase.from('conversations').select('closed_at').eq('id', id).maybeSingle(),
        supabase.from('conversation_members').select('user_id').eq('conversation_id', id).neq('user_id', me).maybeSingle(),
        supabase.from('messages').select('id, sender_id, body, photo_path, moderation_status, created_at').eq('conversation_id', id).order('created_at').limit(200),
      ]);
      setClosed(!!conv?.closed_at);
      merge((data ?? []) as Msg[]);
      if (other) {
        const { data: p } = await supabase.from('profiles').select('display_name').eq('id', other.user_id).maybeSingle();
        if (p) setTitle(p.display_name);
      }
      supabase.rpc('mark_conversation_read', { p_conversation: id });
    })();
    const ch = supabase.channel(`chat:${id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${id}` },
        (p) => { merge([p.new as Msg]); supabase.rpc('mark_conversation_read', { p_conversation: id }); })
      .subscribe();
    // Respaldo por si Realtime no está disponible.
    const t = setInterval(async () => {
      const { data } = await supabase.from('messages').select('id, sender_id, body, photo_path, moderation_status, created_at').eq('conversation_id', id).order('created_at', { ascending: false }).limit(20);
      merge((data ?? []) as Msg[]);
    }, 10000);
    return () => { supabase.removeChannel(ch); clearInterval(t); };
  }, [id, me]);

  async function send() {
    const body = text.trim();
    if (!body || !me) return;
    setErr(null); setText('');
    const { data, error } = await supabase.from('messages').insert({ conversation_id: id, sender_id: me, body }).select().single();
    if (error) { setErr(errorMessage(error.message)); setText(body); } else merge([data as Msg]);
  }

  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen options={{ title }} />
      <FlatList ref={list} data={msgs} keyExtractor={(m) => m.id} contentContainerStyle={{ padding: 12, gap: 6 }}
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
        renderItem={({ item: m }) => {
          const mine = m.sender_id === me;
          return (
            <View style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '80%', backgroundColor: mine ? colors.ink : '#F1F0EC', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 }}>
              <Text style={{ color: mine ? colors.goldLight : colors.ink, fontSize: 16 }}>
                {m.moderation_status === 'rejected' ? 'Mensaje oculto por moderación' : m.body ?? '📷 Foto (ábrela en la web)'}
              </Text>
              <Text style={{ color: mine ? '#ffffffb0' : colors.muted, fontSize: 11, marginTop: 2 }}>{formatTime(m.created_at)}</Text>
            </View>
          );
        }}
      />
      <ErrorText text={err} />
      {closed ? <Text style={[s.muted, { textAlign: 'center', padding: 12 }]}>Esta conversación está cerrada.</Text> : (
        <View style={[s.row, { padding: 10, gap: 8, borderTopWidth: 1, borderColor: colors.line }]}>
          <TextInput accessibilityLabel="Mensaje" placeholder="Escribe un mensaje" style={[s.input, { flex: 1 }]} value={text} onChangeText={setText} maxLength={2000} multiline />
          <Button title="Enviar" onPress={send} disabled={!text.trim()} />
        </View>
      )}
    </KeyboardAvoidingView>
  );
}
