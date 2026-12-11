// Variables públicas (se incrustan en el navegador). Nunca pongas aquí claves secretas.

/** Acepta la URL con espacios, comillas, barra final, sin https:// o solo el id del proyecto. */
export function normalizeSupabaseUrl(raw: string | undefined): string {
  let v = (raw ?? '').trim().replace(/^['"]|['"]$/g, '').trim();
  if (!v) return '';
  if (/^[a-z0-9]{15,30}$/i.test(v)) v = `${v}.supabase.co`; // solo el "project ref"
  if (!/^https?:\/\//i.test(v)) v = `https://${v}`;
  try {
    const u = new URL(v);
    return u.origin; // quita rutas como /rest/v1/ y la barra final
  } catch {
    return '';
  }
}

/** URL del sitio con https:// y sin barra final. */
export function normalizeSiteUrl(raw: string | undefined): string {
  let v = (raw ?? '').trim().replace(/^['"]|['"]$/g, '').trim();
  if (!v) return '';
  if (!/^https?:\/\//i.test(v)) v = `https://${v}`;
  try { return new URL(v).origin; } catch { return ''; }
}

const clean = (v: string | undefined) => (v ?? '').trim().replace(/^['"]|['"]$/g, '').trim();

export const env = {
  supabaseUrl: normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL),
  supabaseAnonKey: clean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  siteUrl: normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL) || 'http://localhost:3000',
  mapStyleUrl: clean(process.env.NEXT_PUBLIC_MAP_STYLE_URL) || 'https://tiles.openfreemap.org/styles/liberty',
};

export const isSupabaseConfigured = Boolean(env.supabaseUrl && env.supabaseAnonKey);
