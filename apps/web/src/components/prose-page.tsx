import { SiteFooter, SiteHeader } from './site-chrome';

export function ProsePage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="font-display text-4xl">{title}</h1>
        <div className="mt-8 flex flex-col gap-4 leading-relaxed [&_h2]:mt-6 [&_h2]:text-xl [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc">{children}</div>
      </main>
      <SiteFooter />
    </>
  );
}

export function DraftNotice() {
  return (
    <p className="rounded-2xl bg-soon/15 p-4 text-sm">
      Borrador para la demostración. Debe revisarlo un abogado en Colombia (Ley 1581 de 2012 y normas de comercio electrónico) antes de publicar.
    </p>
  );
}
