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
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 md:py-24">
          <div className="flex flex-col gap-6">
            <span className="w-fit rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-700 dark:bg-brand-900 dark:text-brand-100">{t.hero.eyebrow}</span>
            <h1 className="font-display text-4xl leading-tight sm:text-6xl">{t.hero.title}</h1>
            <p className="muted max-w-xl text-lg leading-relaxed">{t.hero.subtitle}</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/registro/mujer" className="btn-primary h-12 px-6 text-base">{t.hero.ctaWoman}</Link>
              <Link href="/registro/hombre" className="btn-secondary h-12 px-6 text-base">{t.hero.ctaMan}</Link>
            </div>
            <p className="muted text-sm">{t.hero.note}</p>
          </div>
          <HeroMap />
        </section>

        <section id="como-funciona" className="bg-ink-50 py-16 dark:bg-ink-800/40">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="font-display text-3xl sm:text-4xl">{t.how.title}</h2>
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              {[{ title: t.how.women, steps: t.how.w }, { title: t.how.men, steps: t.how.m }].map((col) => (
                <div key={col.title} className="card">
                  <h3 className="text-lg font-semibold">{col.title}</h3>
                  <ol className="mt-4 flex flex-col gap-4">
                    {col.steps.map((s, i) => (
                      <li key={s} className="flex gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">{i + 1}</span>
                        <span className="pt-1">{s}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="font-display text-3xl sm:text-4xl">{t.benefits.title}</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {t.benefits.items.map(([title, text]) => (
              <div key={title} className="card">
                <h3 className="font-semibold">{title}</h3>
                <p className="muted mt-2 text-sm leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="seguridad" className="bg-brand-900 py-16 text-white">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 md:grid-cols-2">
            <h2 className="font-display text-3xl sm:text-4xl">{t.safety.title}</h2>
            <ul className="flex flex-col gap-4">
              {t.safety.items.map((s) => (
                <li key={s} className="flex gap-3">
                  <svg className="mt-0.5 h-5 w-5 shrink-0 text-gold-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
                  <span className="text-brand-50">{s}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="preguntas" className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
          <h2 className="font-display text-3xl sm:text-4xl">{t.faq.title}</h2>
          <div className="mt-8 flex flex-col gap-3">
            {t.faq.items.map(([q, a]) => (
              <details key={q} className="card group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                  {q}
                  <span aria-hidden="true" className="text-brand-600 transition group-open:rotate-45">+</span>
                </summary>
                <p className="muted mt-3 leading-relaxed">{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <div className="flex flex-col items-start gap-4 rounded-[2rem] bg-brand-600 p-8 text-white sm:flex-row sm:items-center sm:justify-between sm:p-12">
            <h2 className="font-display text-3xl">{brand.tagline}</h2>
            <Link href="/registro" className="btn h-12 bg-white px-6 text-base text-brand-700 hover:bg-brand-50">{t.nav.signup}</Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
