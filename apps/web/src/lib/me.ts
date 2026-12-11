import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import type { Profile } from '@lovenza/types';
import { supabaseServer } from '@/lib/supabase/server';

/** Usuario autenticado y su perfil (RLS: siempre puede leer el propio). */
export const getMe = cache(async () => {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/ingresar');
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single<Profile>();
  if (!profile) redirect('/ingresar?error=profile');
  const { data: roles } = await supabase.from('user_roles').select('role').eq('user_id', user.id);
  return {
    supabase,
    user,
    profile,
    isWoman: profile.gender === 'woman',
    isStaff: (roles ?? []).length > 0,
    phoneVerified: Boolean(user.phone_confirmed_at),
  };
});
