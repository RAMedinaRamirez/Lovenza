'use server';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import type { Locale } from '@lovenza/types';

export async function setLocale(locale: Locale) {
  if (!['es', 'en', 'pt'].includes(locale)) return;
  (await cookies()).set('lz_locale', locale, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' });
  revalidatePath('/', 'layout');
}
