import type { Dictionary } from './es';

export const pt: Dictionary = {
  nav: { how: 'Como funciona', safety: 'Segurança', faq: 'Perguntas', login: 'Entrar', signup: 'Criar conta' },
  hero: {
    title: 'Gente perto de você,',
    titleItalic: 'sem dizer onde você mora.',
    subtitle: 'Veja quem está disponível na sua região para namoro, encontros, amizade ou algo casual. O mapa mostra áreas de uns 5 km, nunca endereços.',
    cta: 'Criar meu perfil',
    ctaSecondary: 'Já tenho conta',
    note: 'Somente maiores de 18 anos · Revisamos cada perfil antes de publicar',
  },
  manifesto: {
    kicker: 'Para quem é',
    title: 'Um mesmo perfil para todas as pessoas.',
    text: 'Mulheres, homens, pessoas trans e não binárias usam o mesmo cadastro e os mesmos filtros. Você escolhe como se apresenta, quem quer conhecer e quem pode te escrever.',
  },
  how: {
    title: 'Como funciona',
    steps: [
      ['Crie seu perfil', 'Conte como você se identifica, o que procura e quem quer conhecer. Revisamos o perfil e as fotos antes de publicar.'],
      ['Ative sua disponibilidade', 'Você aparece no mapa dentro de uma área aproximada. Para sair do mapa, é só desativar.'],
      ['Envie ou aceite solicitações', 'O chat só abre quando a outra pessoa aceita.'],
    ],
  },
  safety: {
    title: 'Privacidade',
    items: [
      ['Áreas, não endereços', 'O mapa mostra áreas de uns 5 km e distâncias arredondadas. Suas coordenadas não saem do servidor.'],
      ['Interesse mútuo', 'Por padrão você só vê quem também quer conhecer alguém como você.'],
      ['Localização exata com permissão', 'Se você compartilhar com alguém, é por tempo limitado e pode ser revogada.'],
      ['Denunciar e bloquear', 'Funciona na hora em qualquer perfil ou chat. As buscas têm limites para ninguém te rastrear.'],
    ],
  },
  faq: {
    title: 'Perguntas frequentes',
    items: [
      ['Quanto custa?', 'Nada. As primeiras 100 pessoas verificadas também ganham 500 créditos.'],
      ['O que são créditos?', 'Pontos para destacar seu perfil. Não podem ser trocados por dinheiro nem transferidos.'],
      ['O que significa o selo dourado?', 'Que a pessoa tirou uma selfie fazendo um gesto aleatório e a equipe confirmou que bate com as fotos.'],
      ['O que são os planos?', 'Encontros grátis em lugares públicos da sua cidade, como um café, uma caminhada ou uma aula de dança. A equipe revisa cada plano antes de publicar.'],
      ['Sou obrigado a informar minha orientação?', 'Não. É opcional e só aparece no seu perfil se você escolher.'],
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
