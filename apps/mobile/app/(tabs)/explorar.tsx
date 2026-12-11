import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as Location from 'expo-location';
import MapView, { Circle, Marker } from 'react-native-maps';
import type { NearbyProfile } from '@lovenza/types';
import { errorMessage, formatApproxDistance } from '@lovenza/utils';
import { signPhotos, supabase } from '@/lib/supabase';
import { availabilityColor, availabilityLabel, Avatar, Button, Empty, ErrorText, s } from '@/components/ui';
import { colors } from '@/lib/theme';

const RADII = [5, 10, 25, 50, 100];

export default function Explore() {
  const [mode, setMode] = useState<'list' | 'map'>('list');
  const [radius, setRadius] = useState(10);
  const [onlyNow, setOnlyNow] = useState(false);
  const [rows, setRows] = useState<NearbyProfile[]>([]);
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [located, setLocated] = useState(false);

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
    const { data, error } = await supabase.rpc('search_nearby_profiles', { p_radius_km: radius, p_only_available_now: onlyNow, p_limit: 50 });
    setLoading(false);
    if (error) { setErr(errorMessage(error.message)); return; }
    const list = (data ?? []) as NearbyProfile[];
    setRows(list);
    setPhotos(await signPhotos(list.map((r) => r.primary_photo_path)));
  }, [radius, onlyNow]);

  useEffect(() => { (async () => { if (located || (await locate())) await search(); })(); }, [radius, onlyNow]); // eslint-disable-line react-hooks/exhaustive-deps

  const first = rows.find((r) => r.display_lat != null);
  return (
    <View style={s.screen}>
      <View style={[s.pad, { paddingBottom: 4 }]}>
        <View style={s.row}>
          <Text style={[s.muted, { flex: 1 }]}>{rows.length} {rows.length === 1 ? 'persona' : 'personas'} cerca de ti</Text>
          <Button kind="secondary" title={mode === 'list' ? 'Ver mapa' : 'Ver listado'} onPress={() => setMode(mode === 'list' ? 'map' : 'list')} style={{ minHeight: 36 }} />
        </View>
        <View style={[s.row, { flexWrap: 'wrap', gap: 8 }]}>
          {RADII.map((r) => (
            <Pressable key={r} onPress={() => setRadius(r)} style={[s.chip, r === radius && s.chipActive]} accessibilityRole="button" accessibilityState={{ selected: r === radius }}>
              <Text style={{ color: r === radius ? '#fff' : colors.ink }}>{r} km</Text>
            </Pressable>
          ))}
          <Pressable onPress={() => setOnlyNow(!onlyNow)} style={[s.chip, onlyNow && s.chipActive]} accessibilityRole="button">
            <Text style={{ color: onlyNow ? '#fff' : colors.ink }}>Disponibles ahora</Text>
          </Pressable>
        </View>
        <ErrorText text={err} />
        {!located && !!err && <Button title="Permitir ubicación" onPress={async () => { if (await locate()) search(); }} />}
      </View>

      {mode === 'map' ? (
        <MapView style={{ flex: 1 }} maxZoomLevel={13}
          initialRegion={{ latitude: first?.display_lat ?? 4.65, longitude: first?.display_lng ?? -74.08, latitudeDelta: 0.25, longitudeDelta: 0.25 }}>
          {rows.filter((r) => r.display_lat != null).map((r) => (
            <View key={r.profile_id}>
              <Circle center={{ latitude: r.display_lat, longitude: r.display_lng }} radius={2500} fillColor="rgba(168,32,74,0.08)" strokeColor="rgba(168,32,74,0.35)" />
              <Marker coordinate={{ latitude: r.display_lat, longitude: r.display_lng }} title={`${r.display_name}, ${r.age}`}
                description={`${formatApproxDistance(r.distance_km)} · ${availabilityLabel(r.availability)}`}
                onCalloutPress={() => router.push(`/perfil/${r.profile_id}`)}>
                <Avatar name={r.display_name} uri={photos[r.primary_photo_path ?? '']} size={44} ring={availabilityColor(r.availability)} />
              </Marker>
            </View>
          ))}
        </MapView>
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
                <Text style={{ fontSize: 17, fontWeight: '700' }}>{r.display_name}, {r.age}{r.is_boosted ? '  ★' : ''}</Text>
                <Text style={s.muted}>{formatApproxDistance(r.distance_km)}{r.city_name ? ` · ${r.city_name}` : ''}</Text>
                <Text style={{ color: availabilityColor(r.availability), fontWeight: '600', fontSize: 13 }}>{availabilityLabel(r.availability)}</Text>
              </View>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}
