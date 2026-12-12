import { getMe } from '@/lib/me';
import { getCities } from '@/lib/catalog';
import { EventsClient } from './events-client';

export const metadata = { title: 'Planes y eventos' };

export default async function EventsPage() {
  const [{ profile }, cities] = await Promise.all([getMe(), getCities()]);
  return <EventsClient cities={cities} defaultCityId={profile.city_id ?? cities[0]?.id ?? null} approved={profile.status === 'approved'} />;
}
