'use client';
import { useFormStatus } from 'react-dom';

export function SubmitButton({ children, className = 'btn-primary w-full' }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" className={className} disabled={pending} aria-busy={pending}>{pending ? 'Un momento…' : children}</button>;
}

export function Field({ label, name, error, hint, children }: { label: string; name: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      {children}
      {hint && !error && <p className="muted mt-1 text-xs">{hint}</p>}
      {error && <p id={`${name}-error`} className="mt-1 text-sm text-danger dark:text-red-300" role="alert">{error}</p>}
    </div>
  );
}

export function Alert({ kind = 'error', children }: { kind?: 'error' | 'ok' | 'info'; children: React.ReactNode }) {
  const cls = kind === 'error' ? 'border-l-2 border-danger bg-red-50 text-danger dark:bg-red-950/40 dark:text-red-200'
    : kind === 'ok' ? 'border-l-2 border-ok bg-ok/10 text-ok-text dark:text-ok' : 'border-l-2 border-brand-500 bg-ink-50 text-ink-700 dark:bg-ink-800 dark:text-ink-100';
  return <div role={kind === 'error' ? 'alert' : 'status'} className={`px-4 py-3 text-sm ${cls}`}>{children}</div>;
}
