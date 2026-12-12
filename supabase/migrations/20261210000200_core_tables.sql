-- Lovenza · Migración 0200: catálogo, configuración, perfiles, roles, verificaciones y fotos.

-- ---------------------------------------------------------------- catálogo
create table public.countries (
  code char(2) primary key,                         -- ISO 3166-1 alfa-2
  name_es text not null,
  name_en text not null,
  name_pt text not null,
  phone_prefix text not null check (phone_prefix ~ '^\+[0-9]{1,4}$'),
  currency char(3) not null,                        -- ISO 4217
  default_locale text not null check (default_locale in ('es', 'en', 'pt')),
  timezone text not null,
  date_format text not null default 'DD/MM/YYYY',
  enabled boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.cities (
  id bigint generated always as identity primary key,
  country_code char(2) not null references public.countries(code),
  name text not null,
  region text,
  center extensions.geography(point, 4326) not null,
  enabled boolean not null default true,
  unique (country_code, name)
);
create index cities_country_idx on public.cities(country_code);

create table public.app_settings (
  key text primary key check (key ~ '^[a-z0-9_.]+$'),
  value jsonb not null,
  is_public boolean not null default false,          -- legible por clientes
  description text,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

create table public.interests (
  id bigint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9_]+$'),
  label_es text not null,
  label_en text not null,
  label_pt text not null
);

-- ---------------------------------------------------------------- perfiles
-- Datos visibles del perfil. NUNCA contiene ubicación, teléfono, correo ni fecha de nacimiento.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  gender public.user_gender not null,
  display_name text not null check (char_length(display_name) between 2 and 40),
  bio text check (char_length(bio) <= 600),
  country_code char(2) references public.countries(code),
  city_id bigint references public.cities(id),
  languages text[] not null default '{}' check (languages <@ array['es','en','pt','fr','it','de']::text[]),
  looking_for text[] not null default '{}' check (looking_for <@ array['friendship','dating','relationship','social_events','travel_companion']::text[]),
  status public.profile_status not null default 'draft',
  bio_moderation public.moderation_status not null default 'pending',
  accepts_requests_from public.request_policy not null default 'verified_only',
  is_demo boolean not null default false,            -- datos de demostración claramente identificados
  last_active_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_gender_status_idx on public.profiles(gender, status);
create index profiles_city_idx on public.profiles(city_id);

-- Datos personales privados: solo la propia persona y administración.
create table public.profile_private (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  birth_date date not null check (birth_date <= (current_date - interval '18 years')),
  legal_name text,
  phone_e164 text unique check (phone_e164 ~ '^\+[1-9][0-9]{6,14}$'),
  locale text not null default 'es' check (locale in ('es', 'en', 'pt')),
  timezone text not null default 'America/Bogota',
  marketing_opt_in boolean not null default false,
  terms_accepted_at timestamptz,
  deletion_requested_at timestamptz,
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create table public.user_verifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind public.verification_kind not null,
  status public.verification_status not null default 'pending',
  provider text,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, kind)
);

-- Verificación de identidad mediante proveedor externo (p. ej. Veriff, Persona, Truora).
create table public.identity_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null,
  provider_session_id text,
  status public.verification_status not null default 'pending',
  result jsonb not null default '{}'::jsonb,        -- resumen del proveedor, sin documentos
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (provider, provider_session_id)
);
create index identity_verifications_user_idx on public.identity_verifications(user_id, created_at desc);

create table public.profile_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null unique,                -- {user_id}/{uuid}.jpg en el bucket privado
  is_primary boolean not null default false,
  position smallint not null default 0 check (position between 0 and 11),
  moderation_status public.moderation_status not null default 'pending',
  created_at timestamptz not null default now()
);
create unique index profile_photos_one_primary on public.profile_photos(user_id) where is_primary;
create index profile_photos_user_idx on public.profile_photos(user_id, position);

create table public.profile_interests (
  user_id uuid not null references public.profiles(id) on delete cascade,
  interest_id bigint not null references public.interests(id) on delete cascade,
  primary key (user_id, interest_id)
);
