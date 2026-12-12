import type { Dictionary } from './es';

export const en: Dictionary = {
  nav: { how: 'How it works', safety: 'Safety', faq: 'FAQ', login: 'Sign in', signup: 'Create account' },
  hero: {
    edition: 'Colombia Edition · No. 01',
    title: 'The art of',
    titleItalic: 'meeting nearby',
    subtitle: 'Real people available around you, on a map that never reveals where anyone lives. For every identity, every orientation and whatever you are looking for: a partner, friendship or something casual.',
    cta: 'Create my profile',
    ctaSecondary: 'I have an account',
    note: 'Adults 18+ only · Every profile reviewed by hand',
  },
  manifesto: {
    kicker: 'Manifesto',
    title: 'For everyone.',
    text: 'Women, men, trans and non-binary people: everyone gets the same profile, the same tools and the same control. You decide how you present yourself, who you want to meet and who can message you.',
  },
  how: {
    title: 'How it works',
    steps: [
      ['Your profile, your rules', 'Tell us how you identify, what you are looking for and who you want to meet. We review every profile and photo before publishing.'],
      ['Show up when you want', 'Turn on availability and appear on the map by approximate area. Disappear with one tap.'],
      ['Talk at your pace', 'Send or receive requests. A private chat opens only when the other person accepts.'],
    ],
  },
  benefits: {
    title: 'Designed so you feel at ease',
    items: [
      ['Areas, not addresses', 'The map shows ~5 km areas and rounded distances. Your exact location never leaves the server.'],
      ['Respectful filters', 'Search for what you want: a partner, dates, friendship or something casual, by identity, orientation, age and distance.'],
      ['Mutual interest', 'By default you only see people who also want to meet someone like you.'],
      ['Private chat', 'Conversations only happen when both sides want them. Reporting and blocking are instant.'],
    ],
  },
  quote: { text: 'Close, but never exposed. Visible, but always on your terms.', by: 'Lovenza design principle' },
  safety: {
    title: 'Safety and privacy',
    items: [
      'We never show GPS coordinates or home addresses.',
      'Searches are rate-limited to prevent triangulation.',
      'Exact location is shared only with your consent, for a limited time, and can be revoked.',
      'Your orientation is optional and only shown if you choose.',
    ],
  },
  faq: {
    title: 'Frequently asked questions',
    items: [
      ['Is it free?', 'Yes. The first 100 verified people also get 500 promotional credits.'],
      ['Who can use the app?', 'Any adult: women, men, trans, non-binary people and other identities.'],
      ['Can anyone see where I live?', 'No. Only an approximate ~5 km area and a rounded distance are shown.'],
      ['What are credits?', 'Promotional points to highlight your profile. They have no cash value and cannot be transferred.'],
      ['Can I disappear from the map?', 'Yes, instantly. Turn off availability or hide your profile.'],
      ['What does the gold badge mean?', 'The person verified with a selfie doing a random gesture, and our team confirmed they match their photos.'],
      ['What are plans?', 'Free meetups in public places in your city: a coffee, a hike, a dance class. Our team reviews every plan before it goes live.'],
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
