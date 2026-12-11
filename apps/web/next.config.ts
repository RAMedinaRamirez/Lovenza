import type { NextConfig } from 'next';

// Protección: nunca compilar con una clave secreta en una variable pública (quedaría visible en el navegador).
const publicKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '').trim();
function jwtRole(key: string): string | undefined {
  try { return JSON.parse(Buffer.from(key.split('.')[1] ?? '', 'base64url').toString()).role; } catch { return undefined; }
}
if (publicKey.startsWith('sb_secret_') || jwtRole(publicKey) === 'service_role') {
  throw new Error('NEXT_PUBLIC_SUPABASE_ANON_KEY contiene una clave SECRETA (sb_secret_ / service_role). Usa la clave publishable (sb_publishable_) o anon.');
}

const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'geolocation=(self), camera=(self), microphone=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
];

const config: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@lovenza/types', '@lovenza/ui', '@lovenza/utils', '@lovenza/validation'],
  poweredByHeader: false,
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }, { key: 'Service-Worker-Allowed', value: '/' }] },
    ];
  },
};

export default config;
