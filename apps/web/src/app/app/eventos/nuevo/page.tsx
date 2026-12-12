import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getMe } from '@/lib/me';
import { getCities } from '@/lib/catalog';
import { IconBack } from '@/components/icons';
import { NewEventForm } from './new-event-form';

export const metadata = { title: 'Proponer un plan' };

export default async function NewEventPage() {
  const [{ profile }, cities] = await Promise.all([getMe(), getCities()]);
  if (profile.status !== 'approved') redirect('/app/eventos');
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <Link href="/app/eventos" className="btn-ghost w-fit px-2"><IconBack />Planes</Link>
      <div>
        <p className="kicker">Nuevo plan</p>
        <h1 className="mt-1 font-display text-4xl">Propón un encuentro</h1>
        <p className="muted mt-2 text-sm">Planes gratuitos en lugares públicos. No se permiten cobros, anuncios ni ofertas de servicios: el equipo revisa cada plan antes de publicarlo.</p>
      </div>
      <NewEventForm cities={cities} defaultCityId={profile.city_id} />
    </div>
  );
}
