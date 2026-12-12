'use client';
import { useRef, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { reportSchema } from '@lovenza/validation';

const REASONS: [string, string][] = [
  ['harassment', 'Acoso'], ['threat', 'Amenazas'], ['spam', 'Spam'], ['fake_profile', 'Perfil falso'],
  ['underage', 'Posible menor de edad'], ['inappropriate_content', 'Contenido inapropiado'], ['scam', 'Estafa'], ['other', 'Otro'],
];

export function ReportButton({ targetUserId, messageId, eventId, label = 'Reportar', className = 'btn-ghost' }: { targetUserId: string; messageId?: string; eventId?: string; label?: string; className?: string }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(form: FormData) {
    const me = (await supabaseBrowser().auth.getUser()).data.user;
    const parsed = reportSchema.safeParse({ target_user_id: targetUserId, message_id: messageId, event_id: eventId, reason: form.get('reason'), details: String(form.get('details') ?? '') || undefined });
    if (!parsed.success || !me) { setErr('Elige un motivo.'); return; }
    const { error } = await supabaseBrowser().from('reports').insert({ ...parsed.data, reporter_id: me.id });
    if (error) setErr('No se pudo enviar el reporte.'); else setDone(true);
  }

  return (
    <>
      <button type="button" className={className} onClick={() => { setDone(false); setErr(null); dlg.current?.showModal(); }}>{label}</button>
      <dialog ref={dlg} className="m-auto w-[min(92vw,420px)] rounded-sm p-0 backdrop:bg-ink-900/50 dark:bg-ink-800 dark:text-ink-50">
        {done ? (
          <div className="flex flex-col gap-4 p-6">
            <p className="font-semibold">Gracias. Nuestro equipo revisará el reporte.</p>
            <button type="button" className="btn-primary" onClick={() => dlg.current?.close()}>Cerrar</button>
          </div>
        ) : (
          <form action={submit} className="flex flex-col gap-4 p-6">
            <h2 className="text-lg font-semibold">¿Qué está pasando?</h2>
            <fieldset className="flex flex-col gap-2">
              <legend className="sr-only">Motivo</legend>
              {REASONS.map(([v, l]) => (
                <label key={v} className="flex min-h-11 items-center gap-3 rounded-sm border border-ink-100 px-3 dark:border-ink-700">
                  <input type="radio" name="reason" value={v} className="accent-brand-600" required />{l}
                </label>
              ))}
            </fieldset>
            <label className="label" htmlFor="details">Detalles (opcional)</label>
            <textarea id="details" name="details" maxLength={1000} rows={3} className="input py-2" />
            {err && <p className="text-sm text-brand-600" role="alert">{err}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-ghost" onClick={() => dlg.current?.close()}>Cancelar</button>
              <button type="submit" className="btn-primary">Enviar reporte</button>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}
