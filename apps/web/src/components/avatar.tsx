/* eslint-disable @next/next/no-img-element */
export function Avatar({ name, url, size = 48, ring }: { name: string; url?: string | null; size?: number; ring?: 'now' | 'soon' | null }) {
  const ringCls = ring === 'now' ? 'ring-[3px] ring-ok' : ring === 'soon' ? 'ring-[3px] ring-soon' : '';
  return url ? (
    <img src={url} alt="" width={size} height={size} className={`shrink-0 rounded-full object-cover ${ringCls}`} style={{ width: size, height: size }} />
  ) : (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full bg-ink-900 font-display italic text-brand-300 ${ringCls}`} style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

export function AvailabilityBadge({ status }: { status: string | null | undefined }) {
  if (status === 'available_now') return <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ok-text dark:text-ok"><span className="h-2 w-2 rounded-full bg-ok" />Disponible ahora</span>;
  if (status === 'available_soon') return <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8a5a12] dark:text-soon"><span className="h-2 w-2 rounded-full bg-soon" />Disponible pronto</span>;
  return null;
}

/** Insignia de selfie verificada por el equipo. */
export function VerifiedBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-600 dark:text-brand-300" title="Selfie verificada por el equipo">
      <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path fill="#C9A24A" d="M12 1l2.6 2.2 3.4-.4.9 3.3 3 1.7-1.3 3.2 1.3 3.2-3 1.7-.9 3.3-3.4-.4L12 23l-2.6-2.2-3.4.4-.9-3.3-3-1.7L3.4 13 2.1 9.8l3-1.7.9-3.3 3.4.4z" /><path d="M8 12.5l2.7 2.7L16.5 9.5" fill="none" stroke="#0c0c0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      {compact ? <span className="sr-only">Verificado</span> : 'Verificado'}
    </span>
  );
}
