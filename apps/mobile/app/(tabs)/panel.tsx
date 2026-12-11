import { useCallback, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as Location from 'expo-location';
import { errorMessage } from '@lovenza/utils';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { availabilityColor, availabilityLabel, Button, ErrorText, s } from '@/components/ui';

type Avail = { status: string; visible_in_search: boolean; public_cell: string | null };

export default function Panel() {
  const { session, me } = useAuth();
  const [a, setA] = useState<Avail | null>(null);
  const [pending, setPending] = useState(0);
  const [balance, setBalance] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!session) return;
    const uid = session.user.id;
    const [{ data }, { count }, { data: w }] = await Promise.all([
      supabase.from('availability').select('status, visible_in_search, public_cell').eq('user_id', uid).single(),
      supabase.from('contact_requests').select('id', { count: 'exact', head: true }).eq('recipient_id', uid).eq('status', 'pending'),
      supabase.from('credit_wallets').select('balance').eq('user_id', uid).maybeSingle(),
    ]);
    setA(data as Avail); setPending(count ?? 0); setBalance(w?.balance ?? 0);
  }, [session]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function setStatus(status: 'available_now' | 'available_soon' | 'unavailable' | 'hidden') {
    setBusy(true); setErr(null); setOk(null);
    if (status === 'available_now' || status === 'available_soon') {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status === 'granted') {
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const { error } = await supabase.rpc('update_my_location', { p_lat: pos.coords.latitude, p_lng: pos.coords.longitude, p_accuracy_m: Math.round(pos.coords.accuracy ?? 100) });
        if (error && !/rate_limited/.test(error.message)) { setErr(errorMessage(error.message)); setBusy(false); return; }
      }
    }
    const { error } = await supabase.rpc('set_availability', { p_status: status });
    setBusy(false);
    if (error) setErr(errorMessage(error.message)); else { setOk('Listo, cambios guardados.'); load(); }
  }

  const approved = me?.status === 'approved';
  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad}>
      <Text style={s.h1}>Hola, {me?.display_name}</Text>
      {!approved && <Text style={s.muted}>Tu perfil aún no está aprobado. Completa tus fotos y envíalo a revisión desde la web.</Text>}
      <View style={[s.card, { gap: 8 }]}>
        <Text style={s.label}>Tu estado</Text>
        <Text style={{ color: availabilityColor(a?.status), fontWeight: '800', fontSize: 20 }}>{availabilityLabel(a?.status)}</Text>
        <Text style={s.muted}>{a?.public_cell ? 'Visible en el mapa por zona aproximada (~5 km). Nunca se muestra tu ubicación exacta.' : 'No apareces en el mapa.'}</Text>
        <Button title="Disponible ahora" onPress={() => setStatus('available_now')} disabled={busy || !approved} />
        <Button kind="secondary" title="Disponible más tarde" onPress={() => setStatus('available_soon')} disabled={busy || !approved} />
        <Button kind="secondary" title="Desactivar disponibilidad" onPress={() => setStatus('unavailable')} disabled={busy} />
        <Button kind="ghost" title="Ocultarme por completo" onPress={() => setStatus('hidden')} disabled={busy} />
        <ErrorText text={err} />
        {!!ok && <Text accessibilityRole="text" style={{ fontWeight: '600' }}>{ok}</Text>}
      </View>
      <View style={[s.card, s.row]}>
        <View style={{ flex: 1 }}><Text style={{ fontSize: 22, fontWeight: '800' }}>{pending}</Text><Text style={s.muted}>solicitudes nuevas</Text></View>
        <View style={{ flex: 1 }}><Text style={{ fontSize: 22, fontWeight: '800' }}>{balance}</Text><Text style={s.muted}>créditos</Text></View>
      </View>
    </ScrollView>
  );
}
