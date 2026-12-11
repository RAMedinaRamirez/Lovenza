import { getMe } from '@/lib/me';
import { getCities, getInterests } from '@/lib/catalog';
import { signPhotos } from '@/lib/photos';
import { ProfileEditor } from './profile-editor';
import { PhotoManager } from './photo-manager';
import { SubmitForReview } from './submit-review';

export const metadata = { title: 'Mi perfil' };

export default async function MyProfilePage() {
  const { supabase, user, profile, isWoman } = await getMe();
  const [cities, interests, { data: mine }, { data: photos }] = await Promise.all([
    getCities(),
    getInterests(),
    supabase.from('profile_interests').select('interest_id').eq('user_id', user.id),
    supabase.from('profile_photos').select('id, storage_path, is_primary, position, moderation_status').eq('user_id', user.id).order('position'),
  ]);
  const urls = await signPhotos(supabase, (photos ?? []).map((p) => p.storage_path));

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-3xl">Mi perfil</h1>
        <p className="muted text-sm">{isWoman ? 'Tu perfil se publica cuando completas la verificación y pasa la moderación.' : 'Así te verán las personas a quienes envíes solicitudes.'}</p>
      </div>
      {isWoman && <SubmitForReview status={profile.status} hasPrimary={(photos ?? []).some((p) => p.is_primary)} />}
      <PhotoManager userId={user.id} photos={(photos ?? []).map((p) => ({ ...p, url: urls[p.storage_path] }))} />
      <ProfileEditor
        profile={profile}
        cities={cities}
        interests={interests}
        selectedInterests={(mine ?? []).map((m) => m.interest_id as number)}
      />
    </div>
  );
}
