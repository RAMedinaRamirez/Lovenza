import { genderLabel } from '@lovenza/utils';
import Link from 'next/link';
import { formatDate } from '@lovenza/utils';
import { getMe } from '@/lib/me';
import { signPhotos } from '@/lib/photos';
import { RpcButton } from '../rpc-button';

const STATUSES = [
  ['pending_review', 'Por revisar'], ['approved', 'Aprobados'], ['draft', 'Borrador'],
  ['rejected', 'Rechazados'], ['suspended', 'Suspendidos'], ['banned', 'Bloqueados'],
] as const;

type Row = {
  id: string; display_name: string; gender: string; status: string; bio: string | null; bio_moderation: string;
  created_at: string; is_demo: boolean; cities: { name: string } | null;
  profile_private: { birth_date: string; phone_e164: string | null } | null;
  profile_photos: { storage_path: string; is_primary: boolean; moderation_status: string }[];
};

const MOD: Record<string, string> = { pending: 'pendiente', approved: 'aprobada', rejected: 'rechazada' };

function age(birth?: string) {
  if (!birth) return null;
  const b = new Date(birth); const n = new Date();
  return n.getFullYear() - b.getFullYear() - (n < new Date(n.getFullYear(), b.getMonth(), b.getDate()) ? 1 : 0);
}

export default async function AdminProfiles({ searchParams }: { searchParams: Promise<{ estado?: string; q?: string }> }) {
  const sp = await searchParams;
  const status = STATUSES.some(([s]) => s === sp.estado) ? sp.estado! : 'pending_review';
  const { supabase } = await getMe();
  let query = supabase.from('profiles')
    .select('id, display_name, gender, status, bio, bio_moderation, created_at, is_demo, cities(name), profile_private(birth_date, phone_e164), profile_photos(storage_path, is_primary, moderation_status)')
    .eq('status', status).order('created_at', { ascending: false }).limit(50);
  if (sp.q) query = query.ilike('display_name', `%${sp.q}%`);
  const [{ data }, { data: idv }] = await Promise.all([
    query,
    supabase.from('identity_verifications').select('id, user_id, provider, status, created_at, profiles(display_name)').eq('status', 'pending').order('created_at').limit(20),
  ]);
  const rows = (data ?? []) as unknown as Row[];
  const urls = await signPhotos(supabase, rows.flatMap((r) => r.profile_photos.map((p) => p.storage_path)));

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-3xl">Perfiles</h1>
      <div className="flex flex-wrap gap-2">
        {STATUSES.map(([s, label]) => (
          <Link key={s} href={`/admin/perfiles?estado=${s}`} className={`chip ${s === status ? 'chip-active' : ''}`}>{label}</Link>
        ))}
        <form className="ml-auto flex gap-2" action="/admin/perfiles">
          <input type="hidden" name="estado" value={status} />
          <input name="q" defaultValue={sp.q ?? ''} placeholder="Buscar por nombre" className="input h-9 w-48" aria-label="Buscar por nombre" />
        </form>
      </div>

      {!!idv?.length && (
        <section className="card p-4">
          <h2 className="mb-2 font-semibold">Verificaciones de identidad pendientes</h2>
          <ul className="flex flex-col gap-2 text-sm">
            {idv.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{(v.profiles as unknown as { display_name: string } | null)?.display_name ?? v.user_id}</span>
                <span className="muted">{v.provider} · {formatDate(v.created_at)}</span>
                <span className="ml-auto flex gap-2">
                  <RpcButton fn="admin_review_identity" args={{ p_verification_id: v.id, p_approve: true }} className="btn-primary">Aprobar</RpcButton>
                  <RpcButton fn="admin_review_identity" args={{ p_verification_id: v.id, p_approve: false }} notes>Rechazar</RpcButton>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!rows.length && <p className="muted">No hay perfiles en este estado.</p>}
      <ul className="flex flex-col gap-3">
        {rows.map((r) => (
          <li key={r.id} className="card flex flex-col gap-3 p-4 lg:flex-row">
            <div className="flex gap-2 overflow-x-auto lg:w-64 lg:shrink-0">
              {r.profile_photos.length ? r.profile_photos.map((p) => (
                <div key={p.storage_path} className="relative h-24 w-20 shrink-0 overflow-hidden rounded-lg bg-ink-100">
                  {urls[p.storage_path] && <img src={urls[p.storage_path]} alt="" className="h-full w-full object-cover" />}
                  {p.moderation_status !== 'approved' && <span className="absolute bottom-0 left-0 right-0 bg-black/60 text-center text-[10px] text-white">{MOD[p.moderation_status] ?? p.moderation_status}</span>}
                </div>
              )) : <div className="muted flex h-24 w-20 items-center justify-center rounded-lg bg-ink-50 text-xs">Sin fotos</div>}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-lg font-semibold">{r.display_name}{age(r.profile_private?.birth_date) ? `, ${age(r.profile_private?.birth_date)}` : ''}</span>
                <span className="chip">{genderLabel(r.gender)}</span>
                {r.is_demo && <span className="chip">Demo</span>}
                <span className="muted text-sm">{r.cities?.name ?? 'Sin ciudad'} · registrado {formatDate(r.created_at)}</span>
              </div>
              <p className="muted text-sm">Teléfono: {r.profile_private?.phone_e164 ?? 'sin verificar'}</p>
              {r.bio && (
                <div className="text-sm">
                  <span className="font-medium">Bio ({MOD[r.bio_moderation] ?? r.bio_moderation}):</span> {r.bio}
                  {r.bio_moderation !== 'approved' && (
                    <span className="ml-2 inline-flex gap-2 align-middle">
                      <RpcButton fn="admin_moderate_bio" args={{ p_user: r.id, p_status: 'approved' }}>Aprobar bio</RpcButton>
                      <RpcButton fn="admin_moderate_bio" args={{ p_user: r.id, p_status: 'rejected' }}>Rechazar bio</RpcButton>
                    </span>
                  )}
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-start gap-2 lg:w-56 lg:flex-col lg:items-stretch">
              {r.status !== 'approved' && <RpcButton fn="admin_set_profile_status" args={{ p_user: r.id, p_status: 'approved' }} className="btn-primary">Aprobar perfil</RpcButton>}
              {r.status === 'pending_review' && <RpcButton fn="admin_set_profile_status" args={{ p_user: r.id, p_status: 'rejected' }} notes>Rechazar</RpcButton>}
              {r.status === 'approved' && <RpcButton fn="admin_set_profile_status" args={{ p_user: r.id, p_status: 'suspended' }} notes confirm="¿Suspender este perfil?">Suspender</RpcButton>}
              {r.status !== 'banned' && <RpcButton fn="admin_set_profile_status" args={{ p_user: r.id, p_status: 'banned' }} notes confirm="¿Bloquear definitivamente esta cuenta?" className="btn-ghost text-brand-700">Bloquear</RpcButton>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
