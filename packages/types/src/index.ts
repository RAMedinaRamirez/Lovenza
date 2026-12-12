// Tipos de dominio compartidos por web, móvil y administración.
// Reflejan los enums y las respuestas RPC de supabase/migrations.

export type GenderIdentity = 'woman' | 'man' | 'trans_woman' | 'trans_man' | 'nonbinary' | 'other';
/** @deprecated usa GenderIdentity */
export type UserGender = GenderIdentity;
export type SexualOrientation = 'heterosexual' | 'gay' | 'lesbian' | 'bisexual' | 'pansexual' | 'queer' | 'asexual' | 'other';
export type AppRole = 'moderator' | 'admin' | 'superadmin';
export type ProfileStatus = 'draft' | 'pending_review' | 'approved' | 'rejected' | 'suspended' | 'banned';
export type ModerationStatus = 'pending' | 'approved' | 'rejected';
export type AvailabilityStatus = 'available_now' | 'available_soon' | 'unavailable' | 'hidden';
export type RequestPolicy = 'everyone' | 'verified_only' | 'nobody';
export type RequestStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled' | 'blocked';
export type ReportReason =
  | 'spam' | 'harassment' | 'threat' | 'fake_profile' | 'underage' | 'inappropriate_content' | 'scam' | 'other';
export type Locale = 'es' | 'en' | 'pt';
export type LookingFor = 'relationship' | 'dating' | 'casual' | 'friendship' | 'social_events' | 'travel_companion';

export interface Profile {
  id: string;
  gender: GenderIdentity;
  orientation: SexualOrientation | null;
  interested_in: GenderIdentity[];
  pronouns: string | null;
  display_name: string;
  bio: string | null;
  country_code: string | null;
  city_id: number | null;
  languages: string[];
  looking_for: LookingFor[];
  status: ProfileStatus;
  accepts_requests_from: RequestPolicy;
  is_demo: boolean;
  last_active_at: string | null;
  selfie_verified_at?: string | null;
}

/** Resultado de search_nearby_profiles: solo datos aproximados, nunca coordenadas exactas. */
export interface NearbyProfile {
  profile_id: string;
  display_name: string;
  age: number;
  city_name: string | null;
  primary_photo_path: string | null;
  availability: AvailabilityStatus;
  /** Distancia aproximada en tramos de 5 km. */
  distance_km: number;
  /** Punto de visualización dentro de una celda de ~5 km; no es la posición real. */
  display_lat: number;
  display_lng: number;
  is_favorite: boolean;
  is_boosted: boolean;
  gender: GenderIdentity;
  looking_for: LookingFor[];
}

export interface ProfileCard {
  id: string;
  gender: GenderIdentity;
  orientation: SexualOrientation | null;
  pronouns: string | null;
  interested_in: GenderIdentity[];
  display_name: string;
  bio: string | null;
  age: number;
  city: string | null;
  languages: string[];
  looking_for: LookingFor[];
  selfie_verified?: boolean;
  is_boosted?: boolean;
  last_active_at: 'online' | 'today' | 'earlier';
  availability: AvailabilityStatus | null;
  photos: string[];
  interests: string[];
  is_favorite: boolean;
}

export interface Country {
  code: string;
  name_es: string;
  name_en: string;
  name_pt: string;
  phone_prefix: string;
  currency: string;
  default_locale: Locale;
  timezone: string;
  date_format: string;
  enabled: boolean;
}

export interface BrandSettings {
  name: string;
  tagline: string;
  logo_url: string | null;
  support_email: string | null;
}

export interface SearchSettings {
  allowed_radii_km: number[];
  default_radius_km: number;
  max_results: number;
  searches_per_hour: number;
  grid_precision: number;
  available_now_ttl_hours: number;
}

export interface CommerceSettings {
  payments_enabled: boolean;
  women_registration_price_minor: number;
  currency: string;
  free_first_women: number;
}

/** Códigos de error que lanzan las funciones RPC (ver supabase/migrations). */
export type ApiErrorCode =
  | 'not_authenticated' | 'account_suspended' | 'forbidden' | 'forbidden_field_change'
  | 'must_be_adult' | 'gender_required' | 'invalid_coordinates' | 'implausible_location_jump'
  | 'location_required' | 'invalid_radius' | 'rate_limited' | 'phone_verification_required'
  | 'recipient_unavailable' | 'recipient_not_accepting_requests' | 'recipient_requires_verified_senders'
  | 'recently_rejected' | 'duplicate_request' | 'request_not_found' | 'request_not_pending'
  | 'blocked' | 'no_open_conversation' | 'no_active_share' | 'invalid_duration'
  | 'insufficient_credits' | 'profile_not_found' | 'profile_not_approved' | 'primary_photo_required'
  | 'identity_not_verified' | 'invalid_storage_path' | 'request_already_received'
  | 'event_not_found' | 'event_full' | 'invalid_event_date';

export type EventCategory = 'coffee' | 'culture' | 'sports' | 'music' | 'food' | 'outdoors' | 'games' | 'languages';
export type EventStatus = 'pending' | 'published' | 'rejected' | 'cancelled';
/** Fila de public.list_events (eventos sociales gratuitos en lugares públicos). */
export interface EventRow {
  id: string;
  title: string;
  description: string | null;
  category: EventCategory;
  venue: string;
  starts_at: string;
  ends_at: string | null;
  capacity: number | null;
  status: EventStatus;
  attendee_count: number;
  going: boolean;
  is_mine: boolean;
  creator_id: string;
  creator_name: string;
  city_name: string;
}
