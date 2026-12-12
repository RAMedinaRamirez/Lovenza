import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ProfileCard } from '@lovenza/types';
import { genderLabel, lookingForLabel, orientationLabel } from '@lovenza/utils';
import { getMe } from '@/lib/me';
import { signPhotos } from '@/lib/photos';
import { AvailabilityBadge, VerifiedBadge } from '@/components/avatar';
import { IconBack } from '@/components/icons';
import { ProfileActions } from './profile-actions';

const LANG: Record<string, string> = { es: 'Español', en: 'Inglés', pt: 'Portugués', fr: 'Francés', it: 'Italiano', de: 'Alemán' };
const ACTIVE: Record<string, string> = { online: 'En línea', today: 'Activo hoy', earlier: 'Activo hace tiempo' };

export default async function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase, user, profile: me } = await getMe();
  const { data, error } = await supabase.rpc('get_profile_card', { p_profile_id: id });
  if (error || !data) notFound();
  const card = data as ProfileCard;

  const [urls, { data: interests }, { data: req }] = await Promise.all([
    signPhotos(supabase, card.photos),
    supabase.from('interests').select('slug, label_es').in('slug', card.interests.length ? card.interests : ['-']),
    supabase.from('contact_requests').select('id, status, sender_id').or(`and(sender_id.eq.${user.id},recipient_id.eq.${id}),and(sender_id.eq.${id},recipient_id.eq.${user.id})`).in('status', ['pending', 'accepted']).limit(1).maybeSingle(),
  ]);
  const photos = card.photos.map((p) => urls[p]).filter(Boolean);
  const own = id === user.id;

  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-6">
      <Link href="/app/explorar" className="btn-ghost w-fit px-2"><IconBack />Volver</Link>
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
              <img key={u} src={u} alt={`Foto ${i + 2} de ${card.display_name}`} className="aspect-square w-full object-cover" />
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <p className="kicker">{[genderLabel(card.gender), card.pronouns, card.orientation ? orientationLabel(card.orientation) : null].filter(Boolean).join(' · ')}</p>
        <h1 className="font-display text-5xl">{card.display_name}, <em className="text-brand-600 dark:text-brand-300">{card.age}</em></h1>
        <p className="muted text-xs uppercase tracking-[0.18em]">{[card.city, ACTIVE[card.last_active_at]].filter(Boolean).join(' · ')}</p>
        <div className="flex flex-wrap items-center gap-4">
          <AvailabilityBadge status={card.availability} />
          {card.selfie_verified && <VerifiedBadge />}
          {card.is_boosted && <span className="bg-brand-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-ink-900">Destacado</span>}
        </div>
      </div>

      {card.bio && <p className="border-l-2 border-brand-500 pl-5 font-display text-2xl italic leading-relaxed">{card.bio}</p>}

      <dl className="grid gap-4 sm:grid-cols-2">
        {!!interests?.length && (
          <div><dt className="label">Intereses</dt>
            <dd className="mt-2 flex flex-wrap gap-2">{interests.map((i) => <span key={i.slug} className="chip">{i.label_es}</span>)}</dd></div>
        )}
        {!!card.languages.length && (
          <div><dt className="label">Idiomas</dt><dd className="mt-2">{card.languages.map((l) => LANG[l] ?? l).join(' · ')}</dd></div>
        )}
        {!!card.looking_for.length && (
          <div><dt className="label">Busca</dt><dd className="mt-2">{card.looking_for.map((l) => lookingForLabel(l) || l).join(' · ')}</dd></div>
        )}
      </dl>

      {!own && (
        <ProfileActions
          profileId={card.id}
          name={card.display_name}
          approved={me.status === 'approved'}
          isFavorite={card.is_favorite}
          existingRequest={req ? { id: req.id, status: req.status, incoming: req.sender_id === id } : null}
        />
      )}
    </article>
  );
}
