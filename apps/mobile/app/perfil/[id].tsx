import { useEffect, useState } from 'react';
import { Image, ScrollView, Text, TextInput, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import type { ProfileCard } from '@lovenza/types';
import { errorMessage, genderLabel, lookingForLabel, orientationLabel } from '@lovenza/utils';
import { signPhotos, supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { colors } from '@/lib/theme';
import { availabilityColor, availabilityLabel, Button, ErrorText, Loading, s } from '@/components/ui';

export default function Profile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { me } = useAuth();
  const [card, setCard] = useState<ProfileCard | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    supabase.rpc('get_profile_card', { p_profile_id: id }).then(async ({ data, error }) => {
      if (error) { setErr(errorMessage(error.message)); return; }
      const c = data as ProfileCard; setCard(c); setUrls(await signPhotos(c.photos));
    });
  }, [id]);

  async function request() {
    setErr(null);
    const { error } = await supabase.rpc('send_contact_request', { p_recipient: id, p_message: msg.trim() || null });
    if (error) setErr(errorMessage(error.message)); else setSent(true);
  }

  if (!card) return err ? <View style={s.pad}><ErrorText text={err} /></View> : <Loading />;
  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad}>
      <Stack.Screen options={{ title: card.display_name }} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {card.photos.length ? card.photos.map((p) => urls[p] && <Image key={p} source={{ uri: urls[p] }} style={{ width: 240, height: 320, borderRadius: 16 }} accessibilityLabel={`Foto de ${card.display_name}`} />)
          : <View style={{ width: 240, height: 200, borderRadius: 16, backgroundColor: '#F4F4F5', alignItems: 'center', justifyContent: 'center' }}><Text style={s.muted}>Sin fotos</Text></View>}
      </ScrollView>
      <Text style={s.kicker}>{[genderLabel(card.gender), card.pronouns, card.orientation ? orientationLabel(card.orientation) : null].filter(Boolean).join(' · ')}</Text>
      <Text style={s.h1}>{card.display_name}, {card.age}</Text>
      {(card.selfie_verified || card.is_boosted) && (
        <Text style={[s.kicker, { color: colors.gold }]}>{[card.selfie_verified ? '✓ Verificado con selfie' : null, card.is_boosted ? '★ Destacado' : null].filter(Boolean).join('   ')}</Text>
      )}
      <Text style={s.muted}>{card.city ?? ''}{card.last_active_at === 'online' ? ' · En línea' : card.last_active_at === 'today' ? ' · Activo hoy' : ''}</Text>
      {card.availability && <Text style={{ color: availabilityColor(card.availability), fontWeight: '700' }}>{availabilityLabel(card.availability)}</Text>}
      {!!card.bio && <Text style={{ fontSize: 16, lineHeight: 22 }}>{card.bio}</Text>}
      {!!card.looking_for?.length && <Text style={s.muted}>Busca: {card.looking_for.map(lookingForLabel).join(' · ')}</Text>}
      {!!card.interests.length && <Text style={s.muted}>Intereses: {card.interests.join(', ')}</Text>}
      {me?.id !== card.id && (
        sent ? <Text style={{ fontWeight: '600' }}>Solicitud enviada. Te avisaremos si la acepta.</Text> : (
          <View style={{ gap: 8 }}>
            <TextInput accessibilityLabel="Mensaje opcional" placeholder="Mensaje opcional (máx. 280)" maxLength={280} multiline style={[s.input, { minHeight: 70 }]} value={msg} onChangeText={setMsg} />
            <Button title="Enviar solicitud de contacto" onPress={request} />
          </View>
        )
      )}
      <ErrorText text={err} />
    </ScrollView>
  );
}
