import type { Dictionary } from './es';
export const en: Dictionary = {
  nav: { how: 'How it works', safety: 'Safety', faq: 'FAQ', login: 'Sign in', signup: 'Create account' },
  hero: {
    eyebrow: 'Now in Colombia',
    title: 'Real connections, close to you',
    subtitle: 'Discover people available nearby on a map that protects everyone’s location. No addresses, no tracking: only approximate areas.',
    ctaWoman: 'I’m a woman', ctaMan: 'I’m a man',
    note: '18+ only. Women’s profiles are verified.',
  },
  how: {
    title: 'How it works', women: 'For her', men: 'For him',
    w: ['Create your profile and verify your identity.', 'Turn on availability whenever you want and decide who can write to you.', 'Accept only the requests you like and chat at your own pace.'],
    m: ['Sign up for free and verify your phone.', 'Explore the map or the list of people available nearby.', 'Send a request. If she accepts, the chat opens.'],
  },
  benefits: {
    title: 'Designed so you feel safe',
    items: [
      ['Areas, not addresses', 'The map shows ~5 km areas and approximate distances. Your exact location never leaves the server.'],
      ['You decide', 'Choose who can send you requests, hide with one tap and block anyone.'],
      ['Verified profiles', 'Women verify identity and age, and every photo is moderated before it goes live.'],
      ['Private chat', 'A conversation only starts when she accepts. Messages can be reported and blocks are instant.'],
    ],
  },
  safety: {
    title: 'Safety and privacy',
    items: [
      'We never show GPS coordinates or home addresses.',
      'Searches are rate-limited to prevent triangulation.',
      'Exact location is shared only with your consent, for a limited time, and can be revoked.',
      'All authorization is enforced on the server, not in the app.',
    ],
  },
  faq: {
    title: 'Frequently asked questions',
    items: [
      ['Is it free?', 'For men, yes. For women, the first 100 users sign up for free and get 500 promotional credits.'],
      ['Can anyone see where I live?', 'No. Only an approximate ~5 km area and a rounded distance are shown.'],
      ['What are credits?', 'Promotional points to boost your profile. They have no cash value and cannot be transferred.'],
      ['How do I invite a friend?', 'Share your code from your dashboard. When she is verified, you get 100 credits.'],
      ['Can I disappear from the map?', 'Yes, instantly. Turn off availability or hide your profile.'],
    ],
  },
  footer: { privacy: 'Privacy policy', terms: 'Terms and conditions', contact: 'Contact and support', rights: 'All rights reserved.' },
  auth: {
    loginTitle: 'Welcome back', loginSubtitle: 'Sign in with your email and password.',
    email: 'Email', password: 'Password', submitLogin: 'Sign in', forgot: 'Forgot your password?',
    noAccount: 'No account yet?', haveAccount: 'Already have an account?',
    chooseTitle: 'Create your account', chooseSubtitle: 'Each experience is designed for you.',
    womanCard: 'I’m a woman', womanCardText: 'Verified profile, full control of your visibility and welcome credits.',
    manCard: 'I’m a man', manCardText: 'Free sign-up in a minute. Verify your phone to send messages.',
    womanTitle: 'Sign up for women', manTitle: 'Sign up for men',
    displayName: 'Display name', birthDate: 'Date of birth', phone: 'Mobile phone', city: 'City',
    referral: 'Invitation code (optional)', terms: 'I accept the terms and privacy policy and confirm I am 18 or older.',
    submitSignup: 'Create account', checkEmail: 'Check your email to confirm your account. Then you can sign in.',
    resetTitle: 'Reset your password', resetSubmit: 'Send link', resetSent: 'If the email exists, we sent you a link to change your password.',
    newPassword: 'New password', updatePassword: 'Save password', demoHint: 'Demo: use demo.andres@demo.lovenza.invalid or demo.valentina@demo.lovenza.invalid with password LovenzaDemo2026.',
  },
  app: { explore: 'Explore', panel: 'Dashboard', requests: 'Requests', chats: 'Chats', favorites: 'Favorites', profile: 'My profile', credits: 'Credits', settings: 'Settings', logout: 'Sign out' },
  common: { save: 'Save', saving: 'Saving…', cancel: 'Cancel', loading: 'Loading…', retry: 'Retry', back: 'Back', empty: 'Nothing here yet.' },
};
