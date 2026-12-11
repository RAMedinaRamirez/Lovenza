// Ilustración de portada: un mapa abstracto nocturno con zonas aproximadas (no son datos reales).
export function HeroMap() {
  const pins = [
    { x: 60, y: 32, l: 'V', ok: true }, { x: 76, y: 18, l: 'S', ok: false }, { x: 32, y: 56, l: 'A', ok: true }, { x: 24, y: 24, l: 'L', ok: true },
  ];
  return (
    <div className="relative aspect-[4/5] w-full overflow-hidden bg-ink-900 text-white ring-1 ring-brand-500/40" aria-hidden="true">
      <svg viewBox="0 0 100 125" className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
        <defs>
          <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
            <path d="M10 0H0V10" fill="none" stroke="#c9a24a" strokeOpacity="0.08" strokeWidth="0.3" />
          </pattern>
        </defs>
        <rect width="100" height="125" fill="url(#grid)" />
        <path d="M-5 40 L105 70" stroke="#c9a24a" strokeOpacity="0.35" strokeWidth="0.6" />
        <path d="M30 -5 L52 130" stroke="#c9a24a" strokeOpacity="0.35" strokeWidth="0.8" />
        <path d="M-5 95 L105 85" stroke="#c9a24a" strokeOpacity="0.25" strokeWidth="0.5" />
        <path d="M80 -5 L70 130" stroke="#c9a24a" strokeOpacity="0.25" strokeWidth="0.4" />
        <path d="M70 0 C 80 30, 90 40, 100 45" fill="none" stroke="#c9a24a" strokeOpacity="0.3" strokeWidth="0.4" strokeDasharray="1 1" />
      </svg>
      {pins.map((p) => (
        <div key={p.l} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
          <div className="absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-brand-500/50 bg-brand-500/5" />
          <div className={`relative flex h-11 w-11 items-center justify-center rounded-full border-2 bg-ink-800 font-display text-lg italic text-brand-300 ${p.ok ? 'border-brand-500' : 'border-ink-500'}`}>{p.l}</div>
        </div>
      ))}
      <div className="absolute left-5 top-5 kicker text-brand-300">Bogotá · Chapinero</div>
      <div className="absolute inset-x-5 bottom-5 border-t border-brand-500/50 pt-4">
        <p className="font-display text-3xl italic">Valentina, 30</p>
        <p className="mt-1 text-[11px] uppercase tracking-[0.25em] text-ink-300">A menos de 5 km · Disponible ahora</p>
      </div>
    </div>
  );
}
