'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { errorMessage } from '@lovenza/utils';
import { supabaseBrowser } from '@/lib/supabase/client';

export function CopyButton({ text }: { text: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button type="button" className="btn-secondary" onClick={async () => { await navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 2000); }}>
      {ok ? 'Enlace copiado' : 'Copiar enlace'}
    </button>
  );
}

export function BoostButton({ disabled }: { disabled: boolean }) {
  const router = useRouter();
  const [hours, setHours] = useState(2);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function boost() {
    setBusy(true); setErr(null);
    const { error } = await supabaseBrowser().rpc('boost_profile', { p_hours: hours });
    setBusy(false);
    if (error) setErr(errorMessage(error.message)); else router.refresh();
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <select aria-label="Duración" className="input h-11 w-auto text-ink-900" value={hours} onChange={(e) => setHours(Number(e.target.value))}>
          <option value={1}>1 h · 50</option><option value={2}>2 h · 100</option><option value={6}>6 h · 300</option><option value={24}>24 h · 1.200</option>
        </select>
        <button type="button" className="btn bg-white text-brand-700 hover:bg-brand-50" disabled={busy || disabled} onClick={boost}>Destacar perfil</button>
      </div>
      {disabled && <span className="text-xs opacity-90">Disponible cuando tu perfil esté aprobado.</span>}
      {err && <span className="text-sm font-semibold" role="alert">{err}</span>}
    </div>
  );
}
