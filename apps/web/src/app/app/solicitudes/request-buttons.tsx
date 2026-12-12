'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { errorMessage } from '@lovenza/utils';
import { supabaseBrowser } from '@/lib/supabase/client';

export function RequestButtons({ requestId, mode, senderId }: { requestId: string; mode: 'respond' | 'cancel'; senderId: string }) {
  const supabase = supabaseBrowser();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function run(fn: () => PromiseLike<{ data: unknown; error: { message: string } | null }>, goTo?: (d: unknown) => string | null) {
    setBusy(true); setErr(null);
    const { data, error } = await fn();
    setBusy(false);
    if (error) { setErr(errorMessage(error.message)); return; }
    const dest = goTo?.(data);
    if (dest) router.push(dest); else router.refresh();
  }

  return (
    <div className="flex flex-col items-stretch gap-2 sm:items-end">
      <div className="flex gap-2">
        {mode === 'respond' ? (
          <>
            <button type="button" disabled={busy} className="btn-secondary" onClick={() => run(() => supabase.rpc('respond_contact_request', { p_request_id: requestId, p_accept: false }))}>Rechazar</button>
            <button type="button" disabled={busy} className="btn-primary" onClick={() => run(() => supabase.rpc('respond_contact_request', { p_request_id: requestId, p_accept: true }), (d) => (d ? `/app/chats/${d}` : null))}>Aceptar</button>
            <button type="button" disabled={busy} className="btn-ghost" onClick={() => window.confirm('¿Bloquear a esta persona?') && run(() => supabase.rpc('block_user', { p_target: senderId }))}>Bloquear</button>
          </>
        ) : (
          <button type="button" disabled={busy} className="btn-secondary" onClick={() => run(() => supabase.rpc('cancel_contact_request', { p_request_id: requestId }))}>Cancelar</button>
        )}
      </div>
      {err && <p className="text-sm text-brand-600" role="alert">{err}</p>}
    </div>
  );
}
