import { Redirect, Tabs } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import { useAuth } from '@/lib/auth';
import { colors } from '@/lib/theme';
import { Loading } from '@/components/ui';

type IconName = ComponentProps<typeof Feather>['name'];
const icon = (name: IconName) => ({ color, size }: { color: ColorValue; size: number }) => <Feather name={name} color={color as string} size={size - 2} />;

export default function TabsLayout() {
  const { session, loading } = useAuth();
  if (loading) return <Loading />;
  if (!session) return <Redirect href="/ingresar" />;
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: colors.gold, headerTitleStyle: { fontWeight: '600', fontFamily: 'serif' }, tabBarInactiveTintColor: colors.muted, tabBarStyle: { backgroundColor: colors.ink, borderTopColor: colors.ink }, headerStyle: { backgroundColor: colors.bg }, headerTintColor: colors.ink }}>
      <Tabs.Screen name="explorar" options={{ title: 'Explorar', tabBarIcon: icon('compass') }} />
      <Tabs.Screen name="planes" options={{ title: 'Planes', tabBarIcon: icon('calendar') }} />
      <Tabs.Screen name="panel" options={{ title: 'Mi panel', tabBarIcon: icon('sliders') }} />
      <Tabs.Screen name="solicitudes" options={{ title: 'Solicitudes', tabBarIcon: icon('inbox') }} />
      <Tabs.Screen name="chats" options={{ title: 'Chats', tabBarIcon: icon('message-circle') }} />
      <Tabs.Screen name="cuenta" options={{ title: 'Cuenta', tabBarIcon: icon('user') }} />
    </Tabs>
  );
}
