import Link from 'next/link';
import { getMe } from '@/lib/me';
import { signPhotos } from '@/lib/photos';
import { Avatar } from '@/components/avatar';

export const metadata = { title: 'Favoritos' };

export default async function FavoritesPage() {
  const { supabase, user } = await getMe();
  const { data: favs } = await supabase.from('favorites').select('target_id, created_at').eq('user_id', user.id).order('created_at', { ascending: false });
  const ids = (favs ?? []).map((f) => f.target_id);
  // RLS solo devuelve los perfiles que aún puedes ver (oculta bloqueados o perfiles ocultos).
  const [{ data: people }, { data: photos }] = await Promise.all([
    ids.length ? supabase.from('profiles').select('id, display_name').in('id', ids) : Promise.resolve({ data: [] as { id: string; display_name: string }[] }),
    ids.length ? supabase.from('profile_photos').select('user_id, storage_path').in('user_id', ids).eq('is_primary', true).eq('moderation_status', 'approved') : Promise.resolve({ data: [] as { user_id: string; storage_path: string }[] }),
  ]);
  const urls = await signPhotos(supabase, (photos ?? []).map((p) => p.storage_path));
  const photoOf = Object.fromEntries((photos ?? []).map((p) => [p.user_id, urls[p.storage_path]]));

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl">Favoritos</h1>
      {!people?.length ? (
        <div className="card text-center"><p className="font-semibold">Aún no tienes favoritos.</p><p className="muted mt-1 text-sm">Toca el corazón en un perfil para guardarlo aquí.</p></div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {people.map((p) => (
            <li key={p.id}>
              <Link href={`/app/perfil/${p.id}`} className="card flex items-center gap-3 p-4 hover:border-brand-300">
                <Avatar name={p.display_name} url={photoOf[p.id]} size={52} />
                <span className="font-semibold">{p.display_name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
