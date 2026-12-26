import { tr } from '@/i18n';
import { StyleSheet, Text, View } from 'react-native';

import { borderRadius, colors, spacing, typography } from '@/constants/theme';
import type { LogEntry } from '@/types/log.types';
import { formatRelativeTime } from '@/utils/formatters';

interface LogSummaryBannerProps {
  logs: LogEntry[];
}

export function LogSummaryBanner({ logs }: LogSummaryBannerProps) {
  const total = logs.length;
  const successCount = logs.filter((log) => log.status === 'success').length;
  const errorCount = logs.filter((log) => log.status === 'error').length;
  const successRate = total > 0 ? Math.round((successCount / total) * 100) : 0;

  const lastError = [...logs].reverse().find((log) => log.status === 'error');

  return (
    <View style={styles.banner} accessibilityRole="summary">
      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{total}</Text>
          <Text style={styles.statLabel}>{tr("Total")}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.stat}>
          <Text style={[styles.statValue, { color: colors.success }]}>{successRate}%</Text>
          <Text style={styles.statLabel}>{tr("Succès")}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.stat}>
          <Text style={[styles.statValue, errorCount > 0 ? { color: colors.error } : null]}>
            {errorCount}
          </Text>
          <Text style={styles.statLabel}>{tr("Erreurs")}</Text>
        </View>
      </View>
      {lastError ? (
        <Text style={styles.lastError} numberOfLines={2}>
          {tr("Dernière erreur · ")}{formatRelativeTime(lastError.timestamp)}
          {lastError.errorMessage ? ` — ${lastError.errorMessage}` : ''}
        </Text>
      ) : (
        <Text style={styles.lastErrorOk}>{tr("Aucune erreur récente")}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    color: colors.ink,
  },
  statLabel: {
    fontSize: typography.fontSize.xs,
    color: colors.inkMuted,
    marginTop: 2,
  },
  divider: {
    width: 1,
    height: 32,
    backgroundColor: colors.border,
  },
  lastError: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    fontSize: typography.fontSize.xs,
    color: colors.error,
    lineHeight: typography.fontSize.xs * typography.lineHeight.normal,
  },
  lastErrorOk: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    fontSize: typography.fontSize.xs,
    color: colors.success,
  },
});

export default LogSummaryBanner;
