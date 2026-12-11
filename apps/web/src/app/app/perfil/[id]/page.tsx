import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ProfileCard } from '@lovenza/types';
import { getMe } from '@/lib/me';
import { signPhotos } from '@/lib/photos';
import { AvailabilityBadge } from '@/components/avatar';
import { IconBack } from '@/components/icons';
import { ProfileActions } from './profile-actions';

const LANG: Record<string, string> = { es: 'Español', en: 'Inglés', pt: 'Portugués', fr: 'Francés', it: 'Italiano', de: 'Alemán' };
const LOOKING: Record<string, string> = { friendship: 'Amistad', dating: 'Citas', relationship: 'Relación', social_events: 'Planes sociales', travel_companion: 'Compañía de viaje' };
const ACTIVE: Record<string, string> = { online: 'En línea', today: 'Activa hoy', earlier: 'Activa hace tiempo' };

export default async function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase, user, isWoman, phoneVerified } = await getMe();
  const { data, error } = await supabase.rpc('get_profile_card', { p_profile_id: id });
  if (error || !data) notFound();
  const card = data as ProfileCard;

  const [urls, { data: interests }, { data: req }] = await Promise.all([
    signPhotos(supabase, card.photos),
    supabase.from('interests').select('slug, label_es').in('slug', card.interests.length ? card.interests : ['-']),
    supabase.from('contact_requests').select('id, status').eq('sender_id', user.id).eq('recipient_id', id).in('status', ['pending', 'accepted']).maybeSingle(),
  ]);
  const photos = card.photos.map((p) => urls[p]).filter(Boolean);
  const own = id === user.id;

  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-6">
      <Link href={isWoman ? '/app/solicitudes' : '/app/explorar'} className="btn-ghost w-fit px-2"><IconBack />Volver</Link>
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <div className="aspect-[4/5] overflow-hidden rounded-(--radius-card) bg-brand-50 dark:bg-ink-800">
          {photos[0]
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={photos[0]} alt={`Foto principal de ${card.display_name}`} className="h-full w-full object-cover" />
            : <span aria-hidden="true" className="flex h-full items-center justify-center font-display text-8xl text-brand-500">{card.display_name.slice(0, 1)}</span>}
        </div>
        {photos.length > 1 && (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-1">
            {photos.slice(1, 4).map((u, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={u} src={u} alt={`Foto ${i + 2} de ${card.display_name}`} className="aspect-square w-full rounded-2xl object-cover" />
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl">{card.display_name}, {card.age}</h1>
        <p className="muted">{[card.city, ACTIVE[card.last_active_at]].filter(Boolean).join(' · ')}</p>
        <AvailabilityBadge status={card.availability} />
      </div>

      {card.bio && <p className="text-lg leading-relaxed">{card.bio}</p>}

      <dl className="grid gap-4 sm:grid-cols-2">
        {!!interests?.length && (
          <div><dt className="muted text-xs font-semibold uppercase tracking-wide">Intereses</dt>
            <dd className="mt-2 flex flex-wrap gap-2">{interests.map((i) => <span key={i.slug} className="chip">{i.label_es}</span>)}</dd></div>
        )}
        {!!card.languages.length && (
          <div><dt className="muted text-xs font-semibold uppercase tracking-wide">Idiomas</dt><dd className="mt-2">{card.languages.map((l) => LANG[l] ?? l).join(' · ')}</dd></div>
        )}
        {!!card.looking_for.length && (
          <div><dt className="muted text-xs font-semibold uppercase tracking-wide">Busca</dt><dd className="mt-2">{card.looking_for.map((l) => LOOKING[l] ?? l).join(' · ')}</dd></div>
        )}
      </dl>

      {!own && (
        <ProfileActions
          profileId={card.id}
          name={card.display_name}
          canRequest={!isWoman && card.gender === 'woman'}
          phoneVerified={phoneVerified}
          isFavorite={card.is_favorite}
          existingRequest={req ? { id: req.id, status: req.status } : null}
        />
      )}
    </article>
  );
}
