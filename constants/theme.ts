import type { TextStyle, ViewStyle } from 'react-native';

/** Thème lumineux — noir & bleu */
export const colors = {
  primary: '#2563EB',
  primaryHover: '#1D4ED8',
  primaryLight: '#3B82F6',
  primaryDark: '#1E3A8A',
  primaryPale: '#DBEAFE',
  primaryUltraLight: '#EFF6FF',

  ink: '#0F172A',
  inkSecondary: '#1E293B',
  inkMuted: '#475569',
  inkDisabled: '#94A3B8',

  white: '#FFFFFF',
  surface: '#F8FAFC',
  surfaceElevated: '#FFFFFF',
  border: '#E2E8F0',
  borderFocus: '#2563EB',

  success: '#059669',
  successLight: '#D1FAE5',
  error: '#DC2626',
  errorLight: '#FEE2E2',
  warning: '#D97706',
  warningLight: '#FEF3C7',
  pause: '#7C3AED',
  pauseLight: '#EDE9FE',

  gradientStart: '#2563EB',
  gradientMid: '#3B82F6',
  gradientEnd: '#1E3A8A',

  overlay: 'rgba(15, 23, 42, 0.45)',
  shimmer: '#EFF6FF',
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
