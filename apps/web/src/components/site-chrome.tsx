import Link from 'next/link';
import { getBrand } from '@/lib/settings';
import { getDictionary } from '@/lib/i18n';
import { Logo } from './logo';
import { LanguageSwitcher } from './language-switcher';
import { ThemeToggle } from './theme-toggle';

export async function SiteHeader() {
  const [{ t, locale }, brand] = await Promise.all([getDictionary(), getBrand()]);
  return (
    <header className="sticky top-0 z-30 border-b border-ink-100/70 bg-paper/90 backdrop-blur dark:border-ink-800 dark:bg-ink-900/90">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2 sm:px-6">
        <Logo name={brand.name} logoUrl={brand.logo_url} />
        <nav aria-label="Principal" className="hidden items-center gap-1 md:flex">
          <a href="/#como-funciona" className="btn-ghost whitespace-nowrap">{t.nav.how}</a>
          <a href="/#seguridad" className="btn-ghost">{t.nav.safety}</a>
          <a href="/#preguntas" className="btn-ghost">{t.nav.faq}</a>
        </nav>
        <div className="flex items-center gap-1">
          <div className="hidden items-center gap-1 sm:flex">
            <LanguageSwitcher current={locale} />
            <ThemeToggle />
          </div>
          <Link href="/ingresar" className="btn-ghost whitespace-nowrap">{t.nav.login}</Link>
          <Link href="/registro" className="btn-primary hidden whitespace-nowrap sm:inline-flex">{t.nav.signup}</Link>
        </div>
      </div>
    </header>
  );
}

export async function SiteFooter() {
  const [{ t, locale }, brand] = await Promise.all([getDictionary(), getBrand()]);
  return (
    <footer className="border-t border-ink-100 dark:border-ink-800">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
        <Logo name={brand.name} logoUrl={brand.logo_url} />
        <nav aria-label="Legal" className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <Link href="/legal/privacidad" className="muted hover:text-brand-600">{t.footer.privacy}</Link>
          <Link href="/legal/terminos" className="muted hover:text-brand-600">{t.footer.terms}</Link>
          <Link href="/contacto" className="muted hover:text-brand-600">{t.footer.contact}</Link>
        </nav>
        <div className="flex items-center gap-1 sm:hidden">
          <LanguageSwitcher current={locale} />
          <ThemeToggle />
        </div>
        <p className="muted text-sm">© {new Date().getFullYear()} {brand.name}. {t.footer.rights}</p>
      </div>
    </footer>
  );
}
