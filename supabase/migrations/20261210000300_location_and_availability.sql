-- Lovenza · Migración 0300: ubicación privada, disponibilidad y ubicación compartida.
-- Principio: la coordenada exacta vive SOLO en locations_private y nunca sale del servidor,
-- salvo por consentimiento explícito, temporal y revocable (location_shares).

create table public.locations_private (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  position extensions.geography(point, 4326) not null,
  accuracy_m integer check (accuracy_m is null or accuracy_m between 0 and 100000),
  updated_at timestamptz not null default now()
);
create index locations_private_gix on public.locations_private using gist(position);

create table public.availability (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  status public.availability_status not null default 'unavailable',
  visible_in_search boolean not null default false,   -- control 1: aparecer en búsquedas
  allow_location_updates boolean not null default false, -- control 2: actualizar ubicación pública
  -- Zona pública: celda geohash (≈5 km) y un punto de visualización dentro de la celda.
  public_cell text,
  public_point extensions.geography(point, 4326),
  location_updated_at timestamptz,
  status_changed_at timestamptz not null default now(),
  available_until timestamptz,
  updated_at timestamptz not null default now()
);
create index availability_search_idx on public.availability(status) where visible_in_search;
create index availability_public_gix on public.availability using gist(public_point);

-- Control 3: compartir ubicación exacta con una persona concreta, con caducidad y revocación.
create table public.location_shares (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  viewer_id uuid not null references public.profiles(id) on delete cascade,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  check (owner_id <> viewer_id),
  check (expires_at > created_at and expires_at <= created_at + interval '24 hours')
);
create index location_shares_lookup_idx on public.location_shares(owner_id, viewer_id) where revoked_at is null;

-- Contadores para limitar consultas (búsquedas, solicitudes, mensajes, cambios de ubicación).
create table public.rate_limits (
  user_id uuid not null references auth.users(id) on delete cascade,
  bucket text not null,
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (user_id, bucket, window_start)
);
