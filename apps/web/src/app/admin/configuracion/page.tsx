import { getMe } from '@/lib/me';
import { RpcButton } from '../rpc-button';
import { SettingEditor } from './setting-editor';

export default async function AdminSettings({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await getMe();
  const [{ data: settings }, { data: staff }, { data: found }] = await Promise.all([
    supabase.from('app_settings').select('key, value, is_public, description, updated_at').order('key'),
    supabase.from('user_roles').select('user_id, role').order('role'),
    sp.q ? supabase.from('profiles').select('id, display_name').ilike('display_name', `%${sp.q}%`).limit(8) : Promise.resolve({ data: [] as never[] }),
  ]);
  const staffIds = [...new Set((staff ?? []).map((s) => s.user_id))];
  const { data: staffPeople } = staffIds.length ? await supabase.from('profiles').select('id, display_name').in('id', staffIds) : { data: [] };
  const staffName = (id: string) => (staffPeople ?? []).find((p) => p.id === id)?.display_name ?? id.slice(0, 8);
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl">Configuración</h1>

      <section className="card flex flex-col gap-3 p-4">
        <h2 className="font-semibold">Equipo y roles</h2>
        <ul className="flex flex-col gap-2 text-sm">
          {(staff ?? []).map((s) => (
            <li key={`${s.user_id}-${s.role}`} className="flex items-center gap-2">
              <span className="flex-1">{staffName(s.user_id)}</span>
              <span className="chip">{s.role}</span>
              <RpcButton fn="admin_grant_role" args={{ p_user: s.user_id, p_role: s.role, p_grant: false }} confirm="¿Quitar este rol?">Quitar</RpcButton>
            </li>
          ))}
        </ul>
        <form action="/admin/configuracion" className="flex gap-2">
          <input name="q" defaultValue={sp.q ?? ''} placeholder="Buscar persona para dar rol" className="input h-10 max-w-xs" aria-label="Buscar persona" />
          <button className="btn-secondary h-10">Buscar</button>
        </form>
        {(found ?? []).map((p) => (
          <div key={p.id} className="flex items-center gap-2 text-sm">
            <span className="flex-1">{p.display_name}</span>
            <RpcButton fn="admin_grant_role" args={{ p_user: p.id, p_role: 'moderator', p_grant: true }}>Hacer moderador/a</RpcButton>
            <RpcButton fn="admin_grant_role" args={{ p_user: p.id, p_role: 'admin', p_grant: true }} confirm="¿Dar rol de administrador?">Hacer admin</RpcButton>
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Parámetros de la plataforma</h2>
        <p className="muted text-sm">Cada cambio queda en la auditoría. "Pública" significa que la app la puede leer sin sesión.</p>
        {(settings ?? []).map((s) => (
          <SettingEditor key={s.key} settingKey={s.key} value={s.value} description={s.description} isPublic={s.is_public} />
        ))}
      </section>
    </div>
  );
}
