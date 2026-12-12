'use server';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { signupSchema } from '@lovenza/validation';
import { errorMessage } from '@lovenza/utils';
import { supabaseServer } from '@/lib/supabase/server';
import { env } from '@/lib/env';
import { fieldErrorsFrom, safeNext, type FormState } from '@/lib/form';

async function origin() {
  const h = await headers();
  return h.get('origin') ?? env.siteUrl;
}

export async function signIn(_prev: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get('email') ?? '').trim();
  const password = String(form.get('password') ?? '');
  if (!email || !password) return { error: 'Escribe tu correo y contraseña.' };
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    console.error('signIn', error.status, error.code, error.message);
    if (/confirm/i.test(error.message)) return { error: 'Confirma tu correo antes de ingresar.' };
    if (error.code === 'invalid_credentials') return { error: 'Correo o contraseña incorrectos.' };
    return { error: `No pudimos conectar con el servicio de cuentas (${error.code ?? error.status ?? 'error'}). Intenta de nuevo.` };
  }
  redirect(safeNext(String(form.get('next') ?? '')));
}

export async function signUp(_prev: FormState, form: FormData): Promise<FormState> {
  const raw = {
    gender: String(form.get('gender') ?? ''),
    orientation: String(form.get('orientation') ?? '') || undefined,
    interested_in: form.getAll('interested_in').map(String),
    looking_for: form.getAll('looking_for').map(String),
    display_name: String(form.get('display_name') ?? ''),
    birth_date: String(form.get('birth_date') ?? ''),
    email: String(form.get('email') ?? '').trim().toLowerCase(),
    phone: String(form.get('phone') ?? '').replace(/[\s-]/g, '') || undefined,
    country_code: 'CO',
    city_id: Number(form.get('city_id') ?? 0) || undefined,
    password: String(form.get('password') ?? ''),
    referral_code: String(form.get('referral_code') ?? '').trim().toUpperCase() || undefined,
    terms_accepted: form.get('terms') === 'on',
  };
  const parsed = signupSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors = fieldErrorsFrom(parsed.error.issues);
    if (fieldErrors.gender) fieldErrors.gender = 'Elige cómo te identificas';
    return { fieldErrors, error: 'Revisa los campos marcados.' };
  }

  const d = parsed.data;
  const supabase = await supabaseServer();
  const { data, error } = await supabase.auth.signUp({
    email: d.email,
    password: d.password,
    options: {
      emailRedirectTo: `${await origin()}/auth/callback?next=/app/mi-perfil`,
      data: {
        gender: d.gender,
        orientation: d.orientation,
        interested_in: d.interested_in,
        looking_for: d.looking_for,
        display_name: d.display_name,
        birth_date: d.birth_date,
        country_code: 'CO',
        city_id: d.city_id,
        referral_code: d.referral_code,
        phone_unverified: d.phone,
        locale: 'es',
        terms_accepted: true,
      },
    },
  });
  if (error) {
    if (/already registered|exists/i.test(error.message)) return { error: 'Ya existe una cuenta con ese correo.' };
    if (/database error/i.test(error.message)) return { error: errorMessage('must_be_adult') };
    console.error('signUp', error.status, error.code, error.message);
    return { error: 'No pudimos crear la cuenta. Inténtalo de nuevo.' };
  }
  if (data.session) redirect('/app/mi-perfil');
  return { ok: true };
}

export async function requestPasswordReset(_prev: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get('email') ?? '').trim();
  if (!email) return { error: 'Escribe tu correo.' };
  const supabase = await supabaseServer();
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${await origin()}/auth/callback?next=/auth/nueva-clave` });
  return { ok: true }; // Misma respuesta exista o no la cuenta (no revela usuarios).
}

export async function updatePassword(_prev: FormState, form: FormData): Promise<FormState> {
  const password = String(form.get('password') ?? '');
  if (password.length < 10 || !/\d/.test(password) || !/[a-zA-Z]/.test(password)) {
    return { fieldErrors: { password: 'Mínimo 10 caracteres, con letras y números.' } };
  }
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: 'El enlace caducó. Solicita uno nuevo.' };
  redirect('/app');
}

export async function signOut() {
  const supabase = await supabaseServer();
  await supabase.auth.signOut();
  redirect('/');
}
