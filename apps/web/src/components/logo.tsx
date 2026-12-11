import Link from 'next/link';

/** Logotipo: usa logo_url de app_settings.brand si existe; si no, el monograma. */
export function Logo({ name, logoUrl, href = '/' }: { name: string; logoUrl?: string | null; href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2" aria-label={`${name}, inicio`}>
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt="" className="h-8 w-8 rounded-xl" />
      ) : (
        <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-600 font-display text-lg text-white">
          {name.slice(0, 1)}
        </span>
      )}
      <span className="font-display text-xl text-brand-600 dark:text-brand-300">{name}</span>
    </Link>
  );
}
