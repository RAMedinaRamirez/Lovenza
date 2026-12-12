import Link from 'next/link';
import { getDictionary } from '@/lib/i18n';
import { getBrand } from '@/lib/settings';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import { HeroMap } from '@/components/hero-map';

export default async function Home() {
  const [{ t }, brand] = await Promise.all([getDictionary(), getBrand()]);
  return (
    <>
      <SiteHeader />
      <main>
        {/* Portada */}
        <section className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 md:pt-16">
          <p className="kicker border-b border-ink-900 pb-2 dark:border-brand-500/60">{brand.tagline}</p>
          <div className="grid items-end gap-10 py-10 md:grid-cols-[1.2fr_1fr] md:py-16">
            <div className="flex flex-col gap-8">
              <h1 className="font-display text-[2.6rem] leading-[0.95] tracking-tight sm:text-7xl">
                {t.hero.title}
                <br />
                <em className="text-brand-600 dark:text-brand-300">{t.hero.titleItalic}</em>
              </h1>
              <p className="max-w-lg text-lg leading-relaxed text-ink-700 dark:text-ink-100">{t.hero.subtitle}</p>
              <div className="flex flex-wrap gap-3">
                <Link href="/registro" className="btn-primary h-12">{t.hero.cta}</Link>
                <Link href="/ingresar" className="btn-secondary h-12">{t.hero.ctaSecondary}</Link>
              </div>
              <p className="muted text-sm">{t.hero.note}</p>
            </div>
            <HeroMap />
          </div>
        </section>

        {/* Para quién es */}
        <section className="bg-ink-900 text-white dark:bg-ink-800">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 md:grid-cols-[1fr_1.4fr]">
            <div>
              <p className="kicker text-brand-300">{t.manifesto.kicker}</p>
              <h2 className="mt-4 font-display text-5xl italic leading-tight text-brand-300 sm:text-6xl">{t.manifesto.title}</h2>
            </div>
            <p className="self-end font-display text-2xl leading-relaxed text-ink-100 sm:text-3xl">{t.manifesto.text}</p>
          </div>
        </section>

        {/* Cómo funciona */}
        <section id="como-funciona" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="font-display text-4xl sm:text-5xl">{t.how.title}</h2>
          <div className="rule mt-6" />
          <ol className="grid md:grid-cols-3">
            {t.how.steps.map(([title, text], i) => (
              <li key={title} className="border-b border-ink-100 py-8 md:border-b-0 md:border-r md:px-8 md:first:pl-0 md:last:border-r-0 dark:border-ink-700">
                <span className="font-display text-6xl italic text-brand-600 dark:text-brand-300">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-4 font-display text-2xl">{title}</h3>
                <p className="muted mt-3 leading-relaxed">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Seguridad */}
        <section id="seguridad" className="bg-ink-50 dark:bg-ink-800">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 md:grid-cols-2">
            <h2 className="font-display text-4xl sm:text-5xl">{t.safety.title}</h2>
            <ul className="flex flex-col">
              {t.safety.items.map(([title, text]) => (
                <li key={title} className="border-b border-ink-300/70 py-5 first:pt-0 dark:border-ink-700">
                  <h3 className="font-display text-xl">{title}</h3>
                  <p className="mt-2 leading-relaxed text-ink-700 dark:text-ink-100">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Preguntas */}
        <section id="preguntas" className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
          <h2 className="font-display text-4xl sm:text-5xl">{t.faq.title}</h2>
          <div className="rule mt-6" />
          <div className="flex flex-col">
            {t.faq.items.map(([q, a]) => (
              <details key={q} className="group border-b border-ink-100 py-5 dark:border-ink-700">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-xl">
                  {q}
                  <span aria-hidden="true" className="text-2xl text-brand-600 transition group-open:rotate-45 dark:text-brand-300">+</span>
                </summary>
                <p className="muted mt-3 leading-relaxed">{a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Llamado final */}
        <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
          <div className="flex flex-col items-start gap-6 border border-brand-500 bg-ink-900 p-8 text-white dark:bg-ink-800 sm:flex-row sm:items-center sm:justify-between sm:p-14">
            <h2 className="font-display text-4xl italic text-brand-300">{brand.tagline}</h2>
            <Link href="/registro" className="btn-gold h-12">{t.nav.signup}</Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
