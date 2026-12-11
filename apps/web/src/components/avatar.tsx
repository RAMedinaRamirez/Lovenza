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
