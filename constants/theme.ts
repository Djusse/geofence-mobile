import type { TextStyle, ViewStyle } from 'react-native';

/**
 * Thème lumineux — charte Yowfencer : blanc, bleu nuit et orange.
 * Aligné sur la palette web (`MARKETING` de geofence-frontend) :
 * bleu nuit #061939, orange #f35704.
 */
export const colors = {
  /** Bleu nuit — couleur principale (fonds, titres, boutons pleins). */
  primary: '#061939',
  primaryHover: '#0a2854',
  primaryLight: '#0d2a52',
  /** Dérivé sombre du bleu nuit, utilisé pour les ombres. */
  primaryDark: '#04122b',
  /** Teinte orange claire, pour les fonds de sélection. */
  primaryPale: '#fde8dc',
  primaryUltraLight: '#fff5ee',

  /** Orange charte — accent, mise en avant, succès. */
  accent: '#f35704',
  accentHover: '#e04e03',
  accentLight: '#fde8dc',
  accentUltraLight: '#fff5ee',
  accentMuted: 'rgba(243, 87, 4, 0.12)',

  night: '#061939',
  nightHover: '#0a2854',

  ink: '#061939',
  inkSecondary: '#0d2a52',
  inkMuted: '#475569',
  inkDisabled: '#94A3B8',

  white: '#FFFFFF',
  surface: '#f7f9fc',
  surfaceElevated: '#FFFFFF',
  border: '#E2E8F0',
  borderFocus: '#f35704',

  /** Le web utilise l'orange charte comme couleur de succès (`--gf-success`). */
  success: '#f35704',
  successLight: '#fde8dc',
  error: '#DC2626',
  errorLight: '#FEE2E2',
  warning: '#D97706',
  warningLight: '#FEF3C7',
  pause: '#475569',
  pauseLight: '#eef2f7',

  overlay: 'rgba(6, 25, 57, 0.45)',
  shimmer: '#fff5ee',
} as const;

export type ThemeColors = typeof colors;

export const typography = {
  fontFamily: {
    regular: 'System',
    mono: 'SpaceMono',
  },
  fontSize: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
    '4xl': 36,
  },
  fontWeight: {
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  } satisfies Record<string, TextStyle['fontWeight']>,
  lineHeight: {
    tight: 1.25,
    normal: 1.5,
    relaxed: 1.75,
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  '2xl': 48,
  '3xl': 64,
} as const;

export const borderRadius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
} as const;

export const shadows = {
  sm: {
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  md: {
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  lg: {
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 6,
  },
} satisfies Record<string, ViewStyle>;

export const theme = {
  colors,
  typography,
  spacing,
  borderRadius,
  shadows,
} as const;

export type Theme = typeof theme;
