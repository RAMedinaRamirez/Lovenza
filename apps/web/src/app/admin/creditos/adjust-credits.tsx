'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { errorMessage } from '@lovenza/utils';
import { supabaseBrowser } from '@/lib/supabase/client';

export function AdjustCredits({ userId, name, balance }: { userId: string; name: string; balance: number }) {
  const router = useRouter();
  const [amount, setAmount] = useState(100);
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    const { error } = await supabaseBrowser().rpc('admin_adjust_credits', { p_user: userId, p_amount: amount, p_reason: reason });
    setBusy(false);
    if (error) setMsg({ ok: false, text: errorMessage(error.message) });
    else { setMsg({ ok: true, text: 'Ajuste aplicado.' }); setReason(''); router.refresh(); }
  }
  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-2 rounded-xl bg-ink-50 p-3 dark:bg-ink-800">
      <div className="min-w-40 flex-1"><div className="font-semibold">{name}</div><div className="muted text-sm">Saldo: {balance}</div></div>
      <label className="flex flex-col text-xs">Cantidad (+/-)
        <input type="number" className="input h-10 w-28" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
      </label>
      <label className="flex flex-1 flex-col text-xs">Motivo
        <input className="input h-10" required minLength={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="p. ej. compensación por error" />
      </label>
      <button className="btn-primary h-10" disabled={busy}>Aplicar</button>
      {msg && <span role={msg.ok ? 'status' : 'alert'} className={`w-full text-sm ${msg.ok ? 'text-ok-text' : 'text-brand-700'}`}>{msg.text}</span>}
    </form>
  );
}
