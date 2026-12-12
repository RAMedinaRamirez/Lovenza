'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { errorMessage } from '@lovenza/utils';
import { supabaseBrowser } from '@/lib/supabase/client';
import { Alert } from '@/components/form-bits';
import { VerifiedBadge } from '@/components/avatar';
import { IconCamera } from '@/components/icons';

type Last = { status: string; submitted_at: string | null; notes: string | null } | null;

/** Verificación con selfie: el servidor pide un gesto al azar y el equipo compara con las fotos del perfil. */
export function SelfieVerification({ userId, verified, last }: { userId: string; verified: boolean; last: Last }) {
  const supabase = supabaseBrowser();
  const router = useRouter();
  const [req, setReq] = useState<{ id: string; pose: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const waiting = last?.status === 'pending' && !!last.submitted_at;

  async function start() {
    setBusy(true); setMsg(null);
    const { data, error } = await supabase.rpc('request_selfie_pose');
    setBusy(false);
    if (error) setMsg({ kind: 'error', text: errorMessage(error.message) }); else setReq(data as { id: string; pose: string });
  }

  async function upload(file: File | undefined) {
    if (!file || !req) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 8 * 1024 * 1024) {
      setMsg({ kind: 'error', text: 'Usa una foto JPG, PNG o WebP de máximo 8 MB.' }); return;
    }
    setBusy(true); setMsg(null);
    const path = `${userId}/${req.id}.${file.type.split('/')[1]}`;
    const up = await supabase.storage.from('selfies').upload(path, file, { contentType: file.type, upsert: false });
    const { error } = up.error ? { error: up.error } : await supabase.rpc('submit_selfie', { p_id: req.id, p_path: path });
    setBusy(false);
    if (error) { setMsg({ kind: 'error', text: `No se pudo enviar la selfie (${error.message}).` }); return; }
    setReq(null);
    setMsg({ kind: 'ok', text: 'Recibimos tu selfie. El equipo la revisará pronto.' });
    router.refresh();
  }

  return (
    <section className="card flex flex-col gap-4" aria-labelledby="selfie-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="selfie-title" className="font-display text-2xl">Verificación con selfie</h2>
        {verified && <VerifiedBadge />}
      </div>
      {verified ? (
        <p className="muted text-sm">Tu perfil muestra la insignia de verificado. Si cambias mucho tus fotos, podemos pedirte una nueva selfie.</p>
      ) : waiting && !msg ? (
        <Alert kind="info">Tu selfie está en revisión. Te avisaremos cuando el equipo la apruebe.</Alert>
      ) : req ? (
        <div className="flex flex-col gap-4">
          <div className="border-l-2 border-brand-500 bg-ink-50 p-4 dark:bg-ink-900">
            <p className="kicker">Tu gesto</p>
            <p className="mt-1 font-display text-2xl italic">{req.pose}</p>
            <p className="muted mt-2 text-sm">Tómate la foto ahora, con la cara completa y buena luz. Tienes 30 minutos.</p>
          </div>
          <label className="btn-primary w-fit cursor-pointer">
            <IconCamera />{busy ? 'Enviando…' : 'Tomar o elegir selfie'}
            <input type="file" accept="image/jpeg,image/png,image/webp" capture="user" className="sr-only" disabled={busy} onChange={(e) => upload(e.target.files?.[0])} />
          </label>
        </div>
      ) : (
        <>
          <p className="muted text-sm">Demuestra que tus fotos son tuyas: te pedimos una selfie haciendo un gesto al azar y el equipo la compara con tu perfil. La selfie no se publica.</p>
          {last?.status === 'rejected' && <Alert kind="info">Tu última selfie no fue aprobada{last.notes ? `: ${last.notes}` : ''}. Puedes intentarlo de nuevo.</Alert>}
          <button type="button" className="btn-primary w-fit" disabled={busy} onClick={start}><IconCamera />Verificarme</button>
        </>
      )}
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
    </section>
  );
}
