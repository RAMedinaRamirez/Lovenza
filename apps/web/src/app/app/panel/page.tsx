import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getMe } from '@/lib/me';
import { Alert } from '@/components/form-bits';
import { InstallPrompt } from '@/components/install-prompt';
import { AvailabilityPanel } from './availability-panel';

export const metadata = { title: 'Mi panel' };

const STATUS_TEXT: Record<string, string> = {
  draft: 'Tu perfil está en borrador. Complétalo y envíalo a revisión para aparecer en búsquedas.',
  pending_review: 'Tu perfil está en revisión. Te avisaremos cuando esté aprobado.',
  rejected: 'Tu perfil no fue aprobado. Revisa tus fotos y descripción y vuelve a enviarlo.',
  suspended: 'Tu cuenta está suspendida. Escribe a soporte.',
};

export default async function PanelPage() {
  const { supabase, user, profile, isWoman } = await getMe();
  if (!isWoman) redirect('/app/explorar');
  const [{ data: availability }, { data: shares }, { count: pending }, { data: wallet }] = await Promise.all([
    supabase.from('availability').select('status, visible_in_search, allow_location_updates, location_updated_at, public_cell').eq('user_id', user.id).single(),
    supabase.from('location_shares').select('id, viewer_id, expires_at').eq('owner_id', user.id).is('revoked_at', null).gt('expires_at', new Date().toISOString()),
    supabase.from('contact_requests').select('id', { count: 'exact', head: true }).eq('recipient_id', user.id).eq('status', 'pending'),
    supabase.from('credit_wallets').select('balance').eq('user_id', user.id).maybeSingle(),
  ]);
  const viewerIds = (shares ?? []).map((s) => s.viewer_id);
  const { data: viewers } = viewerIds.length ? await supabase.from('profiles').select('id, display_name').in('id', viewerIds) : { data: [] };
  const names = Object.fromEntries((viewers ?? []).map((v) => [v.id, v.display_name]));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="muted">Hola, {profile.display_name}</p>
        <h1 className="font-display text-3xl">Tu disponibilidad</h1>
      </div>
      <InstallPrompt />
      {profile.status !== 'approved' && (
        <Alert kind="info">{STATUS_TEXT[profile.status] ?? ''} <Link href="/app/mi-perfil" className="font-semibold underline">Ir a mi perfil</Link></Alert>
      )}
      <AvailabilityPanel
        initial={availability ?? { status: 'unavailable', visible_in_search: false, allow_location_updates: false, location_updated_at: null, public_cell: null }}
        approved={profile.status === 'approved'}
        shares={(shares ?? []).map((s) => ({ id: s.id, name: names[s.viewer_id] ?? 'Alguien', expiresAt: s.expires_at }))}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/app/solicitudes" className="card flex items-center justify-between hover:border-brand-300">
          <span><span className="muted block text-sm">Solicitudes pendientes</span><span className="text-2xl font-bold">{pending ?? 0}</span></span>
          <span className="text-sm font-semibold text-brand-600">Revisar</span>
        </Link>
        <Link href="/app/creditos" className="card flex items-center justify-between hover:border-brand-300">
          <span><span className="muted block text-sm">Créditos promocionales</span><span className="text-2xl font-bold">{wallet?.balance ?? 0}</span></span>
          <span className="text-sm font-semibold text-brand-600">Destacar perfil</span>
        </Link>
      </div>
    </div>
  );
}
