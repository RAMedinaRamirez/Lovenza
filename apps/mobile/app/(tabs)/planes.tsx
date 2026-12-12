import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import type { EventRow } from '@lovenza/types';
import { errorMessage, EVENT_CATEGORIES, eventCategoryLabel } from '@lovenza/utils';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { Button, Empty, ErrorText, s } from '@/components/ui';
import { colors, serif } from '@/lib/theme';

const fmt = (iso: string) => new Date(iso).toLocaleString('es-CO', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'America/Bogota' });

/** Planes y eventos de la ciudad: encuentros gratuitos en lugares públicos (proponerlos se hace en la web). */
export default function Plans() {
  const { me } = useAuth();
  const [rows, setRows] = useState<EventRow[]>([]);
  const [cat, setCat] = useState<string | null>(null);
  const [mine, setMine] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setErr(null);
    const city = mine ? null : me?.city_id ?? null;
    const { data, error } = await supabase.rpc('list_events', { p_city_id: city, p_only_mine: mine });
    setLoading(false);
    if (error) setErr(errorMessage(error.message)); else setRows((data ?? []) as EventRow[]);
  }, [me, mine]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function act(fn: 'join_event' | 'leave_event', id: string) {
    const { error } = await supabase.rpc(fn, { p_event: id });
    if (error) Alert.alert('Planes', errorMessage(error.message)); else load();
  }

  const shown = rows.filter((r) => !cat || r.category === cat);
  return (
    <FlatList style={s.screen} data={shown} keyExtractor={(r) => r.id} contentContainerStyle={{ padding: 16, gap: 12 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.gold} />}
      ListHeaderComponent={
        <View style={{ gap: 10 }}>
          <Text style={s.kicker}>En tu ciudad</Text>
          <Text style={s.muted}>Encuentros gratuitos en lugares públicos. Cada plan pasa revisión del equipo.</Text>
          <View style={[s.row, { gap: 8 }]}>
            <Button kind={mine ? 'secondary' : 'primary'} title="Próximos" onPress={() => setMine(false)} style={{ flex: 1, minHeight: 40 }} />
            <Button kind={mine ? 'primary' : 'secondary'} title="Mis planes" onPress={() => setMine(true)} style={{ flex: 1, minHeight: 40 }} />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {[{ value: null, label: 'Todos' }, ...EVENT_CATEGORIES].map((c) => (
              <Pressable key={c.label} onPress={() => setCat(c.value)} style={[s.chip, cat === c.value && s.chipActive]} accessibilityRole="button">
                <Text style={{ color: cat === c.value ? colors.goldLight : colors.ink }}>{c.label}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <ErrorText text={err} />
        </View>
      }
      ListEmptyComponent={!loading ? <Empty text={mine ? 'Aún no te has apuntado a ningún plan.' : 'No hay planes próximos en tu ciudad.'} /> : undefined}
      renderItem={({ item: e }) => {
        const full = e.capacity != null && e.attendee_count >= e.capacity;
        return (
          <View style={[s.card, { gap: 6, borderLeftWidth: 3, borderLeftColor: colors.gold }]}>
            <Text style={s.kicker}>{eventCategoryLabel(e.category)} · {fmt(e.starts_at)}</Text>
            <Text style={{ fontFamily: serif, fontSize: 22, color: colors.ink }}>{e.title}</Text>
            <Text style={s.muted}>{e.venue}</Text>
            {!!e.description && <Text>{e.description}</Text>}
            <Text style={[s.muted, { fontSize: 12 }]}>Organiza {e.creator_name} · {e.attendee_count}{e.capacity ? ` de ${e.capacity}` : ''} van</Text>
            {e.is_mine ? <Text style={s.kicker}>{e.status === 'pending' ? 'En revisión' : 'Organizas este plan'}</Text>
              : e.going ? <Button kind="secondary" title="Ya no voy" onPress={() => act('leave_event', e.id)} />
              : <Button title={full ? 'Sin cupos' : 'Me apunto'} disabled={full} onPress={() => act('join_event', e.id)} />}
          </View>
        );
      }}
    />
  );
}
