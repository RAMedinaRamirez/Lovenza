'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { validateImageFile } from '@lovenza/validation';
import { supabaseBrowser } from '@/lib/supabase/client';
import { Alert } from '@/components/form-bits';

type Photo = { id: string; storage_path: string; is_primary: boolean; position: number; moderation_status: string; url?: string };
const MOD: Record<string, string> = { pending: 'En revisión', approved: 'Aprobada', rejected: 'Rechazada' };
const MAX = 6;

export function PhotoManager({ userId, photos }: { userId: string; photos: Photo[] }) {
  const supabase = supabaseBrowser();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setErr(null);
    const list = [...files].slice(0, MAX - photos.length);
    for (const f of list) { const p = validateImageFile(f); if (p) { setErr(p); return; } }
    setBusy(true);
    let position = photos.length;
    for (const f of list) {
      const ext = f.type === 'image/png' ? 'png' : f.type === 'image/webp' ? 'webp' : 'jpg';
      const path = `${userId}/${crypto.randomUUID()}.${ext}`;
      const up = await supabase.storage.from('profile-photos').upload(path, f, { contentType: f.type, upsert: false });
      if (up.error) { console.error('upload', up.error); setErr(`No se pudo subir una de las fotos (${up.error.message}).`); break; }
      const isPrimary = !photos.some((p) => p.is_primary) && position === photos.length;
      const { error } = await supabase.from('profile_photos').insert({ user_id: userId, storage_path: path, is_primary: isPrimary, position });
      if (error) { await supabase.storage.from('profile-photos').remove([path]); setErr(`No se pudo guardar la foto (${error.code ?? ''} ${error.message}).`); break; }
      position++;
    }
    setBusy(false); router.refresh();
  }

  async function makePrimary(id: string) {
    setBusy(true);
    await supabase.from('profile_photos').update({ is_primary: false }).eq('user_id', userId).eq('is_primary', true);
    await supabase.from('profile_photos').update({ is_primary: true }).eq('id', id);
    setBusy(false); router.refresh();
  }

  async function remove(p: Photo) {
    if (!window.confirm('¿Eliminar esta foto?')) return;
    setBusy(true);
    await supabase.from('profile_photos').delete().eq('id', p.id);
    await supabase.storage.from('profile-photos').remove([p.storage_path]);
    setBusy(false); router.refresh();
  }

  return (
    <section className="flex flex-col gap-3" aria-label="Fotografías">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Fotografías</h2>
        <span className="muted text-sm">{photos.length}/{MAX}</span>
      </div>
      {err && <Alert>{err}</Alert>}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {photos.map((p) => (
          <li key={p.id} className="card flex flex-col gap-2 p-2">
            <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-ink-50 dark:bg-ink-700">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.url && <img src={p.url} alt="" className="h-full w-full object-cover" />}
              {p.is_primary && <span className="absolute left-2 top-2 rounded-full bg-brand-600 px-2 py-0.5 text-xs font-bold text-white">Principal</span>}
              <span className="absolute bottom-2 left-2 rounded-full bg-white/90 px-2 py-0.5 text-xs text-ink-900">{MOD[p.moderation_status]}</span>
            </div>
            <div className="flex gap-1">
              {!p.is_primary && <button type="button" className="btn-ghost flex-1 px-2 text-xs" disabled={busy} onClick={() => makePrimary(p.id)}>Hacer principal</button>}
              <button type="button" className="btn-ghost flex-1 px-2 text-xs" disabled={busy} onClick={() => remove(p)}>Eliminar</button>
            </div>
          </li>
        ))}
        {photos.length < MAX && (
          <li>
            <label className="card flex aspect-[4/5] cursor-pointer flex-col items-center justify-center gap-2 border-dashed text-center text-sm hover:border-brand-300">
              <span className="text-3xl text-brand-600" aria-hidden="true">+</span>
              {busy ? 'Subiendo…' : 'Añadir fotos'}
              <span className="muted text-xs">JPG, PNG o WebP · máx. 8 MB</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" disabled={busy} onChange={(e) => upload(e.target.files)} />
            </label>
          </li>
        )}
      </ul>
      <p className="muted text-xs">Cada foto se revisa antes de mostrarse. No subas fotos de otras personas ni con datos personales visibles.</p>
    </section>
  );
}
