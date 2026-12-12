/* eslint-disable @next/next/no-img-element */
import { formatDate } from '@lovenza/utils';
import { getMe } from '@/lib/me';
import { signPhotos } from '@/lib/photos';
import { RpcButton } from '../rpc-button';

export default async function AdminSelfies() {
  const { supabase } = await getMe();
  const { data } = await supabase.from('selfie_verifications')
    .select('id, user_id, pose, storage_path, submitted_at, profiles(display_name)')
    .eq('status', 'pending').not('storage_path', 'is', null).order('submitted_at').limit(40);
  const rows = data ?? [];
  const ids = rows.map((r) => r.user_id);
  const [{ data: selfieUrls }, { data: primaries }] = await Promise.all([
    rows.length ? supabase.storage.from('selfies').createSignedUrls(rows.map((r) => r.storage_path as string), 900) : Promise.resolve({ data: [] }),
    ids.length ? supabase.from('profile_photos').select('user_id, storage_path').in('user_id', ids).eq('is_primary', true) : Promise.resolve({ data: [] as { user_id: string; storage_path: string }[] }),
  ]);
  const selfie = Object.fromEntries((selfieUrls ?? []).map((u) => [u.path, u.signedUrl]));
  const purls = await signPhotos(supabase, (primaries ?? []).map((p) => p.storage_path));
  const primaryOf = Object.fromEntries((primaries ?? []).map((p) => [p.user_id, purls[p.storage_path]]));

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-3xl">Selfies por verificar</h1>
      <p className="muted text-sm">Aprueba solo si la persona de la selfie es la misma de la foto principal y hace el gesto pedido. Las selfies no se muestran a otros usuarios.</p>
      {!rows.length && <p className="muted">No hay selfies pendientes.</p>}
      <ul className="grid gap-4 lg:grid-cols-2">
        {rows.map((r) => {
          const name = (r.profiles as unknown as { display_name: string } | null)?.display_name ?? '';
          return (
            <li key={r.id} className="card flex flex-col gap-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-semibold">{name}</span>
                <span className="muted text-xs">{r.submitted_at ? formatDate(r.submitted_at) : ''}</span>
              </div>
              <p className="text-sm">Gesto pedido: <strong>{r.pose}</strong></p>
              <div className="grid grid-cols-2 gap-2">
                <figure><div className="aspect-[3/4] bg-ink-100">{selfie[r.storage_path as string] && <img src={selfie[r.storage_path as string]} alt={`Selfie de ${name}`} className="h-full w-full object-cover" />}</div><figcaption className="label mt-1">Selfie</figcaption></figure>
                <figure><div className="aspect-[3/4] bg-ink-100">{primaryOf[r.user_id] && <img src={primaryOf[r.user_id]} alt={`Foto principal de ${name}`} className="h-full w-full object-cover" />}</div><figcaption className="label mt-1">Foto principal</figcaption></figure>
              </div>
              <div className="flex gap-2">
                <RpcButton fn="admin_review_selfie" args={{ p_id: r.id, p_approve: true }} className="btn-primary flex-1">Verificar</RpcButton>
                <RpcButton fn="admin_review_selfie" args={{ p_id: r.id, p_approve: false }} notes className="btn-secondary flex-1">Rechazar</RpcButton>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
