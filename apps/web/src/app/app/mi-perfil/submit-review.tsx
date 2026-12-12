'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { errorMessage } from '@lovenza/utils';
import { supabaseBrowser } from '@/lib/supabase/client';
import { Alert } from '@/components/form-bits';

const STEPS = [
  { key: 'photo', label: 'Sube tu foto principal' },
  { key: 'review', label: 'Envía tu perfil a revisión' },
  { key: 'identity', label: 'Verificación de identidad y edad' },
  { key: 'approved', label: 'Perfil aprobado y visible' },
];

export function SubmitForReview({ status, hasPrimary }: { status: string; hasPrimary: boolean }) {
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const done = (k: string) =>
    k === 'photo' ? hasPrimary : k === 'review' ? ['pending_review', 'approved'].includes(status) : k === 'approved' || k === 'identity' ? status === 'approved' : false;

  async function submit() {
    setBusy(true); setErr(null);
    const { error } = await supabaseBrowser().rpc('submit_profile_for_review');
    setBusy(false);
    if (error) setErr(errorMessage(error.message)); else router.refresh();
  }

  return (
    <section className="card flex flex-col gap-4" aria-label="Verificación">
      <h2 className="font-semibold">Estado de tu perfil</h2>
      <ol className="flex flex-col gap-2">
        {STEPS.map((s, i) => (
          <li key={s.key} className="flex items-center gap-3 text-sm">
            <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${done(s.key) ? 'bg-ok text-white' : 'bg-ink-100 text-ink-700 dark:bg-ink-700 dark:text-ink-100'}`}>{done(s.key) ? '✓' : i + 1}</span>
            {s.label}
          </li>
        ))}
      </ol>
      {status === 'pending_review' && (
        <Alert kind="info">Tu perfil está en revisión. La verificación de identidad se hace con un proveedor especializado; mientras se configura, el equipo la revisa manualmente.</Alert>
      )}
      {status === 'rejected' && <Alert>Tu perfil no fue aprobado. Ajusta tus fotos o descripción y vuelve a enviarlo.</Alert>}
      {err && <Alert>{err}</Alert>}
      {(status === 'draft' || status === 'rejected') && (
        <button type="button" className="btn-primary w-fit" disabled={busy || !hasPrimary} onClick={submit}>{busy ? 'Enviando…' : 'Enviar a revisión'}</button>
      )}
    </section>
  );
}
