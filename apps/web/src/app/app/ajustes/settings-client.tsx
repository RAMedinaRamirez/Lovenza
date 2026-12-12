'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { RequestPolicy } from '@lovenza/types';
import { phoneE164 } from '@lovenza/validation';
import { supabaseBrowser } from '@/lib/supabase/client';
import { Alert } from '@/components/form-bits';

/** Verificación por SMS con Supabase Auth (requiere proveedor SMS configurado: Twilio, Vonage…). */
export function PhoneVerification({ required }: { required: boolean }) {
  const supabase = supabaseBrowser();
  const router = useRouter();
  const [phone, setPhone] = useState('+57');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error' | 'info'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function sendCode() {
    const clean = phone.replace(/[\s-]/g, '');
    const v = phoneE164.safeParse(clean);
    if (!v.success) { setMsg({ kind: 'error', text: v.error.issues[0]?.message ?? 'Número no válido' }); return; }
    setBusy(true); setMsg(null);
    const { error } = await supabase.auth.updateUser({ phone: clean });
    setBusy(false);
    if (error) setMsg({ kind: 'error', text: /provider|sms|disabled/i.test(error.message) ? 'El envío de SMS aún no está configurado en esta instalación.' : 'No pudimos enviar el código. Revisa el número.' });
    else { setStep('code'); setMsg({ kind: 'info', text: 'Te enviamos un código por SMS.' }); }
  }

  async function verify() {
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ phone: phone.replace(/[\s-]/g, ''), token: code.trim(), type: 'phone_change' });
    setBusy(false);
    if (error) setMsg({ kind: 'error', text: 'Código incorrecto o caducado.' }); else { setMsg({ kind: 'ok', text: 'Teléfono verificado.' }); router.refresh(); }
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="muted text-sm">{required ? 'Necesitas verificar tu teléfono para enviar solicitudes y mensajes.' : 'Verificar tu teléfono protege tu cuenta.'}</p>
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      {step === 'phone' ? (
        <div className="flex gap-2">
          <label htmlFor="phone" className="sr-only">Teléfono</label>
          <input id="phone" type="tel" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" />
          <button type="button" className="btn-primary" disabled={busy} onClick={sendCode}>Enviar código</button>
        </div>
      ) : (
        <div className="flex gap-2">
          <label htmlFor="otp" className="sr-only">Código</label>
          <input id="otp" inputMode="numeric" autoComplete="one-time-code" className="input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" />
          <button type="button" className="btn-primary" disabled={busy || code.length < 4} onClick={verify}>Verificar</button>
        </div>
      )}
    </div>
  );
}

export function PrivacySettings({ profileId, initial }: { profileId: string; initial: RequestPolicy }) {
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(false);
  async function change(v: RequestPolicy) {
    setValue(v); setSaved(false);
    const { error } = await supabaseBrowser().from('profiles').update({ accepts_requests_from: v }).eq('id', profileId);
    if (!error) setSaved(true);
  }
  return (
    <label className="flex flex-wrap items-center justify-between gap-3 text-sm">
      Quién puede enviarme solicitudes
      <select className="input w-auto" value={value} onChange={(e) => change(e.target.value as RequestPolicy)}>
        <option value="verified_only">Solo perfiles verificados</option>
        <option value="everyone">Todos</option>
        <option value="nobody">Nadie</option>
      </select>
      {saved && <span className="text-xs text-ok-text" role="status">Guardado</span>}
    </label>
  );
}

export function DeleteAccount() {
  const router = useRouter();
  const [done, setDone] = useState(false);
  async function request() {
    if (!window.confirm('Tu perfil se ocultará de inmediato y la cuenta se eliminará tras el periodo de gracia. ¿Continuar?')) return;
    const { error } = await supabaseBrowser().rpc('request_account_deletion');
    if (!error) { setDone(true); router.refresh(); }
  }
  return done
    ? <Alert kind="info">Solicitud registrada. Tu perfil ya no es visible.</Alert>
    : <button type="button" className="btn-ghost w-fit text-brand-600" onClick={request}>Solicitar eliminación de la cuenta</button>;
}
