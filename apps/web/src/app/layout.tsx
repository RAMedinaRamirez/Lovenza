import type { Metadata, Viewport } from 'next';
import { Inter, Fraunces } from 'next/font/google';
import { getBrand } from '@/lib/settings';
import { getLocale } from '@/lib/i18n';
import { ServiceWorker } from '@/components/service-worker';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces', weight: ['600'], display: 'swap' });

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBrand();
  return {
    title: { default: `${brand.name} · ${brand.tagline}`, template: `%s · ${brand.name}` },
    description: 'Conexiones sociales entre personas adultas por geolocalización, con privacidad de ubicación.',
    applicationName: brand.name,
    appleWebApp: { capable: true, title: brand.name, statusBarStyle: 'default' },
    icons: { icon: '/icons/192', apple: '/icons/180' },
  };
}

export const viewport: Viewport = {
  themeColor: [{ media: '(prefers-color-scheme: light)', color: '#ffffff' }, { media: '(prefers-color-scheme: dark)', color: '#121218' }],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

// Aplica el tema guardado antes de pintar para evitar parpadeos.
const themeScript = `try{var t=localStorage.getItem('lz_theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${inter.variable} ${fraunces.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh font-sans">
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
