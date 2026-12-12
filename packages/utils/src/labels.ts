// Etiquetas en español para identidad, orientación y lo que busca cada persona.
import type { EventCategory, GenderIdentity, LookingFor, SexualOrientation } from '@lovenza/types';

export const GENDERS: { value: GenderIdentity; label: string; plural: string }[] = [
  { value: 'woman', label: 'Mujer', plural: 'Mujeres' },
  { value: 'man', label: 'Hombre', plural: 'Hombres' },
  { value: 'trans_woman', label: 'Mujer trans', plural: 'Mujeres trans' },
  { value: 'trans_man', label: 'Hombre trans', plural: 'Hombres trans' },
  { value: 'nonbinary', label: 'No binarie', plural: 'Personas no binarias' },
  { value: 'other', label: 'Otra identidad', plural: 'Otras identidades' },
];

export const ORIENTATIONS: { value: SexualOrientation; label: string }[] = [
  { value: 'heterosexual', label: 'Heterosexual' },
  { value: 'gay', label: 'Gay' },
  { value: 'lesbian', label: 'Lesbiana' },
  { value: 'bisexual', label: 'Bisexual' },
  { value: 'pansexual', label: 'Pansexual' },
  { value: 'queer', label: 'Queer' },
  { value: 'asexual', label: 'Asexual' },
  { value: 'other', label: 'Otra' },
];

export const LOOKING_FOR: { value: LookingFor; label: string }[] = [
  { value: 'relationship', label: 'Pareja estable' },
  { value: 'dating', label: 'Citas' },
  { value: 'casual', label: 'Algo casual' },
  { value: 'friendship', label: 'Amistad' },
  { value: 'social_events', label: 'Planes y eventos' },
  { value: 'travel_companion', label: 'Compañía de viaje' },
];

const find = <T extends { value: string }>(list: T[], v: string | null | undefined) => list.find((x) => x.value === v);
export const genderLabel = (g: string | null | undefined) => find(GENDERS, g)?.label ?? '';
export const orientationLabel = (o: string | null | undefined) => find(ORIENTATIONS, o)?.label ?? '';
export const lookingForLabel = (l: string | null | undefined) => find(LOOKING_FOR, l)?.label ?? '';

export const EVENT_CATEGORIES: { value: EventCategory; label: string }[] = [
  { value: 'coffee', label: 'Café y charla' },
  { value: 'culture', label: 'Cultura' },
  { value: 'sports', label: 'Deporte' },
  { value: 'music', label: 'Música y baile' },
  { value: 'food', label: 'Gastronomía' },
  { value: 'outdoors', label: 'Aire libre' },
  { value: 'games', label: 'Juegos' },
  { value: 'languages', label: 'Idiomas' },
];
export const eventCategoryLabel = (c: string | null | undefined) => find(EVENT_CATEGORIES, c)?.label ?? '';
