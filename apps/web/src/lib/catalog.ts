import 'server-only';
import { supabaseServer } from '@/lib/supabase/server';

export async function getCities(country = 'CO') {
  const supabase = await supabaseServer();
  const { data } = await supabase.from('cities').select('id, name').eq('country_code', country).eq('enabled', true).order('name');
  return (data ?? []) as { id: number; name: string }[];
}

export async function getInterests() {
  const supabase = await supabaseServer();
  const { data } = await supabase.from('interests').select('id, slug, label_es').order('label_es');
  return (data ?? []) as { id: number; slug: string; label_es: string }[];
}
