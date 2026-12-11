import { redirect } from 'next/navigation';
import { getMe } from '@/lib/me';

export default async function AppHome() {
  const { isWoman } = await getMe();
  redirect(isWoman ? '/app/panel' : '/app/explorar');
}
