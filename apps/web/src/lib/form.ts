export type FormState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string>; message?: string };

/** Primer mensaje de error por campo a partir de un ZodError. */
export function fieldErrorsFrom(issues: { path: (string | number)[]; message: string }[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const k = String(i.path[0] ?? 'form');
    out[k] ??= i.message;
  }
  return out;
}

/** Solo permite redirecciones internas (evita open redirects). */
export function safeNext(next: string | null | undefined, fallback = '/app'): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return fallback;
  return next;
}
