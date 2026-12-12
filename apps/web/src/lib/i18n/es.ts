export const es = {
  nav: { how: 'Cómo funciona', safety: 'Seguridad', faq: 'Preguntas', login: 'Iniciar sesión', signup: 'Crear cuenta' },
  hero: {
    title: 'Gente cerca de ti,',
    titleItalic: 'sin decir dónde vives.',
    subtitle: 'Ves quién está disponible en tu zona, para pareja, citas, amistad o algo casual. El mapa muestra áreas de unos 5 km, nunca direcciones.',
    cta: 'Crear mi perfil',
    ctaSecondary: 'Ya tengo cuenta',
    note: 'Solo mayores de 18 años · Revisamos cada perfil antes de publicarlo',
  },
  manifesto: {
    kicker: 'Para quién es',
    title: 'Un mismo perfil para todas las personas.',
    text: 'Mujeres, hombres, personas trans y no binarias usan el mismo registro y los mismos filtros. Tú eliges cómo te presentas, a quién quieres conocer y quién puede escribirte.',
  },
  how: {
    title: 'Cómo funciona',
    steps: [
      ['Crea tu perfil', 'Cuenta cómo te identificas, qué buscas y a quién quieres conocer. Revisamos el perfil y las fotos antes de publicarlos.'],
      ['Activa tu disponibilidad', 'Apareces en el mapa dentro de una zona aproximada. Para salir del mapa basta con apagarla.'],
      ['Acepta o envía solicitudes', 'El chat se abre solo cuando la otra persona acepta.'],
    ],
  },
  safety: {
    title: 'Privacidad',
    items: [
      ['Zonas, no direcciones', 'El mapa muestra áreas de unos 5 km y distancias redondeadas. Tus coordenadas no salen del servidor.'],
      ['Interés mutuo', 'Por defecto solo ves a quien también quiere conocer a alguien como tú.'],
      ['Ubicación exacta con permiso', 'Si decides compartirla con alguien, es por un tiempo limitado y puedes revocarla.'],
      ['Reportar y bloquear', 'Funciona al instante desde cualquier perfil o chat. Las búsquedas tienen límites para evitar que alguien te rastree.'],
    ],
  },
  faq: {
    title: 'Preguntas frecuentes',
    items: [
      ['¿Cuánto cuesta?', 'Nada. Las primeras 100 personas verificadas reciben además 500 créditos de regalo.'],
      ['¿Qué son los créditos?', 'Puntos para destacar tu perfil. No se pueden cambiar por dinero ni transferir.'],
      ['¿Qué significa la insignia dorada?', 'Que la persona se tomó una selfie haciendo un gesto al azar y el equipo confirmó que coincide con sus fotos.'],
      ['¿Qué son los planes?', 'Encuentros gratis en lugares públicos de tu ciudad, como un café, una caminata o una clase de baile. El equipo revisa cada plan antes de publicarlo.'],
      ['¿Es obligatorio decir mi orientación?', 'No. Es opcional y solo aparece en tu perfil si la eliges.'],
    ],
  },
  footer: { privacy: 'Política de privacidad', terms: 'Términos y condiciones', contact: 'Contacto y soporte', rights: 'Todos los derechos reservados.' },
  auth: {
    loginTitle: 'Qué bueno verte', loginSubtitle: 'Ingresa con tu correo y contraseña.',
    email: 'Correo electrónico', password: 'Contraseña', submitLogin: 'Ingresar', forgot: '¿Olvidaste tu contraseña?',
    noAccount: '¿No tienes cuenta?', haveAccount: '¿Ya tienes cuenta?',
    signupTitle: 'Crea tu perfil', signupSubtitle: 'Un solo registro para todas las personas. Puedes cambiar estos datos cuando quieras.',
    gender: 'Me identifico como', orientation: 'Orientación (opcional)', orientationNone: 'Prefiero no decirlo',
    interestedIn: 'Quiero conocer a', interestedInHint: 'Si no eliges nada, verás a todas las personas.',
    lookingFor: 'Estoy buscando',
    displayName: 'Nombre visible', birthDate: 'Fecha de nacimiento', phone: 'Teléfono móvil (opcional)', city: 'Ciudad',
    referral: 'Código de invitación (opcional)', terms: 'Acepto los términos y la política de privacidad, y confirmo que soy mayor de 18 años.',
    submitSignup: 'Crear cuenta', checkEmail: 'Revisa tu correo para confirmar la cuenta. Luego podrás ingresar.',
    resetTitle: 'Recupera tu contraseña', resetSubmit: 'Enviar enlace', resetSent: 'Si el correo existe, te enviamos un enlace para cambiar la contraseña.',
    newPassword: 'Nueva contraseña', updatePassword: 'Guardar contraseña', demoHint: 'Demo: usa demo.andres@demo.lovenza.invalid, demo.valentina@demo.lovenza.invalid o demo.sam@demo.lovenza.invalid con la contraseña LovenzaDemo2026.',
  },
  app: {
    explore: 'Explorar', panel: 'Mi panel', requests: 'Solicitudes', chats: 'Chats', favorites: 'Favoritos', profile: 'Mi perfil',
    credits: 'Créditos', settings: 'Ajustes', logout: 'Cerrar sesión',
  },
  common: { save: 'Guardar', saving: 'Guardando…', cancel: 'Cancelar', loading: 'Cargando…', retry: 'Reintentar', back: 'Volver', empty: 'Nada por aquí todavía.' },
};
export type Dictionary = typeof es;
