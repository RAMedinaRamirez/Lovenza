import 'server-only';
import { cookies, headers } from 'next/headers';
import type { Locale } from '@lovenza/types';
import { es, type Dictionary } from './es';
import { en } from './en';
import { pt } from './pt';

const DICTS: Record<Locale, Dictionary> = { es, en, pt };
export const LOCALES: Locale[] = ['es', 'en', 'pt'];
export const LOCALE_COOKIE = 'lz_locale';

export async function getLocale(): Promise<Locale> {
  const c = (await cookies()).get(LOCALE_COOKIE)?.value as Locale | undefined;
  if (c && LOCALES.includes(c)) return c;
  const accept = (await headers()).get('accept-language') ?? '';
  const guess = accept.slice(0, 2) as Locale;
  return LOCALES.includes(guess) ? guess : 'es';
}

export async function getDictionary(): Promise<{ locale: Locale; t: Dictionary }> {
  const locale = await getLocale();
  return { locale, t: DICTS[locale] };
}
