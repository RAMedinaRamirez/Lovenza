'use client';
import { useTransition } from 'react';
import type { Locale } from '@lovenza/types';
import { setLocale } from '@/app/actions';

const LABELS: Record<Locale, string> = { es: 'ES', en: 'EN', pt: 'PT' };

export function LanguageSwitcher({ current }: { current: Locale }) {
  const [pending, start] = useTransition();
  return (
    <label className="flex items-center">
      <span className="sr-only">Idioma</span>
      <select
        value={current}
        disabled={pending}
        onChange={(e) => start(() => setLocale(e.target.value as Locale))}
        className="h-11 rounded-xl bg-transparent px-2 text-sm font-medium text-ink-700 dark:text-ink-100"
      >
        {(Object.keys(LABELS) as Locale[]).map((l) => <option key={l} value={l}>{LABELS[l]}</option>)}
      </select>
    </label>
  );
}
