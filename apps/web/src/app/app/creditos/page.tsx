import { redirect } from 'next/navigation';
import { getMe } from '@/lib/me';
import { env } from '@/lib/env';
import { formatDate } from '@lovenza/utils';
import { BoostButton, CopyButton } from './credit-actions';

export const metadata = { title: 'Créditos y referidos' };

const KIND: Record<string, string> = {
  welcome_bonus: 'Bono de bienvenida', referral_reward: 'Invitación verificada', referral_milestone: 'Hito de referidas',
  spend_boost: 'Perfil destacado', spend_feature: 'Función promocional', admin_adjustment: 'Ajuste del equipo', reversal: 'Reversión',
};

export default async function CreditsPage() {
  const { supabase, user, isWoman, profile } = await getMe();
  if (!isWoman) redirect('/app');
  const [{ data: wallet }, { data: txs }, { data: code }, { data: refs }, { data: boost }] = await Promise.all([
    supabase.from('credit_wallets').select('balance').eq('user_id', user.id).maybeSingle(),
    supabase.from('credit_transactions').select('id, amount, kind, reason, created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50),
    supabase.from('referral_codes').select('code').eq('user_id', user.id).maybeSingle(),
    supabase.from('referrals').select('id, status, created_at').eq('referrer_id', user.id),
    supabase.from('profile_boosts').select('ends_at').eq('user_id', user.id).gt('ends_at', new Date().toISOString()).order('ends_at', { ascending: false }).limit(1).maybeSingle(),
  ]);
  const verified = (refs ?? []).filter((r) => r.status === 'verified').length;
  const link = code ? `${env.siteUrl}/registro/mujer?ref=${code.code}` : null;
  const next = verified < 5 ? 5 : verified < 10 ? 10 : null;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl">Créditos y referidos</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <section className="flex flex-col gap-3 rounded-(--radius-card) bg-brand-600 p-6 text-white">
          <span className="text-sm opacity-90">Saldo</span>
          <span className="text-4xl font-bold">{wallet?.balance ?? 0}</span>
          <span className="text-xs opacity-90">Sin valor monetario. No retirables ni transferibles.</span>
          {boost ? <span className="text-sm font-semibold">Perfil destacado hasta {formatDate(boost.ends_at)}</span> : <BoostButton disabled={profile.status !== 'approved'} />}
        </section>
        <section className="card flex flex-col gap-3">
          <h2 className="font-semibold">Invita a tus amigas</h2>
          <p className="muted text-sm">Ganas 100 créditos por cada amiga que se registre y verifique su perfil. Con 5 verificadas, +500; con 10, +1.500.</p>
          {code && (
            <div className="flex items-center gap-2">
              <code className="rounded-xl bg-ink-50 px-3 py-2 text-lg font-bold tracking-widest dark:bg-ink-700">{code.code}</code>
              {link && <CopyButton text={link} />}
            </div>
          )}
          <p className="text-sm">{verified} verificadas · {(refs ?? []).length - verified} pendientes{next ? ` · te faltan ${next - verified} para el siguiente premio` : ''}</p>
        </section>
      </div>
      <section className="card flex flex-col gap-2" aria-label="Movimientos">
        <h2 className="font-semibold">Historial</h2>
        {!txs?.length ? <p className="muted text-sm">Sin movimientos todavía.</p> : (
          <ul className="divide-y divide-ink-100 dark:divide-ink-700">
            {txs.map((t) => (
              <li key={t.id} className="flex items-center justify-between py-3 text-sm">
                <span><span className="block font-medium">{KIND[t.kind] ?? t.kind}</span><span className="muted">{formatDate(t.created_at)}</span></span>
                <span className={`font-bold ${t.amount > 0 ? 'text-ok-text dark:text-ok' : ''}`}>{t.amount > 0 ? '+' : ''}{t.amount}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
