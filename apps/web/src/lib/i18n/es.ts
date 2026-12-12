export const es = {
  nav: { how: 'Cómo funciona', safety: 'Seguridad', faq: 'Preguntas', login: 'Iniciar sesión', signup: 'Crear cuenta' },
  hero: {
    edition: 'Edición Colombia · N° 01',
    title: 'El arte de',
    titleItalic: 'encontrarse cerca',
    subtitle: 'Personas reales disponibles en tu zona, con un mapa que nunca revela dónde vive nadie. Para todas las identidades, todas las orientaciones y todo lo que buscas: pareja, amistad o algo casual.',
    cta: 'Crear mi perfil',
    ctaSecondary: 'Ya tengo cuenta',
    note: 'Solo mayores de 18 años · Perfiles revisados uno a uno',
  },
  manifesto: {
    kicker: 'Manifiesto',
    title: 'Para todas las personas.',
    text: 'Mujeres, hombres, personas trans y no binarias: aquí todas tienen el mismo perfil, las mismas herramientas y el mismo control. Tú decides cómo te presentas, a quién quieres conocer y quién puede escribirte.',
  },
  how: {
    title: 'Cómo funciona',
    steps: [
      ['Tu perfil, tus reglas', 'Cuéntanos cómo te identificas, qué buscas y a quién quieres conocer. Revisamos cada perfil y cada foto antes de publicarlos.'],
      ['Aparece cuando quieras', 'Activa tu disponibilidad y apareces en el mapa por zona aproximada. Desaparece con un toque.'],
      ['Conversa con calma', 'Envía o recibe solicitudes. Solo cuando la otra persona acepta se abre el chat privado.'],
    ],
  },
  benefits: {
    title: 'Diseñada para que te sientas en confianza',
    items: [
      ['Zonas, no direcciones', 'El mapa muestra áreas de unos 5 km y distancias redondeadas. Tu ubicación exacta nunca sale del servidor.'],
      ['Filtros que respetan', 'Busca por lo que quieres: pareja, citas, amistad o algo casual, por identidad, orientación, edad y distancia.'],
      ['Interés mutuo', 'Por defecto solo ves a quien también quiere conocer a alguien como tú. Menos ruido, más afinidad.'],
      ['Chat privado', 'Solo hay conversación si ambas partes quieren. Reportar y bloquear es inmediato.'],
    ],
  },
  quote: { text: 'Cerca, pero nunca expuesta. Visible, pero siempre en tus términos.', by: 'Principio de diseño de Lovenza' },
  safety: {
    title: 'Seguridad y privacidad',
    items: [
      'Nunca mostramos coordenadas GPS ni domicilios.',
      'Las búsquedas tienen límites para impedir el rastreo por triangulación.',
      'La ubicación exacta solo se comparte con tu permiso, por tiempo limitado y revocable.',
      'Tu orientación es opcional y solo se muestra si tú la eliges.',
    ],
  },
  faq: {
    title: 'Preguntas frecuentes',
    items: [
      ['¿Es gratis?', 'Sí. Además, las primeras 100 personas verificadas reciben 500 créditos promocionales.'],
      ['¿Quién puede usar la app?', 'Cualquier persona adulta: mujeres, hombres, personas trans, no binarias y de otras identidades.'],
      ['¿Alguien puede ver dónde vivo?', 'No. Solo se muestra una zona aproximada de unos 5 km y una distancia redondeada.'],
      ['¿Qué son los créditos?', 'Puntos promocionales para destacar tu perfil. No tienen valor en dinero ni se pueden transferir.'],
      ['¿Puedo desaparecer del mapa?', 'Sí, al instante. Desactiva tu disponibilidad u oculta tu perfil.'],
      ['¿Qué significa la insignia dorada?', 'Que la persona se verificó con una selfie haciendo un gesto al azar y el equipo confirmó que es quien aparece en sus fotos.'],
      ['¿Qué son los planes?', 'Encuentros gratuitos en lugares públicos de tu ciudad: un café, una caminata, una clase de baile. El equipo revisa cada plan antes de publicarlo.'],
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
