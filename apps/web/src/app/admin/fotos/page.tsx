import { getMe } from '@/lib/me';
import { signPhotos } from '@/lib/photos';
import { RpcButton } from '../rpc-button';

export default async function AdminPhotos() {
  const { supabase } = await getMe();
  const { data } = await supabase.from('profile_photos')
    .select('id, storage_path, created_at, user_id, profiles(display_name, gender, status)')
    .eq('moderation_status', 'pending').order('created_at').limit(60);
  const rows = data ?? [];
  const urls = await signPhotos(supabase, rows.map((r) => r.storage_path));
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-3xl">Fotos por moderar</h1>
      <p className="muted text-sm">Las fotos no se muestran a otros usuarios hasta que se aprueban. Rechaza desnudos, menores, datos de contacto o fotos que no sean de la persona.</p>
      {!rows.length && <p className="muted">No hay fotos pendientes.</p>}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {rows.map((r) => {
          const p = r.profiles as unknown as { display_name: string; gender: string; status: string } | null;
          return (
            <li key={r.id} className="card overflow-hidden">
              <div className="aspect-[3/4] bg-ink-100">{urls[r.storage_path] && <img src={urls[r.storage_path]} alt={`Foto de ${p?.display_name ?? ''}`} className="h-full w-full object-cover" />}</div>
              <div className="flex flex-col gap-2 p-3">
                <div className="text-sm"><span className="font-semibold">{p?.display_name}</span> <span className="muted">· {p?.status}</span></div>
                <div className="flex gap-2">
                  <RpcButton fn="admin_moderate_photo" args={{ p_photo_id: r.id, p_status: 'approved' }} className="btn-primary flex-1">Aprobar</RpcButton>
                  <RpcButton fn="admin_moderate_photo" args={{ p_photo_id: r.id, p_status: 'rejected' }} notes className="btn-secondary flex-1">Rechazar</RpcButton>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
