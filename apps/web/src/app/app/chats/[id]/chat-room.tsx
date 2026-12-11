'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { errorMessage, formatTime } from '@lovenza/utils';
import { validateImageFile } from '@lovenza/validation';
import { supabaseBrowser } from '@/lib/supabase/client';
import { Avatar } from '@/components/avatar';
import { Alert } from '@/components/form-bits';
import { IconBack, IconImage, IconSend } from '@/components/icons';
import { ReportButton } from '@/components/report-dialog';

type Msg = { id: string; sender_id: string; body: string | null; photo_path: string | null; moderation_status: string; created_at: string };
type Share = { id: string; expires_at: string } | null;

export function ChatRoom({ conversationId, me, isWoman, closed, other, initialMessages, incomingShare, outgoingShare }: {
  conversationId: string; me: string; isWoman: boolean; closed: boolean;
  other: { id: string; name: string; photoUrl?: string };
  initialMessages: Msg[]; incomingShare: Share; outgoingShare: Share;
}) {
  const supabase = supabaseBrowser();
  const router = useRouter();
  const [messages, setMessages] = useState<Msg[]>(initialMessages);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [shareMinutes, setShareMinutes] = useState(60);
  const [shared, setShared] = useState<{ lat: number; lng: number } | null>(null);
  const bottom = useRef<HTMLDivElement>(null);

  const merge = useCallback((incoming: Msg[]) => {
    setMessages((prev) => {
      const map = new Map(prev.map((m) => [m.id, m]));
      for (const m of incoming) map.set(m.id, m);
      return [...map.values()].sort((a, b) => a.created_at.localeCompare(b.created_at));
    });
  }, []);

  // Tiempo real (Supabase Realtime respeta RLS) + sondeo de respaldo cada 10 s.
  useEffect(() => {
    const channel = supabase
      .channel(`conv:${conversationId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` },
        (payload) => { merge([payload.new as Msg]); supabase.rpc('mark_conversation_read', { p_conversation: conversationId }); })
      .subscribe();
    const poll = setInterval(async () => {
      const last = messages.at(-1)?.created_at ?? '1970-01-01';
      const { data } = await supabase.from('messages').select('id, sender_id, body, photo_path, moderation_status, created_at')
        .eq('conversation_id', conversationId).gt('created_at', last).order('created_at');
      if (data?.length) merge(data as Msg[]);
    }, 10000);
    return () => { supabase.removeChannel(channel); clearInterval(poll); };
  }, [supabase, conversationId, merge, messages]);

  useEffect(() => { bottom.current?.scrollIntoView({ block: 'end' }); }, [messages.length]);

  // URLs firmadas de fotos de chat que el usuario puede ver (Storage decide).
  useEffect(() => {
    const missing = messages.filter((m) => m.photo_path && !photoUrls[m.photo_path] && (m.moderation_status === 'approved' || m.sender_id === me)).map((m) => m.photo_path!);
    if (!missing.length) return;
    supabase.storage.from('chat-photos').createSignedUrls(missing, 3600).then(({ data }) => {
      const add: Record<string, string> = {};
      for (const d of data ?? []) if (d.signedUrl && d.path) add[d.path] = d.signedUrl;
      setPhotoUrls((p) => ({ ...p, ...add }));
    });
  }, [messages, photoUrls, supabase, me]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setSending(true); setError(null);
    const { data, error: err } = await supabase.from('messages').insert({ conversation_id: conversationId, sender_id: me, body }).select().single();
    setSending(false);
    if (err) { setError(errorMessage(err.message)); return; }
    setText(''); merge([data as Msg]);
  }

  async function sendPhoto(file: File) {
    const problem = validateImageFile(file);
    if (problem) { setError(problem); return; }
    setSending(true); setError(null);
    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `${conversationId}/${me}/${crypto.randomUUID()}.${ext}`;
    const up = await supabase.storage.from('chat-photos').upload(path, file, { contentType: file.type, upsert: false });
    if (up.error) { setSending(false); setError('No se pudo subir la foto.'); return; }
    const { data, error: err } = await supabase.from('messages').insert({ conversation_id: conversationId, sender_id: me, photo_path: path }).select().single();
    setSending(false);
    if (err) setError(errorMessage(err.message)); else merge([data as Msg]);
  }

  async function shareLocation() {
    const { error: err } = await supabase.rpc('share_exact_location', { p_viewer: other.id, p_minutes: shareMinutes });
    if (err) setError(errorMessage(err.message)); else router.refresh();
  }
  async function revokeShare() {
    if (outgoingShare) await supabase.rpc('revoke_location_share', { p_share_id: outgoingShare.id });
    router.refresh();
  }
  async function viewShared() {
    const { data, error: err } = await supabase.rpc('get_shared_location', { p_owner: other.id });
    if (err || !data?.[0]) setError(errorMessage(err?.message)); else setShared({ lat: data[0].lat, lng: data[0].lng });
  }
  async function closeConversation() {
    if (!window.confirm('¿Cerrar la conversación? Ninguno de los dos podrá enviar más mensajes.')) return;
    await supabase.rpc('close_conversation', { p_conversation: conversationId });
    router.refresh();
  }

  return (
    <div className="flex h-[calc(100dvh-9.5rem)] flex-col gap-3 md:h-[calc(100dvh-7rem)]">
      <header className="flex items-center gap-3">
        <Link href="/app/chats" className="btn-ghost h-11 w-11 px-0" aria-label="Volver a chats"><IconBack /></Link>
        <Link href={`/app/perfil/${other.id}`} className="flex min-w-0 flex-1 items-center gap-3">
          <Avatar name={other.name} url={other.photoUrl} size={44} />
          <span className="truncate font-semibold">{other.name}</span>
        </Link>
        <ReportButton targetUserId={other.id} label="Reportar" />
        {!closed && <button type="button" className="btn-ghost" onClick={closeConversation}>Cerrar</button>}
      </header>

      {isWoman && !closed && (
        <div className="card flex flex-wrap items-center gap-2 p-3 text-sm">
          {outgoingShare ? (
            <>
              <span className="flex-1">Compartes tu ubicación exacta hasta las {formatTime(outgoingShare.expires_at)}.</span>
              <button type="button" className="btn-secondary" onClick={revokeShare}>Dejar de compartir</button>
            </>
          ) : (
            <>
              <span className="flex-1">¿Compartir tu ubicación exacta con {other.name}?</span>
              <select aria-label="Duración" className="input h-10 min-h-10 w-auto" value={shareMinutes} onChange={(e) => setShareMinutes(Number(e.target.value))}>
                <option value={30}>30 min</option><option value={60}>1 hora</option><option value={180}>3 horas</option>
              </select>
              <button type="button" className="btn-secondary" onClick={shareLocation}>Compartir</button>
            </>
          )}
        </div>
      )}
      {incomingShare && (
        <div className="card flex flex-wrap items-center gap-2 p-3 text-sm">
          <span className="flex-1">{other.name} comparte su ubicación contigo hasta las {formatTime(incomingShare.expires_at)}.</span>
          {shared
            ? <a className="btn-primary" target="_blank" rel="noopener noreferrer" href={`https://www.openstreetmap.org/?mlat=${shared.lat}&mlon=${shared.lng}#map=16/${shared.lat}/${shared.lng}`}>Abrir en el mapa</a>
            : <button type="button" className="btn-primary" onClick={viewShared}>Ver ubicación</button>}
        </div>
      )}

      <ol className="card flex flex-1 flex-col gap-2 overflow-y-auto p-4" aria-label="Mensajes" aria-live="polite">
        {!messages.length && <li className="muted m-auto text-sm">Escribe el primer mensaje.</li>}
        {messages.map((m) => {
          const mine = m.sender_id === me;
          return (
            <li key={m.id} className={`flex max-w-[80%] flex-col ${mine ? 'self-end items-end' : 'self-start items-start'}`}>
              <div className={`rounded-2xl px-3.5 py-2 ${mine ? 'rounded-br-md bg-brand-600 text-white' : 'rounded-bl-md bg-ink-50 dark:bg-ink-700'}`}>
                {m.body}
                {m.photo_path && (photoUrls[m.photo_path]
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={photoUrls[m.photo_path]} alt="Foto enviada" className="mt-1 max-h-64 rounded-xl" />
                  : <span className="italic opacity-80">{m.moderation_status === 'rejected' ? 'Foto rechazada por moderación' : 'Foto en revisión'}</span>)}
              </div>
              <span className="muted mt-0.5 flex gap-2 text-[11px]">
                {formatTime(m.created_at)}
                {!mine && <ReportButton targetUserId={other.id} messageId={m.id} label="Reportar" className="underline" />}
              </span>
            </li>
          );
        })}
        <div ref={bottom} />
      </ol>

      {error && <Alert>{error}</Alert>}
      {closed ? (
        <Alert kind="info">Esta conversación está cerrada.</Alert>
      ) : (
        <form onSubmit={send} className="flex items-end gap-2">
          <label className="btn-secondary h-12 w-12 cursor-pointer px-0" aria-label="Enviar foto">
            <IconImage />
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) sendPhoto(f); e.target.value = ''; }} />
          </label>
          <label htmlFor="msg" className="sr-only">Mensaje</label>
          <textarea id="msg" value={text} onChange={(e) => setText(e.target.value.slice(0, 2000))} rows={1} placeholder="Escribe un mensaje"
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); (e.currentTarget.form as HTMLFormElement).requestSubmit(); } }}
            className="input min-h-12 flex-1 resize-none py-3" />
          <button type="submit" className="btn-primary h-12 w-12 px-0" aria-label="Enviar" disabled={sending || !text.trim()}><IconSend /></button>
        </form>
      )}
    </div>
  );
}
