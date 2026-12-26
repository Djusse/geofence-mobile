import { tr } from '@/i18n';
import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '@/constants/theme';
import type { NetworkStatus } from '@/types/common.types';

interface ConnectionStatusProps {
  status: NetworkStatus;
  size?: 'sm' | 'md';
  showLabel?: boolean;
  variant?: 'default' | 'onDark';
}

function getIndicatorColor(status: NetworkStatus): string {
  if (!status.connected) {
    return colors.error;
  }
  if (status.type === 'INCONNUE') {
    return colors.inkDisabled;
  }
  return colors.success;
}

function getLabel(status: NetworkStatus): string {
  if (!status.connected) {
    return tr("Hors ligne");
  }
  if (status.type === 'INCONNUE') {
    return tr("Connexion inconnue");
  }
  return status.label;
}

export function ConnectionStatus({
  status,
  size = 'md',
  showLabel = true,
  variant = 'default',
}: ConnectionStatusProps) {
  const dotSize = size === 'sm' ? 8 : 10;
  const label = getLabel(status);
  const labelColor = variant === 'onDark' ? 'rgba(255,255,255,0.9)' : undefined;

  return (
    <View style={styles.container} testID="connection-status">
      <View
        style={[
          styles.dot,
          {
            width: dotSize,
            height: dotSize,
            borderRadius: dotSize / 2,
            backgroundColor: getIndicatorColor(status),
          },
        ]}
      />
      {showLabel ? (
        <Text style={[styles.label, size === 'sm' && styles.labelSm, labelColor ? { color: labelColor } : null]}>
          {label}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    marginRight: spacing.sm,
  },
  label: {
    fontSize: typography.fontSize.sm,
    color: colors.inkSecondary,
    fontWeight: typography.fontWeight.medium,
  },
  labelSm: {
    fontSize: typography.fontSize.xs,
  },
});

export default ConnectionStatus;
