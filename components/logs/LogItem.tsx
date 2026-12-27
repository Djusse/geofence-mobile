import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '@/constants/theme';
import { tr } from '@/i18n';
import type { LogEntry } from '@/types/log.types';
import { formatLogTimestamp } from '@/utils/formatters';

function describe(log: LogEntry): string {
  if (log.status === 'error') {
    return log.errorMessage ?? tr("Échec d'envoi");
  }
  const alerts = log.alertesDeclenchees ?? 0;
  return [
    log.measureCount > 1 ? tr('{0} mesures envoyées', log.measureCount) : tr('{0} mesure envoyée', log.measureCount),
    alerts > 1 ? tr('{0} alertes', alerts) : alerts === 1 ? tr('{0} alerte', alerts) : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

export function LogItem({ log }: { log: LogEntry }) {
  const failed = log.status === 'error';
  return (
    <View style={styles.row}>
      <Ionicons
        name={failed ? 'close-circle' : 'checkmark-circle'}
        size={20}
        color={failed ? colors.error : colors.success}
      />
      <View style={styles.text}>
        <Text style={styles.summary}>{describe(log)}</Text>
        <Text style={styles.time}>{formatLogTimestamp(log.timestamp)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  summary: {
    fontSize: typography.fontSize.base,
    color: colors.ink,
  },
  time: {
    fontSize: typography.fontSize.sm,
    color: colors.inkMuted,
  },
});
