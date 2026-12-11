export const es = {
  nav: { how: 'Cómo funciona', safety: 'Seguridad', faq: 'Preguntas', login: 'Iniciar sesión', signup: 'Crear cuenta' },
  hero: {
    eyebrow: 'Ya en Colombia',
    title: 'Conexiones reales, cerca de ti',
    subtitle: 'Descubre personas disponibles en tu zona con un mapa que protege la ubicación de todas. Sin direcciones, sin rastreo: solo zonas aproximadas.',
    ctaWoman: 'Soy mujer',
    ctaMan: 'Soy hombre',
    note: 'Solo mayores de 18 años. Perfiles de mujeres verificados.',
  },
  how: {
    title: 'Cómo funciona',
    women: 'Para ellas',
    men: 'Para ellos',
    w: ['Crea tu perfil y verifica tu identidad.', 'Activa tu disponibilidad cuando quieras y decide quién te escribe.', 'Acepta solo las solicitudes que te interesen y conversa con calma.'],
    m: ['Regístrate gratis y verifica tu teléfono.', 'Explora el mapa o el listado de personas disponibles cerca.', 'Envía una solicitud. Si la acepta, se abre el chat.'],
  },
  benefits: {
    title: 'Pensada para que te sientas segura',
    items: [
      ['Zonas, no direcciones', 'El mapa muestra áreas de unos 5 km y distancias aproximadas. Tu ubicación exacta nunca sale del servidor.'],
      ['Tú decides', 'Elige quién puede enviarte solicitudes, ocúltate con un toque y bloquea a quien quieras.'],
      ['Perfiles verificados', 'Las mujeres verifican identidad y edad, y cada foto pasa por moderación antes de publicarse.'],
      ['Chat privado', 'Solo hay conversación cuando ella acepta. Los mensajes se pueden reportar y los bloqueos son inmediatos.'],
    ],
  },
  safety: {
    title: 'Seguridad y privacidad',
    items: [
      'Nunca mostramos coordenadas GPS ni domicilios.',
      'Las búsquedas tienen límites para impedir el rastreo por triangulación.',
      'La ubicación exacta solo se comparte con tu permiso, por tiempo limitado y revocable.',
      'Toda la autorización se verifica en el servidor, no en la aplicación.',
    ],
  },
  faq: {
    title: 'Preguntas frecuentes',
    items: [
      ['¿Es gratis?', 'Para los hombres, sí. Para las mujeres, las primeras 100 usuarias tienen registro gratuito y 500 créditos promocionales.'],
      ['¿Alguien puede ver dónde vivo?', 'No. Solo se muestra una zona aproximada de unos 5 km y una distancia redondeada.'],
      ['¿Qué son los créditos?', 'Puntos promocionales para destacar tu perfil. No tienen valor en dinero ni se pueden transferir.'],
      ['¿Cómo invito a una amiga?', 'Desde tu panel compartes tu código. Cuando ella se verifica, recibes 100 créditos.'],
      ['¿Puedo desaparecer del mapa?', 'Sí, al instante. Desactiva tu disponibilidad u oculta tu perfil.'],
    ],
  },
  footer: { privacy: 'Política de privacidad', terms: 'Términos y condiciones', contact: 'Contacto y soporte', rights: 'Todos los derechos reservados.' },
  auth: {
    loginTitle: 'Bienvenida de nuevo', loginSubtitle: 'Ingresa con tu correo y contraseña.',
    email: 'Correo electrónico', password: 'Contraseña', submitLogin: 'Ingresar', forgot: '¿Olvidaste tu contraseña?',
    noAccount: '¿No tienes cuenta?', haveAccount: '¿Ya tienes cuenta?',
    chooseTitle: 'Crea tu cuenta', chooseSubtitle: 'Cada experiencia está pensada para ti.',
    womanCard: 'Soy mujer', womanCardText: 'Perfil verificado, control total de tu visibilidad y créditos de bienvenida.',
    manCard: 'Soy hombre', manCardText: 'Registro gratis en un minuto. Verifica tu teléfono para escribir.',
    womanTitle: 'Registro para mujeres', manTitle: 'Registro para hombres',
    displayName: 'Nombre visible', birthDate: 'Fecha de nacimiento', phone: 'Teléfono móvil', city: 'Ciudad',
    referral: 'Código de invitación (opcional)', terms: 'Acepto los términos y la política de privacidad, y confirmo que soy mayor de 18 años.',
    submitSignup: 'Crear cuenta', checkEmail: 'Revisa tu correo para confirmar la cuenta. Luego podrás ingresar.',
    resetTitle: 'Recupera tu contraseña', resetSubmit: 'Enviar enlace', resetSent: 'Si el correo existe, te enviamos un enlace para cambiar la contraseña.',
    newPassword: 'Nueva contraseña', updatePassword: 'Guardar contraseña', demoHint: 'Demo: usa demo.andres@demo.lovenza.invalid o demo.valentina@demo.lovenza.invalid con la contraseña LovenzaDemo2026.',
  },
  app: {
    explore: 'Explorar', panel: 'Mi panel', requests: 'Solicitudes', chats: 'Chats', favorites: 'Favoritos', profile: 'Mi perfil',
    credits: 'Créditos', settings: 'Ajustes', logout: 'Cerrar sesión',
  },
  common: { save: 'Guardar', saving: 'Guardando…', cancel: 'Cancelar', loading: 'Cargando…', retry: 'Reintentar', back: 'Volver', empty: 'Nada por aquí todavía.' },
};
export type Dictionary = typeof es;
