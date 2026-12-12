import { redirect } from 'next/navigation';

// Ruta antigua: ahora hay un único registro para todas las personas.
export default async function Page({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const sp = await searchParams;
  redirect(sp.ref ? `/registro?ref=${encodeURIComponent(sp.ref)}` : '/registro');
}
