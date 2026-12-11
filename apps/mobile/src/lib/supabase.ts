import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

function normalizeUrl(raw?: string) {
  let v = (raw ?? '').trim();
  if (!v) return '';
  if (!/^https?:\/\//i.test(v)) v = `https://${v}`;
  try { return new URL(v).origin; } catch { return ''; }
}

export const SUPABASE_URL = normalizeUrl(process.env.EXPO_PUBLIC_SUPABASE_URL);
const KEY = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '').trim();
export const WEB_URL = (process.env.EXPO_PUBLIC_WEB_URL ?? '').trim();
export const isConfigured = Boolean(SUPABASE_URL && KEY && !KEY.startsWith('sb_secret_'));

export const supabase = createClient(SUPABASE_URL || 'https://invalid.local', KEY || 'missing', {
  auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
});

// Refresca el token solo mientras la app está en primer plano.
AppState.addEventListener('change', (s) => {
  if (s === 'active') supabase.auth.startAutoRefresh(); else supabase.auth.stopAutoRefresh();
});

/** URLs firmadas (1 h) para fotos del bucket privado. */
export async function signPhotos(paths: (string | null | undefined)[], bucket = 'profile-photos') {
  const unique = [...new Set(paths.filter((p): p is string => !!p))];
  if (!unique.length) return {} as Record<string, string>;
  const { data } = await supabase.storage.from(bucket).createSignedUrls(unique, 3600);
  const out: Record<string, string> = {};
  for (const d of data ?? []) if (d.signedUrl && d.path) out[d.path] = d.signedUrl;
  return out;
}
