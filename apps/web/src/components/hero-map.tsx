// Ilustración de la página principal: un mapa abstracto con zonas aproximadas (no datos reales).
export function HeroMap() {
  const pins = [
    { x: 58, y: 34, l: 'V', ok: true }, { x: 72, y: 20, l: 'C', ok: false }, { x: 34, y: 58, l: 'M', ok: true }, { x: 24, y: 26, l: 'I', ok: true },
  ];
  return (
    <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[2rem] bg-[#eef0ec] shadow-xl dark:bg-ink-800" aria-hidden="true">
      <svg viewBox="0 0 100 125" className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
        <path d="M70 0 C 80 30, 90 40, 100 45 L100 0 Z" className="fill-[#dce8d6] dark:fill-ink-700" />
        <path d="M-5 40 L105 70" stroke="white" strokeWidth="3" className="dark:stroke-ink-900" />
        <path d="M30 -5 L52 130" stroke="white" strokeWidth="3.5" className="dark:stroke-ink-900" />
        <path d="M-5 95 L105 85" stroke="white" strokeWidth="2.5" className="dark:stroke-ink-900" />
        <path d="M80 -5 L70 130" stroke="white" strokeWidth="2" className="dark:stroke-ink-900" />
      </svg>
      {pins.map((p) => (
        <div key={p.l} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
          <div className="absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-brand-500/40 bg-brand-500/10" />
          <div className={`relative flex h-12 w-12 items-center justify-center rounded-full border-[3px] bg-brand-500 font-bold text-white shadow-lg ${p.ok ? 'border-ok' : 'border-soon'}`}>{p.l}</div>
        </div>
      ))}
      <div className="absolute inset-x-4 bottom-4 flex items-center gap-3 rounded-3xl bg-white p-3 shadow-lg dark:bg-ink-900">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-100 font-display text-2xl text-brand-600">V</div>
        <div>
          <p className="font-semibold">Valentina, 30</p>
          <p className="muted text-sm">A menos de 5 km · Disponible ahora</p>
        </div>
      </div>
    </div>
  );
}
