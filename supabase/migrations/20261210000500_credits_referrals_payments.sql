-- Lovenza · Migración 0500: créditos promocionales, referidos y pagos.
-- Los créditos no tienen valor monetario, no son retirables ni transferibles.

create table public.referral_codes (
  code text primary key check (code ~ '^[A-Z0-9]{6,12}$'),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.profiles(id) on delete cascade,
  referred_id uuid not null unique references public.profiles(id) on delete cascade,
  code text not null,
  status public.referral_status not null default 'pending',
  created_at timestamptz not null default now(),
  verified_at timestamptz,
  check (referrer_id <> referred_id)
);
create index referrals_referrer_idx on public.referrals(referrer_id, status);

create table public.credit_wallets (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  balance integer not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);

create table public.credit_transactions (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount integer not null check (amount <> 0),
  kind public.credit_tx_kind not null,
  reason text,
  reference_id text,                                  -- id de referido, impulso, etc.
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index credit_transactions_user_idx on public.credit_transactions(user_id, created_at desc);
-- Un mismo premio no puede otorgarse dos veces (antifraude).
create unique index credit_transactions_once
  on public.credit_transactions(user_id, kind, reference_id)
  where kind in ('welcome_bonus', 'referral_reward', 'referral_milestone');

create table public.profile_boosts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  credits_spent integer not null check (credits_spent > 0),
  check (ends_at > starts_at)
);
create index profile_boosts_active_idx on public.profile_boosts(user_id, ends_at);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null,                             -- stripe, wompi, apple, google...
  provider_ref text,
  product text not null,                              -- p. ej. 'women_registration'
  amount_minor bigint not null check (amount_minor >= 0),
  currency char(3) not null,
  status public.payment_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, provider_ref)
);
