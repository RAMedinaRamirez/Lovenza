import { getMe } from '@/lib/me';
import { getCities } from '@/lib/catalog';
import { getPublicSettings } from '@/lib/settings';
import { ExploreClient } from './explore-client';

export const metadata = { title: 'Explorar' };

export default async function ExplorePage() {
  const [{ profile }, cities, settings] = await Promise.all([getMe(), getCities(), getPublicSettings()]);
  return (
    <ExploreClient
      cities={cities}
      defaultCityId={profile.city_id}
      radii={settings.search?.allowed_radii_km ?? [5, 10, 25, 50, 100]}
      defaultRadius={settings.search?.default_radius_km ?? 10}
      myInterestedIn={profile.interested_in ?? []}
    />
  );
}
