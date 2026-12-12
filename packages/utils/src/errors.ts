import type { ApiErrorCode, Locale } from '@lovenza/types';

const MESSAGES: Record<ApiErrorCode, Record<Locale, string>> = {
  not_authenticated: { es: 'Inicia sesión para continuar.', en: 'Please sign in to continue.', pt: 'Entre para continuar.' },
  account_suspended: { es: 'Tu cuenta está suspendida.', en: 'Your account is suspended.', pt: 'Sua conta está suspensa.' },
  forbidden: { es: 'No tienes permiso para esta acción.', en: 'You are not allowed to do this.', pt: 'Você não tem permissão.' },
  forbidden_field_change: { es: 'Ese dato no se puede modificar.', en: 'That field cannot be changed.', pt: 'Esse campo não pode ser alterado.' },
  must_be_adult: { es: 'Debes ser mayor de 18 años.', en: 'You must be 18 or older.', pt: 'Você deve ter 18 anos ou mais.' },
  gender_required: { es: 'Elige cómo te identificas.', en: 'Choose how you identify.', pt: 'Escolha como você se identifica.' },
  invalid_coordinates: { es: 'Ubicación no válida.', en: 'Invalid location.', pt: 'Localização inválida.' },
  implausible_location_jump: { es: 'Detectamos un cambio de ubicación imposible. Inténtalo más tarde.', en: 'Location change looks impossible. Try later.', pt: 'Mudança de localização impossível. Tente mais tarde.' },
  location_required: { es: 'Activa tu ubicación para buscar cerca de ti.', en: 'Enable location to search nearby.', pt: 'Ative sua localização para buscar por perto.' },
  invalid_radius: { es: 'Distancia de búsqueda no permitida.', en: 'Search radius not allowed.', pt: 'Raio de busca não permitido.' },
  rate_limited: { es: 'Has hecho demasiadas acciones seguidas. Espera un momento.', en: 'Too many actions. Please wait a moment.', pt: 'Muitas ações seguidas. Aguarde um momento.' },
  phone_verification_required: { es: 'Verifica tu teléfono para enviar solicitudes.', en: 'Verify your phone to send requests.', pt: 'Verifique seu telefone para enviar solicitações.' },
  recipient_unavailable: { es: 'Este perfil no está disponible.', en: 'This profile is not available.', pt: 'Este perfil não está disponível.' },
  recipient_not_accepting_requests: { es: 'Esta persona no acepta solicitudes ahora.', en: 'This person is not accepting requests.', pt: 'Esta pessoa não aceita solicitações agora.' },
  recipient_requires_verified_senders: { es: 'Esta persona solo acepta perfiles verificados.', en: 'This person only accepts verified profiles.', pt: 'Esta pessoa só aceita perfis verificados.' },
  recently_rejected: { es: 'No puedes volver a enviar una solicitud todavía.', en: 'You cannot send another request yet.', pt: 'Você ainda não pode enviar outra solicitação.' },
  duplicate_request: { es: 'Ya enviaste una solicitud a esta persona.', en: 'You already sent a request.', pt: 'Você já enviou uma solicitação.' },
  request_not_found: { es: 'Solicitud no encontrada.', en: 'Request not found.', pt: 'Solicitação não encontrada.' },
  request_not_pending: { es: 'Esta solicitud ya fue respondida.', en: 'This request was already answered.', pt: 'Esta solicitação já foi respondida.' },
  blocked: { es: 'No puedes contactar a esta persona.', en: 'You cannot contact this person.', pt: 'Você não pode contatar esta pessoa.' },
  no_open_conversation: { es: 'Necesitas una conversación abierta con esta persona.', en: 'You need an open conversation.', pt: 'É necessária uma conversa aberta.' },
  no_active_share: { es: 'La ubicación compartida no está disponible.', en: 'Shared location is not available.', pt: 'Localização compartilhada indisponível.' },
  invalid_duration: { es: 'Duración no válida.', en: 'Invalid duration.', pt: 'Duração inválida.' },
  insufficient_credits: { es: 'No tienes créditos suficientes.', en: 'Not enough credits.', pt: 'Créditos insuficientes.' },
  profile_not_found: { es: 'Perfil no encontrado.', en: 'Profile not found.', pt: 'Perfil não encontrado.' },
  profile_not_approved: { es: 'Tu perfil aún no está aprobado.', en: 'Your profile is not approved yet.', pt: 'Seu perfil ainda não foi aprovado.' },
  primary_photo_required: { es: 'Sube una foto principal antes de enviar tu perfil.', en: 'Upload a main photo first.', pt: 'Envie uma foto principal primeiro.' },
  identity_not_verified: { es: 'La identidad no está verificada.', en: 'Identity is not verified.', pt: 'Identidade não verificada.' },
  invalid_storage_path: { es: 'Archivo no válido.', en: 'Invalid file.', pt: 'Arquivo inválido.' },
  event_not_found: { es: 'Este evento ya no está disponible.', en: 'This event is no longer available.', pt: 'Este evento não está mais disponível.' },
  event_full: { es: 'El evento ya no tiene cupos.', en: 'The event is full.', pt: 'O evento está lotado.' },
  invalid_event_date: { es: 'Elige una fecha entre 30 minutos y 60 días desde ahora.', en: 'Pick a date between 30 minutes and 60 days from now.', pt: 'Escolha uma data entre 30 minutos e 60 dias a partir de agora.' },
  request_already_received: { es: 'Esta persona ya te envió una solicitud. Revísala en Solicitudes.', en: 'This person already sent you a request. Check Requests.', pt: 'Esta pessoa já enviou uma solicitação. Veja em Solicitações.' },
};

const GENERIC: Record<Locale, string> = {
  es: 'Algo salió mal. Inténtalo de nuevo.',
  en: 'Something went wrong. Please try again.',
  pt: 'Algo deu errado. Tente novamente.',
};

/** Extrae el código de error de un mensaje de Postgres/Supabase ("rate_limited:search" → "rate_limited"). */
export function parseApiErrorCode(message: string | null | undefined): ApiErrorCode | null {
  if (!message) return null;
  const code = message.trim().split(':')[0] as ApiErrorCode;
  return code in MESSAGES ? code : null;
}

export function errorMessage(message: string | null | undefined, locale: Locale = 'es'): string {
  const code = parseApiErrorCode(message);
  return code ? MESSAGES[code][locale] : GENERIC[locale];
}
