import { colors } from '@/constants/theme';

/**
 * Palette héritée du template Expo, conservée pour `components/Themed.tsx`.
 * Dérivée du thème Yowfencer (blanc / bleu nuit / orange) : plus aucune couleur
 * hors charte n'est définie ici.
 */
const tintColorLight = colors.accent;
const tintColorDark = colors.white;

export default {
  light: {
    text: colors.ink,
    background: colors.white,
    tint: tintColorLight,
    tabIconDefault: colors.inkDisabled,
    tabIconSelected: tintColorLight,
  },
  dark: {
    text: colors.white,
    background: colors.night,
    tint: tintColorDark,
    tabIconDefault: colors.inkDisabled,
    tabIconSelected: tintColorDark,
  },
};
