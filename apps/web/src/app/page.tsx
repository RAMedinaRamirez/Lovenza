import Link from 'next/link';
import { getDictionary } from '@/lib/i18n';
import { getBrand } from '@/lib/settings';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import { HeroMap } from '@/components/hero-map';

// Portadas ilustrativas (no son personas reales): muestran la diversidad de perfiles.
const COVERS = [
  { initial: 'C', name: 'Camila, 28', meta: 'Mujer · Bisexual', want: 'Pareja estable', tone: 'from-ink-800 via-brand-900 to-ink-900' },
  { initial: 'S', name: 'Sam, 27', meta: 'No binarie · elle', want: 'Amistad y planes', tone: 'from-brand-900 via-ink-800 to-ink-900' },
  { initial: 'A', name: 'Alejo, 31', meta: 'Hombre · Gay', want: 'Citas', tone: 'from-ink-700 via-ink-900 to-brand-900' },
  { initial: 'L', name: 'Luciana, 29', meta: 'Mujer trans', want: 'Algo casual', tone: 'from-ink-900 via-brand-900 to-ink-800' },
];

export default async function Home() {
  const [{ t }, brand] = await Promise.all([getDictionary(), getBrand()]);
  return (
    <>
      <SiteHeader />
      <main>
        {/* Portada */}
        <section className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 md:pt-16">
          <div className="flex items-center justify-between gap-4 border-y border-ink-900 py-2 dark:border-brand-500/60">
            <span className="kicker">{t.hero.edition}</span>
            <span className="hidden text-[11px] uppercase tracking-[0.28em] text-ink-500 sm:inline dark:text-ink-300">{brand.tagline}</span>
          </div>
          <div className="grid items-end gap-10 py-10 md:grid-cols-[1.2fr_1fr] md:py-16">
            <div className="flex flex-col gap-8">
              <h1 className="font-display text-6xl leading-[0.95] tracking-tight sm:text-8xl">
                {t.hero.title}
                <br />
                <em className="text-brand-600 dark:text-brand-300">{t.hero.titleItalic}</em>
              </h1>
              <p className="max-w-lg text-lg leading-relaxed text-ink-700 dark:text-ink-100">{t.hero.subtitle}</p>
              <div className="flex flex-wrap gap-3">
                <Link href="/registro" className="btn-primary h-12">{t.hero.cta}</Link>
                <Link href="/ingresar" className="btn-secondary h-12">{t.hero.ctaSecondary}</Link>
              </div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-ink-500 dark:text-ink-300">{t.hero.note}</p>
            </div>
            <HeroMap />
          </div>
        </section>

        {/* Manifiesto */}
        <section className="bg-ink-900 text-white">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 md:grid-cols-[1fr_1.4fr]">
            <div>
              <p className="kicker text-brand-300">{t.manifesto.kicker}</p>
              <h2 className="mt-4 font-display text-5xl italic leading-tight text-brand-300 sm:text-6xl">{t.manifesto.title}</h2>
            </div>
            <p className="self-end font-display text-2xl leading-relaxed text-ink-100 sm:text-3xl">{t.manifesto.text}</p>
          </div>
          <div className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <div className="grid grid-cols-2 gap-px bg-brand-500/30 md:grid-cols-4">
            {COVERS.map((c) => (
              <figure key={c.name} className={`relative aspect-[3/4] overflow-hidden bg-gradient-to-b ${c.tone}`} aria-hidden="true">
                <span className="absolute inset-0 flex items-center justify-center font-display text-[9rem] italic leading-none text-brand-500/25">{c.initial}</span>
                <span className="absolute left-3 top-3 border border-brand-500/60 px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] text-brand-300">{c.want}</span>
                <figcaption className="absolute inset-x-3 bottom-3 border-t border-brand-500/50 pt-2">
                  <p className="font-display text-xl italic">{c.name}</p>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-ink-300">{c.meta}</p>
                </figcaption>
              </figure>
            ))}
          </div>
          </div>
        </section>

        {/* Cómo funciona */}
        <section id="como-funciona" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="font-display text-4xl sm:text-5xl">{t.how.title}</h2>
          <div className="rule mt-6" />
          <ol className="grid md:grid-cols-3">
            {t.how.steps.map(([title, text], i) => (
              <li key={title} className="border-b border-ink-100 py-8 md:border-b-0 md:border-r md:px-8 md:first:pl-0 md:last:border-r-0 dark:border-ink-700">
                <span className="font-display text-6xl italic text-brand-500">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-4 font-display text-2xl">{title}</h3>
                <p className="muted mt-3 leading-relaxed">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Beneficios */}
        <section className="bg-ink-50 dark:bg-ink-800/50">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <h2 className="max-w-2xl font-display text-4xl leading-tight sm:text-5xl">{t.benefits.title}</h2>
            <div className="mt-12 grid gap-px bg-ink-300/60 sm:grid-cols-2 lg:grid-cols-4 dark:bg-ink-700">
              {t.benefits.items.map(([title, text]) => (
                <div key={title} className="bg-ink-50 p-6 dark:bg-ink-900">
                  <div className="h-px w-10 bg-brand-500" />
                  <h3 className="mt-5 text-xs font-semibold uppercase tracking-[0.2em]">{title}</h3>
                  <p className="muted mt-3 text-sm leading-relaxed">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Cita */}
        <section className="mx-auto max-w-4xl px-4 py-24 text-center sm:px-6">
          <p className="font-display text-7xl leading-none text-brand-500" aria-hidden="true">“</p>
          <blockquote className="font-display text-3xl italic leading-snug sm:text-5xl">{t.quote.text}</blockquote>
          <p className="kicker mt-8">{t.quote.by}</p>
        </section>

        {/* Seguridad */}
        <section id="seguridad" className="bg-ink-900 text-white">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 md:grid-cols-2">
            <h2 className="font-display text-4xl sm:text-5xl">{t.safety.title}</h2>
            <ul className="flex flex-col">
              {t.safety.items.map((s, i) => (
                <li key={s} className="flex gap-5 border-b border-brand-500/30 py-5 first:pt-0">
                  <span className="font-display text-xl italic text-brand-300">{String(i + 1).padStart(2, '0')}</span>
                  <span className="text-ink-100">{s}</span>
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
                  <span aria-hidden="true" className="text-2xl text-brand-500 transition group-open:rotate-45">+</span>
                </summary>
                <p className="muted mt-3 leading-relaxed">{a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Llamado final */}
        <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
          <div className="flex flex-col items-start gap-6 border border-brand-500 bg-ink-900 p-8 text-white sm:flex-row sm:items-center sm:justify-between sm:p-14">
            <h2 className="font-display text-4xl italic text-brand-300">{brand.tagline}</h2>
            <Link href="/registro" className="btn-gold h-12">{t.nav.signup}</Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
