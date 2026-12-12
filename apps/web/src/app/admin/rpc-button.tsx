'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { errorMessage } from '@lovenza/utils';
import { supabaseBrowser } from '@/lib/supabase/client';

/** Botón que llama una función RPC de administración y refresca la página. La base valida el rol. */
export function RpcButton({ fn, args, children, className = 'btn-secondary', confirm: confirmText, notes }: {
  fn: string; args: Record<string, unknown>; children: React.ReactNode; className?: string; confirm?: string; notes?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function run() {
    if (confirmText && !window.confirm(confirmText)) return;
    let extra: Record<string, unknown> = {};
    if (notes) {
      const n = window.prompt('Nota (opcional)') ;
      if (n === null) return;
      extra = { p_notes: n || null };
    }
    setBusy(true); setErr(null);
    const { error } = await supabaseBrowser().rpc(fn, { ...args, ...extra });
    setBusy(false);
    if (error) setErr(errorMessage(error.message)); else router.refresh();
  }
  return (
    <span className="inline-flex flex-col">
      <button type="button" className={`${className} h-9 px-3 text-sm`} disabled={busy} onClick={run}>{busy ? '…' : children}</button>
      {err && <span role="alert" className="mt-1 text-xs text-brand-600">{err}</span>}
    </span>
  );
}
