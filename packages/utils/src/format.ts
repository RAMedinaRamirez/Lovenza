import type { Locale } from '@lovenza/types';

const INTL: Record<Locale, string> = { es: 'es-CO', en: 'en-US', pt: 'pt-BR' };

/** "A menos de 5 km" / "A unos 15 km". Nunca muestra decimales ni metros. */
export function formatApproxDistance(km: number, locale: Locale = 'es'): string {
  const n = Math.max(5, Math.ceil(km / 5) * 5);
  if (n <= 5) return { es: 'A menos de 5 km', en: 'Less than 5 km away', pt: 'A menos de 5 km' }[locale];
  return { es: `A unos ${n} km`, en: `About ${n} km away`, pt: `A cerca de ${n} km` }[locale];
}

export function formatMoney(amountMinor: number, currency: string, locale: Locale = 'es'): string {
  const digits = currency === 'COP' ? 0 : 2;
  return new Intl.NumberFormat(INTL[locale], { style: 'currency', currency, minimumFractionDigits: digits, maximumFractionDigits: digits })
    .format(amountMinor / 100);
}

export function formatDate(iso: string, locale: Locale = 'es', timeZone = 'America/Bogota'): string {
  return new Intl.DateTimeFormat(INTL[locale], { dateStyle: 'medium', timeZone }).format(new Date(iso));
}

export function formatTime(iso: string, locale: Locale = 'es', timeZone = 'America/Bogota'): string {
  return new Intl.DateTimeFormat(INTL[locale], { timeStyle: 'short', timeZone }).format(new Date(iso));
}
