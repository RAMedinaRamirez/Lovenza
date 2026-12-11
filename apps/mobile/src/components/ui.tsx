import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { colors, radius } from '@/lib/theme';

export function Button({ title, onPress, kind = 'primary', disabled, style }: {
  title: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'ghost'; disabled?: boolean; style?: ViewStyle;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled}
      style={({ pressed }) => [s.btn, kind === 'primary' ? s.primary : kind === 'secondary' ? s.secondary : s.ghost, (pressed || disabled) && { opacity: 0.6 }, style]}>
      <Text style={[s.btnText, kind === 'primary' ? { color: '#fff' } : { color: colors.brand }]}>{title}</Text>
    </Pressable>
  );
}

export function Avatar({ name, uri, size = 56, ring }: { name: string; uri?: string; size?: number; ring?: string }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: ring ? 3 : 0, borderColor: ring, overflow: 'hidden', backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
      {uri ? <Image source={{ uri }} style={{ width: '100%', height: '100%' }} /> : <Text style={{ color: colors.brand, fontWeight: '700', fontSize: size / 2.6 }}>{name.slice(0, 1).toUpperCase()}</Text>}
    </View>
  );
}

export function Loading() {
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={colors.brand} /></View>;
}

export function Empty({ text }: { text: string }) {
  return <Text style={{ color: colors.muted, textAlign: 'center', padding: 24 }}>{text}</Text>;
}

export function ErrorText({ text }: { text: string | null }) {
  return text ? <Text accessibilityRole="alert" style={{ color: colors.brand, marginVertical: 6 }}>{text}</Text> : null;
}

export const availabilityLabel = (a?: string | null) =>
  a === 'available_now' ? 'Disponible ahora' : a === 'available_soon' ? 'Disponible pronto' : a === 'hidden' ? 'Oculta' : 'No disponible';
export const availabilityColor = (a?: string | null) => (a === 'available_now' ? colors.ok : a === 'available_soon' ? colors.warn : colors.line);

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  pad: { padding: 16, gap: 12 },
  h1: { fontSize: 28, fontWeight: '700', color: colors.ink },
  muted: { color: colors.muted },
  card: { backgroundColor: colors.card, borderRadius: radius, borderWidth: 1, borderColor: colors.line, padding: 14 },
  input: { borderWidth: 1, borderColor: colors.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: colors.ink },
  label: { fontWeight: '600', color: colors.ink, marginBottom: 4 },
  btn: { minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  primary: { backgroundColor: colors.brand },
  secondary: { backgroundColor: colors.brandSoft },
  ghost: { backgroundColor: 'transparent' },
  btnText: { fontWeight: '700', fontSize: 16 },
  chip: { borderWidth: 1, borderColor: colors.line, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  chipActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
