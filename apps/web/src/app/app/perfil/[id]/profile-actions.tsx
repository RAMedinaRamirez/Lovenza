'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { errorMessage } from '@lovenza/utils';
import { supabaseBrowser } from '@/lib/supabase/client';
import { Alert } from '@/components/form-bits';
import { IconHeart } from '@/components/icons';
import { ReportButton } from '@/components/report-dialog';

export function ProfileActions({ profileId, name, approved, isFavorite, existingRequest }: {
  profileId: string; name: string; approved: boolean; isFavorite: boolean;
  existingRequest: { id: string; status: string; incoming?: boolean } | null;
}) {
  const supabase = supabaseBrowser();
  const router = useRouter();
  const [fav, setFav] = useState(isFavorite);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [sent, setSent] = useState(existingRequest);

  async function toggleFav() {
    const me = (await supabase.auth.getUser()).data.user!;
    setFav(!fav);
    const { error } = fav
      ? await supabase.from('favorites').delete().eq('user_id', me.id).eq('target_id', profileId)
      : await supabase.from('favorites').insert({ user_id: me.id, target_id: profileId });
    if (error) { setFav(fav); setFeedback({ kind: 'error', text: 'No se pudo actualizar favoritos.' }); }
  }

  async function sendRequest() {
    setBusy(true); setFeedback(null);
    const { data, error } = await supabase.rpc('send_contact_request', { p_recipient: profileId, p_message: msg || null });
    setBusy(false);
    if (error) setFeedback({ kind: 'error', text: errorMessage(error.message) });
    else { setSent({ id: data as string, status: 'pending' }); setFeedback({ kind: 'ok', text: `Solicitud enviada. Te avisaremos cuando ${name} responda.` }); }
  }

  async function block() {
    if (!confirmBlock()) return;
    const { error } = await supabase.rpc('block_user', { p_target: profileId });
    if (error) setFeedback({ kind: 'error', text: errorMessage(error.message) });
    else router.replace('/app');
  }

  return (
    <section className="card flex flex-col gap-4" aria-label="Acciones">
      {feedback && <Alert kind={feedback.kind}>{feedback.text}</Alert>}
      {!sent && (
        approved ? (
          <div className="flex flex-col gap-3">
            <label htmlFor="req-msg" className="label">Mensaje con tu solicitud (opcional)</label>
            <textarea id="req-msg" value={msg} onChange={(e) => setMsg(e.target.value.slice(0, 300))} rows={2} className="input py-2" placeholder={`Hola ${name}, me gustaría conocerte…`} />
          </div>
        ) : (
          <Alert kind="info">Podrás enviar solicitudes cuando tu perfil esté aprobado. <Link href="/app/mi-perfil" className="font-semibold underline">Completar mi perfil</Link></Alert>
        )
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={toggleFav} aria-pressed={fav} className="btn-secondary h-12 w-12 px-0 text-brand-600" aria-label={fav ? 'Quitar de favoritos' : 'Agregar a favoritos'}>
          <IconHeart filled={fav} />
        </button>
        {sent ? (
          sent.incoming && sent.status === 'pending'
            ? <Link href="/app/solicitudes" className="btn-gold h-12 flex-1">Te envió una solicitud · Responder</Link>
            : <span className="btn h-12 flex-1 bg-ink-50 text-ink-700 dark:bg-ink-700 dark:text-ink-100">{sent.status === 'accepted' ? 'Conexión aceptada' : 'Solicitud enviada'}</span>
        ) : (
          <button type="button" onClick={sendRequest} disabled={busy || !approved} className="btn-primary h-12 flex-1">{busy ? 'Enviando…' : 'Enviar solicitud'}</button>
        )}
      </div>
      <div className="flex justify-center gap-2 text-sm">
        <button type="button" onClick={block} className="btn-ghost">Bloquear</button>
        <ReportButton targetUserId={profileId} />
      </div>
    </section>
  );
}

function confirmBlock() {
  // Diálogo nativo deliberado: bloquear es inmediato y no se deshace desde aquí.
  return window.confirm('¿Bloquear a esta persona? No podrá contactarte ni ver tu perfil.');
}
