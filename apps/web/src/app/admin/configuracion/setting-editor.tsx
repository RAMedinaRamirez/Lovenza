'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { errorMessage } from '@lovenza/utils';
import { supabaseBrowser } from '@/lib/supabase/client';

export function SettingEditor({ settingKey, value, description, isPublic }: { settingKey: string; value: unknown; description: string | null; isPublic: boolean }) {
  const router = useRouter();
  const initial = JSON.stringify(value, null, 2);
  const [text, setText] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function save() {
    let parsed: unknown;
    try { parsed = JSON.parse(text); } catch { setMsg({ ok: false, text: 'JSON no válido.' }); return; }
    setBusy(true); setMsg(null);
    const { error } = await supabaseBrowser().rpc('admin_update_setting', { p_key: settingKey, p_value: parsed });
    setBusy(false);
    if (error) setMsg({ ok: false, text: errorMessage(error.message) }); else { setMsg({ ok: true, text: 'Guardado.' }); router.refresh(); }
  }
  return (
    <div className="card flex flex-col gap-2 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <code className="font-semibold">{settingKey}</code>
        {isPublic && <span className="chip">Pública</span>}
        <span className="muted text-sm">{description}</span>
      </div>
      <textarea aria-label={`Valor de ${settingKey}`} className="input min-h-28 font-mono text-xs" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
      <div className="flex items-center gap-2">
        <button type="button" className="btn-primary h-9 text-sm" disabled={busy || text === initial} onClick={save}>Guardar</button>
        {text !== initial && <button type="button" className="btn-ghost h-9 text-sm" onClick={() => { setText(initial); setMsg(null); }}>Deshacer</button>}
        {msg && <span role={msg.ok ? 'status' : 'alert'} className={`text-sm ${msg.ok ? 'text-ok-text' : 'text-brand-700'}`}>{msg.text}</span>}
      </div>
    </div>
  );
}
