import { Redirect } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { Loading } from '@/components/ui';

export default function Index() {
  const { session, me, loading } = useAuth();
  if (loading || (session && !me)) return <Loading />;
  if (!session) return <Redirect href="/ingresar" />;
  return <Redirect href={me?.gender === 'woman' ? '/panel' : '/explorar'} />;
}
