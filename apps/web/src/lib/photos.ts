import type { SupabaseClient } from '@supabase/supabase-js';

/** URLs firmadas (1 h) para rutas del bucket privado. La política de Storage decide qué puede firmar cada usuario. */
export async function signPhotos(supabase: SupabaseClient, paths: (string | null | undefined)[]): Promise<Record<string, string>> {
  const unique = [...new Set(paths.filter((p): p is string => !!p))];
  if (!unique.length) return {};
  const { data } = await supabase.storage.from('profile-photos').createSignedUrls(unique, 3600);
  const out: Record<string, string> = {};
  for (const d of data ?? []) if (d.signedUrl && d.path) out[d.path] = d.signedUrl;
  return out;
}
