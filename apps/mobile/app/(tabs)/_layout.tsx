import { Redirect, Tabs } from 'expo-router';
import { Text, type ColorValue } from 'react-native';
import { useAuth } from '@/lib/auth';
import { colors } from '@/lib/theme';
import { Loading } from '@/components/ui';

const icon = (glyph: string) => ({ color }: { color: ColorValue }) => <Text style={{ color, fontSize: 18 }}>{glyph}</Text>;

export default function TabsLayout() {
  const { session, loading } = useAuth();
  if (loading) return <Loading />;
  if (!session) return <Redirect href="/ingresar" />;
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: colors.gold, headerTitleStyle: { fontWeight: '600', fontFamily: 'serif' }, tabBarInactiveTintColor: colors.muted, tabBarStyle: { backgroundColor: colors.ink, borderTopColor: colors.ink }, headerStyle: { backgroundColor: colors.bg }, headerTintColor: colors.ink }}>
      <Tabs.Screen name="explorar" options={{ title: 'Explorar', tabBarIcon: icon('◎'), }} />
      <Tabs.Screen name="planes" options={{ title: 'Planes', tabBarIcon: icon('✦') }} />
      <Tabs.Screen name="panel" options={{ title: 'Mi panel', tabBarIcon: icon('◉'), }} />
      <Tabs.Screen name="solicitudes" options={{ title: 'Solicitudes', tabBarIcon: icon('✉') }} />
      <Tabs.Screen name="chats" options={{ title: 'Chats', tabBarIcon: icon('💬') }} />
      <Tabs.Screen name="cuenta" options={{ title: 'Cuenta', tabBarIcon: icon('☺') }} />
    </Tabs>
  );
}
