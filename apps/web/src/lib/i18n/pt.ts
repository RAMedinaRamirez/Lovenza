import type { Dictionary } from './es';

export const pt: Dictionary = {
  nav: { how: 'Como funciona', safety: 'Segurança', faq: 'Perguntas', login: 'Entrar', signup: 'Criar conta' },
  hero: {
    edition: 'Edição Colômbia · Nº 01',
    title: 'A arte de',
    titleItalic: 'se encontrar perto',
    subtitle: 'Pessoas reais disponíveis na sua região, num mapa que nunca revela onde alguém mora. Para todas as identidades, todas as orientações e tudo o que você procura: namoro, amizade ou algo casual.',
    cta: 'Criar meu perfil',
    ctaSecondary: 'Já tenho conta',
    note: 'Somente maiores de 18 anos · Perfis revisados um a um',
  },
  manifesto: {
    kicker: 'Manifesto',
    title: 'Para todas as pessoas.',
    text: 'Mulheres, homens, pessoas trans e não binárias: todas têm o mesmo perfil, as mesmas ferramentas e o mesmo controle. Você decide como se apresenta, quem quer conhecer e quem pode te escrever.',
  },
  how: {
    title: 'Como funciona',
    steps: [
      ['Seu perfil, suas regras', 'Conte como você se identifica, o que procura e quem quer conhecer. Revisamos cada perfil e cada foto antes de publicar.'],
      ['Apareça quando quiser', 'Ative sua disponibilidade e apareça no mapa por região aproximada. Desapareça com um toque.'],
      ['Converse com calma', 'Envie ou receba solicitações. O chat privado só abre quando a outra pessoa aceita.'],
    ],
  },
  benefits: {
    title: 'Pensado para você se sentir à vontade',
    items: [
      ['Regiões, não endereços', 'O mapa mostra áreas de ~5 km e distâncias arredondadas. Sua localização exata nunca sai do servidor.'],
      ['Filtros respeitosos', 'Busque pelo que quer: namoro, encontros, amizade ou algo casual, por identidade, orientação, idade e distância.'],
      ['Interesse mútuo', 'Por padrão você só vê quem também quer conhecer alguém como você.'],
      ['Chat privado', 'Só há conversa quando os dois lados querem. Denunciar e bloquear é imediato.'],
    ],
  },
  quote: { text: 'Perto, mas nunca exposta. Visível, mas sempre nos seus termos.', by: 'Princípio de design da Lovenza' },
  safety: {
    title: 'Segurança e privacidade',
    items: [
      'Nunca mostramos coordenadas GPS nem endereços.',
      'As buscas têm limites para impedir rastreamento por triangulação.',
      'A localização exata só é compartilhada com sua permissão, por tempo limitado e revogável.',
      'Sua orientação é opcional e só aparece se você escolher.',
    ],
  },
  faq: {
    title: 'Perguntas frequentes',
    items: [
      ['É grátis?', 'Sim. As primeiras 100 pessoas verificadas também recebem 500 créditos promocionais.'],
      ['Quem pode usar o app?', 'Qualquer pessoa adulta: mulheres, homens, pessoas trans, não binárias e de outras identidades.'],
      ['Alguém pode ver onde eu moro?', 'Não. Só aparece uma região aproximada de ~5 km e uma distância arredondada.'],
      ['O que são créditos?', 'Pontos promocionais para destacar seu perfil. Não têm valor em dinheiro nem podem ser transferidos.'],
      ['Posso sumir do mapa?', 'Sim, na hora. Desative sua disponibilidade ou oculte seu perfil.'],
      ['O que significa o selo dourado?', 'Que a pessoa se verificou com uma selfie fazendo um gesto aleatório e a equipe confirmou que é quem aparece nas fotos.'],
      ['O que são os planos?', 'Encontros gratuitos em lugares públicos da sua cidade: um café, uma caminhada, uma aula de dança. A equipe revisa cada plano antes de publicar.'],
    ],
  },
  footer: { privacy: 'Política de privacidade', terms: 'Termos e condições', contact: 'Contato e suporte', rights: 'Todos os direitos reservados.' },
  auth: {
    loginTitle: 'Que bom te ver', loginSubtitle: 'Entre com seu e-mail e senha.',
    email: 'E-mail', password: 'Senha', submitLogin: 'Entrar', forgot: 'Esqueceu a senha?',
    noAccount: 'Não tem conta?', haveAccount: 'Já tem conta?',
    signupTitle: 'Crie seu perfil', signupSubtitle: 'Um só cadastro para todas as pessoas. Você pode mudar esses dados quando quiser.',
    gender: 'Eu me identifico como', orientation: 'Orientação (opcional)', orientationNone: 'Prefiro não dizer',
    interestedIn: 'Quero conhecer', interestedInHint: 'Se não escolher nada, verá todas as pessoas.',
    lookingFor: 'Estou procurando',
    displayName: 'Nome de exibição', birthDate: 'Data de nascimento', phone: 'Celular (opcional)', city: 'Cidade',
    referral: 'Código de convite (opcional)', terms: 'Aceito os termos e a política de privacidade e confirmo que tenho 18 anos ou mais.',
    submitSignup: 'Criar conta', checkEmail: 'Verifique seu e-mail para confirmar a conta. Depois você poderá entrar.',
    resetTitle: 'Recupere sua senha', resetSubmit: 'Enviar link', resetSent: 'Se o e-mail existir, enviamos um link para trocar a senha.',
    newPassword: 'Nova senha', updatePassword: 'Salvar senha', demoHint: 'Demo: use demo.andres@demo.lovenza.invalid, demo.valentina@demo.lovenza.invalid ou demo.sam@demo.lovenza.invalid com a senha LovenzaDemo2026.',
  },
  app: { explore: 'Explorar', panel: 'Meu painel', requests: 'Solicitações', chats: 'Chats', favorites: 'Favoritos', profile: 'Meu perfil', credits: 'Créditos', settings: 'Ajustes', logout: 'Sair' },
  common: { save: 'Salvar', saving: 'Salvando…', cancel: 'Cancelar', loading: 'Carregando…', retry: 'Tentar de novo', back: 'Voltar', empty: 'Nada por aqui ainda.' },
};
