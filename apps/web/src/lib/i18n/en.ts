import type { Dictionary } from './es';

export const en: Dictionary = {
  nav: { how: 'How it works', safety: 'Safety', faq: 'FAQ', login: 'Sign in', signup: 'Create account' },
  hero: {
    title: 'People near you,',
    titleItalic: 'without saying where you live.',
    subtitle: 'See who is available around you for a relationship, dates, friendship or something casual. The map shows areas of about 5 km, never addresses.',
    cta: 'Create my profile',
    ctaSecondary: 'I have an account',
    note: 'Adults 18+ only · We review every profile before it goes live',
  },
  manifesto: {
    kicker: 'Who it is for',
    title: 'One profile for everyone.',
    text: 'Women, men, trans and non-binary people use the same sign-up and the same filters. You choose how you present yourself, who you want to meet and who can message you.',
  },
  how: {
    title: 'How it works',
    steps: [
      ['Create your profile', 'Say how you identify, what you are looking for and who you want to meet. We review the profile and photos before publishing them.'],
      ['Turn on availability', 'You show up on the map inside an approximate area. Turn it off to leave the map.'],
      ['Send or accept requests', 'The chat opens only when the other person accepts.'],
    ],
  },
  safety: {
    title: 'Privacy',
    items: [
      ['Areas, not addresses', 'The map shows areas of about 5 km and rounded distances. Your coordinates never leave the server.'],
      ['Mutual interest', 'By default you only see people who also want to meet someone like you.'],
      ['Exact location by consent', 'If you share it with someone, it is for a limited time and you can revoke it.'],
      ['Report and block', 'Works instantly from any profile or chat. Searches are rate-limited so nobody can track you.'],
    ],
  },
  faq: {
    title: 'FAQ',
    items: [
      ['How much does it cost?', 'Nothing. The first 100 verified people also get 500 free credits.'],
      ['What are credits?', 'Points to feature your profile. They cannot be exchanged for money or transferred.'],
      ['What does the gold badge mean?', 'The person took a selfie doing a random gesture and our team confirmed it matches their photos.'],
      ['What are plans?', 'Free meetups in public places in your city, like a coffee, a hike or a dance class. Our team reviews every plan before it goes live.'],
      ['Do I have to share my orientation?', 'No. It is optional and only shows on your profile if you choose it.'],
    ],
  },
  footer: { privacy: 'Privacy policy', terms: 'Terms and conditions', contact: 'Contact and support', rights: 'All rights reserved.' },
  auth: {
    loginTitle: 'Good to see you', loginSubtitle: 'Sign in with your email and password.',
    email: 'Email', password: 'Password', submitLogin: 'Sign in', forgot: 'Forgot your password?',
    noAccount: 'No account yet?', haveAccount: 'Already have an account?',
    signupTitle: 'Create your profile', signupSubtitle: 'One sign-up for everyone. You can change these details anytime.',
    gender: 'I identify as', orientation: 'Orientation (optional)', orientationNone: 'Prefer not to say',
    interestedIn: 'I want to meet', interestedInHint: 'Leave empty to see everyone.',
    lookingFor: 'I am looking for',
    displayName: 'Display name', birthDate: 'Date of birth', phone: 'Mobile phone (optional)', city: 'City',
    referral: 'Invitation code (optional)', terms: 'I accept the terms and privacy policy and confirm I am 18 or older.',
    submitSignup: 'Create account', checkEmail: 'Check your email to confirm your account. Then you can sign in.',
    resetTitle: 'Reset your password', resetSubmit: 'Send link', resetSent: 'If the email exists, we sent you a link to change your password.',
    newPassword: 'New password', updatePassword: 'Save password', demoHint: 'Demo: use demo.andres@demo.lovenza.invalid, demo.valentina@demo.lovenza.invalid or demo.sam@demo.lovenza.invalid with password LovenzaDemo2026.',
  },
  app: { explore: 'Explore', panel: 'Dashboard', requests: 'Requests', chats: 'Chats', favorites: 'Favorites', profile: 'My profile', credits: 'Credits', settings: 'Settings', logout: 'Sign out' },
  common: { save: 'Save', saving: 'Saving…', cancel: 'Cancel', loading: 'Loading…', retry: 'Retry', back: 'Back', empty: 'Nothing here yet.' },
};
