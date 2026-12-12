import { createContext, useContext, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';

type Me = { id: string; display_name: string; gender: string; status: string; city_id: number | null } | null;
type Ctx = { session: Session | null; me: Me; loading: boolean; reload: () => Promise<void> };
const AuthContext = createContext<Ctx>({ session: null, me: null, loading: true, reload: async () => {} });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [me, setMe] = useState<Me>(null);
  const [loading, setLoading] = useState(true);

  async function loadProfile(s: Session | null) {
    if (!s) { setMe(null); return; }
    const { data } = await supabase.from('profiles').select('id, display_name, gender, status, city_id').eq('id', s.user.id).maybeSingle();
    setMe((data as Me) ?? null);
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => { setSession(data.session); await loadProfile(data.session); setLoading(false); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { setSession(s); loadProfile(s); });
    return () => sub.subscription.unsubscribe();
  }, []);

  return <AuthContext.Provider value={{ session, me, loading, reload: () => loadProfile(session) }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
