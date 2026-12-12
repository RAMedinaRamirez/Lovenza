'use client';

export function ThemeToggle() {
  const toggle = () => {
    const dark = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', dark);
    try { localStorage.setItem('lz_theme', dark ? 'dark' : 'light'); } catch {}
  };
  return (
    <button type="button" onClick={toggle} className="btn-ghost h-11 w-11 px-0" aria-label="Cambiar entre modo claro y oscuro">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
    </button>
  );
}
