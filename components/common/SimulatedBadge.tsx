import type { ViewStyle } from 'react-native';

import { msg, tr } from '@/i18n';
import { Badge } from '@/components/ui/Badge';

const SIMULATED_BADGE_LABEL = msg('Simulé');

interface SimulatedBadgeProps {
  style?: ViewStyle;
}

/** Mention « Simulé » : la mesure ne vient pas d'un capteur du téléphone. */
export function SimulatedBadge({ style }: SimulatedBadgeProps) {
  return <Badge label={tr(SIMULATED_BADGE_LABEL)} variant="neutral" style={style} />;
}
