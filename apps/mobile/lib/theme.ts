export const colors = {
  // Brand
  primary: '#1A237E',      // deep navy
  primaryLight: '#3949AB',
  primaryDark: '#0D1657',
  accent: '#E53935',       // civic red

  // Party
  democrat: '#1976D2',
  republican: '#D32F2F',
  independent: '#6A1B9A',
  nonpartisan: '#455A64',

  // Alignment
  supports: '#2E7D32',
  contradicts: '#C62828',
  notRelated: '#78909C',

  // Commitment status
  kept: '#2E7D32',
  broken: '#C62828',
  inProgress: '#F57C00',
  stalled: '#78909C',

  // UI
  background: '#F5F7FA',
  surface: '#FFFFFF',
  border: '#E0E0E0',
  divider: '#EEEEEE',

  // Text
  textPrimary: '#212121',
  textSecondary: '#757575',
  textDisabled: '#BDBDBD',
  textInverse: '#FFFFFF',

  // Semantic
  success: '#2E7D32',
  warning: '#F57C00',
  error: '#C62828',
  info: '#1565C0',
}

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
}

export const radius = {
  sm: 6,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
}

export const typography = {
  h1: { fontSize: 28, fontWeight: '700' as const, lineHeight: 36 },
  h2: { fontSize: 22, fontWeight: '700' as const, lineHeight: 30 },
  h3: { fontSize: 18, fontWeight: '600' as const, lineHeight: 26 },
  h4: { fontSize: 16, fontWeight: '600' as const, lineHeight: 24 },
  body: { fontSize: 15, fontWeight: '400' as const, lineHeight: 22 },
  bodySmall: { fontSize: 13, fontWeight: '400' as const, lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: '400' as const, lineHeight: 18 },
  label: { fontSize: 11, fontWeight: '600' as const, lineHeight: 16, letterSpacing: 0.5 },
}
