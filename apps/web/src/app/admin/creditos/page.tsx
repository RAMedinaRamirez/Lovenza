import { formatDate } from '@lovenza/utils';
import { getMe } from '@/lib/me';
import { AdjustCredits } from './adjust-credits';

const KINDS: Record<string, string> = {
  welcome_bonus: 'Bono de bienvenida', referral_reward: 'Premio por referida', referral_milestone: 'Meta de referidas',
  spend_boost: 'Perfil destacado', spend_feature: 'Función', admin_adjustment: 'Ajuste manual',
};

export default async function AdminCredits({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await getMe();
  const [{ data: tx }, { data: refs }, { data: found }] = await Promise.all([
    supabase.from('credit_transactions').select('id, amount, kind, reason, created_at, profiles(display_name)').order('created_at', { ascending: false }).limit(30),
    supabase.from('referrals').select('id, status, created_at, referrer:profiles!referrals_referrer_id_fkey(display_name), referred:profiles!referrals_referred_id_fkey(display_name, status)').order('created_at', { ascending: false }).limit(30),
    sp.q
      ? supabase.from('profiles').select('id, display_name, gender, credit_wallets(balance)').ilike('display_name', `%${sp.q}%`).limit(10)
      : Promise.resolve({ data: [] as never[] }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl">Créditos y referidos</h1>
      <p className="muted text-sm">Los créditos son promocionales y no tienen valor monetario. Los pagos están desactivados.</p>

      <section className="card flex flex-col gap-3 p-4">
        <h2 className="font-semibold">Ajustar créditos de una persona</h2>
        <form action="/admin/creditos" className="flex gap-2">
          <input name="q" defaultValue={sp.q ?? ''} placeholder="Buscar por nombre" className="input h-10 max-w-xs" aria-label="Buscar por nombre" />
          <button className="btn-secondary h-10">Buscar</button>
        </form>
        {(found ?? []).map((p) => {
          const w = p.credit_wallets as unknown as { balance: number } | { balance: number }[] | null;
          const balance = Array.isArray(w) ? w[0]?.balance : w?.balance;
          return <AdjustCredits key={p.id} userId={p.id} name={p.display_name} balance={balance ?? 0} />;
        })}
        {sp.q && !found?.length && <p className="muted text-sm">Sin resultados.</p>}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-4">
          <h2 className="mb-2 font-semibold">Últimos movimientos</h2>
          <ul className="flex flex-col divide-y divide-ink-100 text-sm dark:divide-ink-800">
            {(tx ?? []).map((t) => (
              <li key={t.id} className="flex items-center gap-2 py-2">
                <span className="min-w-0 flex-1 truncate">{(t.profiles as unknown as { display_name: string } | null)?.display_name} · {KINDS[t.kind] ?? t.kind}{t.reason ? ` · ${t.reason}` : ''}</span>
                <span className={`font-semibold ${t.amount > 0 ? 'text-ok-text' : 'text-brand-700'}`}>{t.amount > 0 ? '+' : ''}{t.amount}</span>
                <span className="muted w-24 text-right text-xs">{formatDate(t.created_at)}</span>
              </li>
            ))}
            {!tx?.length && <li className="muted py-2">Sin movimientos.</li>}
          </ul>
        </section>
        <section className="card p-4">
          <h2 className="mb-2 font-semibold">Referidos</h2>
          <ul className="flex flex-col divide-y divide-ink-100 text-sm dark:divide-ink-800">
            {(refs ?? []).map((r) => (
              <li key={r.id} className="flex items-center gap-2 py-2">
                <span className="min-w-0 flex-1 truncate">{(r.referrer as unknown as { display_name: string } | null)?.display_name} → {(r.referred as unknown as { display_name: string } | null)?.display_name}</span>
                <span className="chip">{r.status === 'verified' ? 'Verificada' : r.status === 'pending' ? 'Pendiente' : 'Rechazada'}</span>
                <span className="muted w-24 text-right text-xs">{formatDate(r.created_at)}</span>
              </li>
            ))}
            {!refs?.length && <li className="muted py-2">Aún no hay referidos.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}
