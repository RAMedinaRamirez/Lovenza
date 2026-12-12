import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as Location from 'expo-location';
import MapView, { Circle, Marker } from 'react-native-maps';
import type { GenderIdentity, LookingFor, NearbyProfile } from '@lovenza/types';
import { errorMessage, formatApproxDistance, genderLabel, GENDERS, LOOKING_FOR } from '@lovenza/utils';
import { signPhotos, supabase } from '@/lib/supabase';
import { availabilityColor, availabilityLabel, Avatar, Button, Empty, ErrorText, s } from '@/components/ui';
import { colors } from '@/lib/theme';

const RADII = [5, 10, 25, 50, 100];
const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, active && s.chipActive]} accessibilityRole="button" accessibilityState={{ selected: active }}>
      <Text style={{ color: active ? colors.goldLight : colors.ink }}>{label}</Text>
    </Pressable>
  );
}

export default function Explore() {
  const [mode, setMode] = useState<'list' | 'map'>('list');
  const [radius, setRadius] = useState(10);
  const [onlyNow, setOnlyNow] = useState(false);
  const [wants, setWants] = useState<LookingFor[]>([]);
  const [genders, setGenders] = useState<GenderIdentity[]>([]);
  const [rows, setRows] = useState<NearbyProfile[]>([]);
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [located, setLocated] = useState(false);
  const [area, setArea] = useState<{ lat: number; lng: number } | null>(null);
  const [region, setRegion] = useState<{ lat: number; lng: number } | null>(null);
  const [baseline, setBaseline] = useState<{ lat: number; lng: number } | null>(null);

  const locate = useCallback(async () => {
    setErr(null);
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') { setErr('Necesitamos tu ubicación aproximada para mostrarte personas cerca. Nunca se muestra tu posición exacta.'); return false; }
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    const { error } = await supabase.rpc('update_my_location', { p_lat: pos.coords.latitude, p_lng: pos.coords.longitude, p_accuracy_m: Math.round(pos.coords.accuracy ?? 100) });
    if (error && !/rate_limited/.test(error.message)) { setErr(errorMessage(error.message)); return false; }
    setLocated(true);
    return true;
  }, []);

  const search = useCallback(async () => {
    setLoading(true); setErr(null);
    const { data, error } = await supabase.rpc(area ? 'search_area_profiles' : 'search_nearby_profiles', {
      ...(area ? { p_lat: area.lat, p_lng: area.lng } : {}),
      p_radius_km: radius, p_only_available_now: onlyNow, p_limit: 50,
      p_looking_for: wants.length ? wants : null, p_genders: genders.length ? genders : null,
    });
    setLoading(false);
    if (error) { setErr(errorMessage(error.message)); return; }
    const list = (data ?? []) as NearbyProfile[];
    setRows(list);
    setPhotos(await signPhotos(list.map((r) => r.primary_photo_path)));
  }, [radius, onlyNow, wants, genders, area]);

  useEffect(() => { (async () => { if (area || located || (await locate())) await search(); })(); }, [radius, onlyNow, wants, genders, area]); // eslint-disable-line react-hooks/exhaustive-deps

  const first = rows.find((r) => r.display_lat != null);
  return (
    <View style={s.screen}>
      <View style={[s.pad, { paddingBottom: 4 }]}>
        <View style={s.row}>
          <Text style={[s.muted, { flex: 1 }]}>{rows.length} {rows.length === 1 ? 'persona' : 'personas'} {area ? 'en esta zona' : 'cerca de ti'}</Text>
          {area && <Button kind="ghost" title="Mi zona" onPress={() => setArea(null)} style={{ minHeight: 36 }} />}
          <Button kind="secondary" title={mode === 'list' ? 'Ver mapa' : 'Ver listado'} onPress={() => setMode(mode === 'list' ? 'map' : 'list')} style={{ minHeight: 36 }} />
        </View>
        <Text style={s.kicker}>Busco</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {LOOKING_FOR.map((l) => <Chip key={l.value} label={l.label} active={wants.includes(l.value)} onPress={() => setWants(toggle(wants, l.value))} />)}
        </ScrollView>
        <Text style={s.kicker}>Mostrar</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <Chip label="Según mi perfil" active={!genders.length} onPress={() => setGenders([])} />
          {GENDERS.map((g) => <Chip key={g.value} label={g.plural} active={genders.includes(g.value)} onPress={() => setGenders(toggle(genders, g.value))} />)}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {RADII.map((r) => <Chip key={r} label={`${r} km`} active={r === radius} onPress={() => setRadius(r)} />)}
          <Chip label="Disponibles ahora" active={onlyNow} onPress={() => setOnlyNow(!onlyNow)} />
        </ScrollView>
        <ErrorText text={err} />
        {!located && !!err && <Button title="Permitir ubicación" onPress={async () => { if (await locate()) search(); }} />}
      </View>

      {mode === 'map' ? (
        <View style={{ flex: 1 }}>
        <MapView style={{ flex: 1 }} maxZoomLevel={13}
          onRegionChangeComplete={(r) => { const c = { lat: r.latitude, lng: r.longitude }; setRegion(c); setBaseline((b) => b ?? c); }}
          initialRegion={{ latitude: first?.display_lat ?? 4.65, longitude: first?.display_lng ?? -74.08, latitudeDelta: 0.25, longitudeDelta: 0.25 }}>
          {rows.filter((r) => r.display_lat != null).map((r) => (
            <View key={r.profile_id}>
              <Circle center={{ latitude: r.display_lat, longitude: r.display_lng }} radius={2500} fillColor="rgba(201,162,74,0.10)" strokeColor="rgba(201,162,74,0.5)" />
              <Marker coordinate={{ latitude: r.display_lat, longitude: r.display_lng }} title={`${r.display_name}, ${r.age}`}
                description={`${r.distance_km != null ? formatApproxDistance(r.distance_km) : r.city_name ?? ''} · ${availabilityLabel(r.availability)}`}
                onCalloutPress={() => router.push(`/perfil/${r.profile_id}`)}>
                <Avatar name={r.display_name} uri={photos[r.primary_photo_path ?? '']} size={44} ring={availabilityColor(r.availability)} />
              </Marker>
            </View>
          ))}
        </MapView>
          {region && (area ?? baseline) && Math.hypot(region.lat - (area ?? baseline)!.lat, region.lng - (area ?? baseline)!.lng) > 0.02 && (
            <Button title="Buscar en esta zona" onPress={() => setArea(region)}
              style={{ position: 'absolute', top: 12, alignSelf: 'center', backgroundColor: colors.gold, minHeight: 40 }} />
          )}
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(r) => r.profile_id}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={search} tintColor={colors.brand} />}
          contentContainerStyle={{ padding: 16, gap: 10 }}
          ListEmptyComponent={!loading ? <Empty text="No hay perfiles en esta zona. Prueba con una distancia mayor." /> : undefined}
          renderItem={({ item: r }) => (
            <Pressable onPress={() => router.push(`/perfil/${r.profile_id}`)} style={[s.card, s.row]} accessibilityRole="button" accessibilityLabel={`${r.display_name}, ${r.age}`}>
              <Avatar name={r.display_name} uri={photos[r.primary_photo_path ?? '']} ring={availabilityColor(r.availability)} />
              <View style={{ flex: 1 }}>
                <Text style={s.kicker}>{genderLabel(r.gender)}</Text>
                <Text style={{ fontSize: 20, fontFamily: 'serif', color: colors.ink }}>{r.display_name}, {r.age}</Text>
                {r.is_boosted && <Text style={[s.kicker, { color: colors.gold }]}>★ Destacado</Text>}
                <Text style={s.muted}>{r.distance_km != null ? formatApproxDistance(r.distance_km) : ''}{r.city_name ? `${r.distance_km != null ? ' · ' : ''}${r.city_name}` : ''}</Text>
                <Text style={{ color: availabilityColor(r.availability), fontWeight: '600', fontSize: 13 }}>{availabilityLabel(r.availability)}</Text>
              </View>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}
