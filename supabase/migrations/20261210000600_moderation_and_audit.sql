-- Lovenza · Migración 0600: moderación y auditoría administrativa.

create table public.moderation_events (
  id bigint generated always as identity primary key,
  target_type text not null check (target_type in ('profile', 'photo', 'message', 'report', 'bio')),
  target_id text not null,
  action text not null,
  moderator_id uuid references auth.users(id) on delete set null,
  notes text,
  created_at timestamptz not null default now()
);
create index moderation_events_target_idx on public.moderation_events(target_type, target_id);

-- Registro inmutable: sin UPDATE ni DELETE para nadie salvo el propietario de la base.
create table public.admin_audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  target_type text,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index admin_audit_logs_created_idx on public.admin_audit_logs(created_at desc);
