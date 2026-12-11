import { Redirect, Tabs } from 'expo-router';
import { Text, type ColorValue } from 'react-native';
import { useAuth } from '@/lib/auth';
import { colors } from '@/lib/theme';
import { Loading } from '@/components/ui';

const icon = (glyph: string) => ({ color }: { color: ColorValue }) => <Text style={{ color, fontSize: 18 }}>{glyph}</Text>;

export default function TabsLayout() {
  const { session, me, loading } = useAuth();
  if (loading) return <Loading />;
  if (!session) return <Redirect href="/ingresar" />;
  const woman = me?.gender === 'woman';
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: colors.brand, headerTitleStyle: { fontWeight: '700' } }}>
      <Tabs.Screen name="explorar" options={{ title: 'Explorar', tabBarIcon: icon('◎'), href: woman ? null : '/explorar' }} />
      <Tabs.Screen name="panel" options={{ title: 'Mi panel', tabBarIcon: icon('◉'), href: woman ? '/panel' : null }} />
      <Tabs.Screen name="solicitudes" options={{ title: 'Solicitudes', tabBarIcon: icon('✉') }} />
      <Tabs.Screen name="chats" options={{ title: 'Chats', tabBarIcon: icon('💬') }} />
      <Tabs.Screen name="cuenta" options={{ title: 'Cuenta', tabBarIcon: icon('☺') }} />
    </Tabs>
  );
}
