import 'server-only';
import { cache } from 'react';
import type { BrandSettings, CommerceSettings, SearchSettings } from '@lovenza/types';
import { isSupabaseConfigured } from '@/lib/env';
import { supabaseServer } from '@/lib/supabase/server';

const DEFAULT_BRAND: BrandSettings = { name: 'Lovenza', tagline: 'Conexiones reales cerca de ti', logo_url: null, support_email: null };

/** Ajustes públicos de app_settings (marca, búsqueda, comercio). Con valores por defecto si no hay backend. */
export const getPublicSettings = cache(async () => {
  const out: { brand: BrandSettings; search: SearchSettings | null; commerce: CommerceSettings | null } = {
    brand: DEFAULT_BRAND, search: null, commerce: null,
  };
  if (!isSupabaseConfigured) return out;
  try {
    const supabase = await supabaseServer();
    const { data } = await supabase.from('app_settings').select('key, value').in('key', ['brand', 'search', 'commerce']);
    for (const row of data ?? []) {
      if (row.key === 'brand') out.brand = { ...DEFAULT_BRAND, ...(row.value as BrandSettings) };
      if (row.key === 'search') out.search = row.value as SearchSettings;
      if (row.key === 'commerce') out.commerce = row.value as CommerceSettings;
    }
  } catch {
    // Backend caído: la página pública sigue funcionando con la marca por defecto.
  }
  return out;
});

export async function getBrand() {
  return (await getPublicSettings()).brand;
}
