import { useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { isConfigured, supabase, WEB_URL } from '@/lib/supabase';
import { Button, ErrorText, s } from '@/components/ui';
import { colors } from '@/lib/theme';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true); setErr(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) setErr(error.code === 'invalid_credentials' ? 'Correo o contraseña incorrectos.' : `No pudimos conectar (${error.code ?? error.status ?? 'error'}).`);
    else router.replace('/');
  }

  return (
    <SafeAreaView style={s.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[s.pad, { flex: 1, justifyContent: 'center' }]}>
        <Text style={{ fontSize: 40, fontFamily: 'serif', letterSpacing: 6, color: colors.ink }}>LOVENZA</Text>
        <Text style={s.muted}>Conexiones reales, cerca de ti. Solo mayores de 18 años.</Text>
        {!isConfigured && <ErrorText text="Falta configurar Supabase (EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY)." />}
        <View>
          <Text style={s.label}>Correo electrónico</Text>
          <TextInput accessibilityLabel="Correo electrónico" style={s.input} autoCapitalize="none" keyboardType="email-address" autoComplete="email" value={email} onChangeText={setEmail} />
        </View>
        <View>
          <Text style={s.label}>Contraseña</Text>
          <TextInput accessibilityLabel="Contraseña" style={s.input} secureTextEntry autoComplete="password" value={password} onChangeText={setPassword} onSubmitEditing={submit} />
        </View>
        <ErrorText text={err} />
        <Button title={busy ? 'Un momento…' : 'Ingresar'} onPress={submit} disabled={busy || !email || !password} />
        <Text style={[s.muted, { fontSize: 13 }]}>Demo: demo.andres@demo.lovenza.invalid o demo.valentina@demo.lovenza.invalid, contraseña LovenzaDemo2026.</Text>
        {!!WEB_URL && <Button kind="ghost" title="Crear cuenta en la web" onPress={() => Linking.openURL(`${WEB_URL}/registro`)} />}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
