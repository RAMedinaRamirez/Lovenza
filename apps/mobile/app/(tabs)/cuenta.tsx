import { Linking, ScrollView, Text } from 'react-native';
import { router } from 'expo-router';
import { supabase, WEB_URL } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { Button, s } from '@/components/ui';

export default function Account() {
  const { me, session } = useAuth();
  const web = (path: string) => WEB_URL && Linking.openURL(`${WEB_URL}${path}`);
  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad}>
      <Text style={s.h1}>{me?.display_name}</Text>
      <Text style={s.muted}>{session?.user.email}</Text>
      <Text style={s.muted}>Estado del perfil: {me?.status === 'approved' ? 'aprobado' : me?.status === 'pending_review' ? 'en revisión' : me?.status}</Text>
      {!!WEB_URL && (
        <>
          <Text style={[s.muted, { marginTop: 8 }]}>Por ahora la edición de perfil, fotos, verificación con selfie, créditos, nuevos planes y privacidad se hacen en la web.</Text>
          <Button kind="secondary" title="Editar perfil y fotos" onPress={() => web('/app/mi-perfil')} />
          <Button kind="secondary" title="Verificarme con selfie" onPress={() => web('/app/mi-perfil')} />
          <Button kind="secondary" title="Destacar mi perfil (créditos)" onPress={() => web('/app/creditos')} />
          <Button kind="secondary" title="Proponer un plan" onPress={() => web('/app/eventos/nuevo')} />
          <Button kind="secondary" title="Privacidad y cuenta" onPress={() => web('/app/ajustes')} />
          <Button kind="ghost" title="Términos y privacidad" onPress={() => web('/legal/privacidad')} />
        </>
      )}
      <Button title="Cerrar sesión" onPress={async () => { await supabase.auth.signOut(); router.replace('/ingresar'); }} />
    </ScrollView>
  );
}
