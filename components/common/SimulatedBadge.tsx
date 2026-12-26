import type { ViewStyle } from 'react-native';

import { msg, tr } from '@/i18n';
import { Badge } from '@/components/ui/Badge';

/** Libellé unique de la mention « Simulé » (aligné sur le dashboard web). */
export const SIMULATED_BADGE_LABEL = msg('Simulé');

/** Explication affichée à côté du badge sur les écrans de détail. */
export const SIMULATED_BADGE_HINT = msg(
  'Grandeur simulée : les valeurs sont générées par l’application, pas par un capteur physique du téléphone.',
);

interface SimulatedBadgeProps {
  style?: ViewStyle;
}

/**
 * Badge rouge « Simulé » — décision A4/Q5 : toute mesure qui ne provient pas
 * d'un capteur physique du téléphone doit être signalée explicitement.
 *
 * La variante `error` de `Badge` fournit le fond rouge clair et le texte rouge
 * (`colors.errorLight` / `colors.error`), identiques au badge web.
 */
export function SimulatedBadge({ style }: SimulatedBadgeProps) {
  return <Badge label={tr(SIMULATED_BADGE_LABEL)} variant="error" style={style} />;
}

export default SimulatedBadge;
