// Tokens de diseño compartidos (web y móvil). Los componentes se construyen en la etapa 2.
export const colors = {
  brand: { 50: '#FDF2F5', 100: '#FBE4EB', 300: '#F09BB4', 500: '#C8325F', 600: '#A8244D', 700: '#861C3D', 900: '#3E0C1C' },
  gold: { 400: '#D9B26F', 500: '#C59A4F' },
  ink: { 50: '#F7F7F8', 100: '#EDEDF0', 300: '#B9BAC3', 500: '#6E7080', 700: '#30323D', 900: '#121218' },
  status: { availableNow: '#1FA971', availableSoon: '#E8A33D', unavailable: '#9A9CA8' },
} as const;

export const radii = { sm: 8, md: 14, lg: 20, xl: 28, full: 9999 } as const;
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, '2xl': 32 } as const;
export const fonts = { display: 'Fraunces, Georgia, serif', body: 'Inter, system-ui, sans-serif' } as const;
