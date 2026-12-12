// Esquemas de validación compartidos (cliente y Edge Functions).
// La base de datos vuelve a validar todo: esto mejora la experiencia, no sustituye la seguridad.
import { z } from 'zod';

export const MIN_AGE = 18;

export function ageFrom(birthDate: string, today: Date = new Date()): number {
  const b = new Date(`${birthDate}T00:00:00Z`);
  let age = today.getUTCFullYear() - b.getUTCFullYear();
  const m = today.getUTCMonth() - b.getUTCMonth();
  if (m < 0 || (m === 0 && today.getUTCDate() < b.getUTCDate())) age--;
  return age;
}

const birthDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato AAAA-MM-DD')
  .refine((d) => !Number.isNaN(Date.parse(d)), 'Fecha no válida')
  .refine((d) => ageFrom(d) >= MIN_AGE, 'Debes ser mayor de 18 años')
  .refine((d) => ageFrom(d) <= 100, 'Fecha no válida');

/** Teléfono en formato E.164. En Colombia: +57 y móvil de 10 dígitos que empieza por 3. */
export const phoneE164 = z
  .string()
  .regex(/^\+[1-9]\d{6,14}$/, 'Usa el formato internacional, por ejemplo +573001234567')
  .refine((p) => !p.startsWith('+57') || /^\+573\d{9}$/.test(p), 'Número móvil colombiano no válido');

export const password = z
  .string()
  .min(10, 'Mínimo 10 caracteres')
  .max(72)
  .regex(/[a-zA-Z]/, 'Incluye al menos una letra')
  .regex(/\d/, 'Incluye al menos un número');

const displayName = z.string().trim().min(2, 'Mínimo 2 caracteres').max(40);

export const languages = z.array(z.enum(['es', 'en', 'pt', 'fr', 'it', 'de'])).max(6);
export const genderIdentity = z.enum(['woman', 'man', 'trans_woman', 'trans_man', 'nonbinary', 'other'], {
  errorMap: () => ({ message: 'Elige cómo te identificas' }),
});
export const sexualOrientation = z.enum(['heterosexual', 'gay', 'lesbian', 'bisexual', 'pansexual', 'queer', 'asexual', 'other']);
export const lookingFor = z
  .array(z.enum(['relationship', 'dating', 'casual', 'friendship', 'social_events', 'travel_companion']))
  .min(1, 'Elige al menos una opción');

/** Registro único para cualquier persona adulta. */
export const signupSchema = z.object({
  gender: genderIdentity,
  orientation: sexualOrientation.optional(),
  interested_in: z.array(genderIdentity).max(6).default([]),
  looking_for: lookingFor,
  display_name: displayName,
  birth_date: birthDate,
  email: z.string().email('Correo no válido'),
  phone: phoneE164.optional(),
  country_code: z.string().length(2).default('CO'),
  city_id: z.number({ invalid_type_error: 'Elige tu ciudad' }).int().positive('Elige tu ciudad'),
  password,
  referral_code: z.string().regex(/^[A-Z0-9]{6,12}$/).optional(),
  terms_accepted: z.literal(true, { errorMap: () => ({ message: 'Debes aceptar los términos' }) }),
});
export type SignupInput = z.infer<typeof signupSchema>;

export const searchFiltersSchema = z.object({
  radius_km: z.union([z.literal(5), z.literal(10), z.literal(25), z.literal(50), z.literal(100)]).default(10),
  min_age: z.number().int().min(18).max(99).default(18),
  max_age: z.number().int().min(18).max(99).default(99),
  languages: languages.optional(),
  interest_slugs: z.array(z.string()).max(10).optional(),
  only_available_now: z.boolean().default(false),
}).refine((f) => f.min_age <= f.max_age, { message: 'Rango de edad no válido', path: ['max_age'] });

export const contactRequestSchema = z.object({
  recipient_id: z.string().uuid(),
  message: z.string().trim().max(300).optional(),
});

export const messageSchema = z.object({
  conversation_id: z.string().uuid(),
  body: z.string().trim().min(1).max(2000),
});

export const reportSchema = z.object({
  target_user_id: z.string().uuid(),
  message_id: z.string().uuid().optional(),
  event_id: z.string().uuid().optional(),
  reason: z.enum(['spam', 'harassment', 'threat', 'fake_profile', 'underage', 'inappropriate_content', 'scam', 'other']),
  details: z.string().max(1000).optional(),
});

/** Validación de archivos de imagen antes de subirlos (el bucket vuelve a validar tipo y tamaño). */
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export function validateImageFile(file: { type: string; size: number }): string | null {
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) return 'Formato no permitido (JPG, PNG o WebP)';
  if (file.size > MAX_IMAGE_BYTES) return 'La imagen supera 8 MB';
  if (file.size === 0) return 'Archivo vacío';
  return null;
}
