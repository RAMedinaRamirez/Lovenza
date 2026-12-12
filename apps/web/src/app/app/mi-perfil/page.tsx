import { getMe } from '@/lib/me';
import { getCities, getInterests } from '@/lib/catalog';
import { signPhotos } from '@/lib/photos';
import { ProfileEditor } from './profile-editor';
import { PhotoManager } from './photo-manager';
import { SubmitForReview } from './submit-review';
import { SelfieVerification } from './selfie-verification';

export const metadata = { title: 'Mi perfil' };

export default async function MyProfilePage() {
  const { supabase, user, profile } = await getMe();
  const [cities, interests, { data: mine }, { data: photos }, { data: selfie }] = await Promise.all([
    getCities(),
    getInterests(),
    supabase.from('profile_interests').select('interest_id').eq('user_id', user.id),
    supabase.from('profile_photos').select('id, storage_path, is_primary, position, moderation_status').eq('user_id', user.id).order('position'),
    supabase.from('selfie_verifications').select('status, submitted_at, notes').eq('user_id', user.id).not('submitted_at', 'is', null).order('submitted_at', { ascending: false }).limit(1).maybeSingle(),
  ]);
  const urls = await signPhotos(supabase, (photos ?? []).map((p) => p.storage_path));

  return (
    <div className="flex flex-col gap-8">
      <div>
        <p className="kicker">Tu portada</p>
        <h1 className="mt-1 font-display text-4xl">Mi perfil</h1>
        <p className="muted mt-1 text-sm">Tu perfil aparece en las búsquedas cuando pasa la revisión del equipo. Tú decides qué mostrar.</p>
      </div>
      {<SubmitForReview status={profile.status} hasPrimary={(photos ?? []).some((p) => p.is_primary)} />}
      <PhotoManager userId={user.id} photos={(photos ?? []).map((p) => ({ ...p, url: urls[p.storage_path] }))} />
      <SelfieVerification userId={user.id} verified={!!profile.selfie_verified_at} last={selfie ?? null} />
      <ProfileEditor
        profile={profile}
        cities={cities}
        interests={interests}
        selectedInterests={(mine ?? []).map((m) => m.interest_id as number)}
      />
    </div>
  );
}
