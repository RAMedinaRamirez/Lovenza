import type { Locale } from '@lovenza/types';

/** Configuración local por defecto. La fuente de verdad es la tabla public.countries. */
export interface MarketDefaults {
  country: string;
  phonePrefix: string;
  currency: string;
  locale: Locale;
  timezone: string;
  dateFormat: string;
  mapCenter: { lat: number; lng: number; zoom: number };
}

export const MARKETS: Record<'CO' | 'MX' | 'US', MarketDefaults> = {
  CO: { country: 'CO', phonePrefix: '+57', currency: 'COP', locale: 'es', timezone: 'America/Bogota', dateFormat: 'DD/MM/YYYY', mapCenter: { lat: 4.711, lng: -74.0721, zoom: 11 } },
  MX: { country: 'MX', phonePrefix: '+52', currency: 'MXN', locale: 'es', timezone: 'America/Mexico_City', dateFormat: 'DD/MM/YYYY', mapCenter: { lat: 19.4326, lng: -99.1332, zoom: 11 } },
  US: { country: 'US', phonePrefix: '+1', currency: 'USD', locale: 'en', timezone: 'America/New_York', dateFormat: 'MM/DD/YYYY', mapCenter: { lat: 40.7128, lng: -74.006, zoom: 11 } },
};

export const LAUNCH_MARKET = MARKETS.CO;
