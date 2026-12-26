import { tr } from '@/i18n';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import Animated, { FadeInDown, FadeOutUp } from 'react-native-reanimated';

import { SimulatedBadge } from '@/components/common/SimulatedBadge';
import { JsonViewer } from '@/components/logs/JsonViewer';
import { Card } from '@/components/ui/Card';
import { borderRadius, colors, spacing, typography } from '@/constants/theme';
import type { LogEntry } from '@/types/log.types';
import { formatDuration, formatLogTimestamp } from '@/utils/formatters';
import { countSimulatedMeasures } from '@/utils/simulationStatus';

interface LogItemProps {
  log: LogEntry;
  expanded?: boolean;
  onToggle?: (id: string) => void;
  onDelete?: (id: string) => void;
}

function getHttpCodeStyle(httpCode: number, errorMessage?: string): { color: string; label: string } {
  if (httpCode === 0 && errorMessage?.toLowerCase().includes('timeout')) {
    return { color: colors.pause, label: tr("Timeout") };
  }
  if (httpCode >= 200 && httpCode < 300) {
    return { color: colors.success, label: String(httpCode) };
  }
  if (httpCode >= 400 && httpCode < 500) {
    return { color: colors.warning, label: String(httpCode) };
  }
  if (httpCode >= 500) {
    return { color: colors.error, label: String(httpCode) };
  }
  if (httpCode === 0) {
    return { color: colors.pause, label: '—' };
  }
  return { color: colors.inkMuted, label: String(httpCode) };
}

function getStatusIconName(status: LogEntry['status']): keyof typeof Ionicons.glyphMap {
  return status === 'success' ? 'checkmark-circle' : 'close-circle';
}

function renderDeleteAction(onDelete: () => void) {
  return (
    <Pressable
      style={styles.deleteAction}
      onPress={onDelete}
      accessibilityRole="button"
      accessibilityLabel={tr("Supprimer ce log")}
    >
      <Ionicons name="trash-outline" size={22} color={colors.white} />
      <Text style={styles.deleteLabel}>{tr("Supprimer")}</Text>
    </Pressable>
  );
}

export function LogItem({ log, expanded: expandedProp, onToggle, onDelete }: LogItemProps) {
  const [internalExpanded, setInternalExpanded] = useState(false);
  const isControlled = expandedProp !== undefined;
  const expanded = isControlled ? expandedProp : internalExpanded;
  const canExpand = Boolean(onToggle) || log.payload != null;

  const httpStyle = getHttpCodeStyle(log.httpCode, log.errorMessage);
  const statusColor = log.status === 'success' ? colors.success : colors.error;
  const simulatedCount = countSimulatedMeasures(log.payload?.mesures);

  const handleToggle = () => {
    if (onToggle) {
      onToggle(log.id);
      return;
    }
    setInternalExpanded((current) => !current);
  };

  const content = (
    <Card style={styles.card} padding="md" elevated={false}>
      <Pressable
        onPress={canExpand ? handleToggle : undefined}
        disabled={!canExpand}
        accessibilityRole={canExpand ? 'button' : undefined}
        accessibilityLabel={tr("Log du {0}", formatLogTimestamp(log.timestamp))}
        accessibilityState={{ expanded: canExpand ? expanded : undefined }}
      >
        <View style={styles.header}>
          <Ionicons
            name={getStatusIconName(log.status)}
            size={20}
            color={statusColor}
            style={styles.statusIcon}
          />
          <View style={styles.headerContent}>
            <Text style={styles.timestamp}>{formatLogTimestamp(log.timestamp)}</Text>
            <Text style={styles.summary}>
              {log.status === 'success'
                ? [
                    log.measureCount > 1 ? tr('{0} mesures', log.measureCount) : tr('{0} mesure', log.measureCount),
                    log.alertesDeclenchees
                      ? log.alertesDeclenchees > 1
                        ? tr('{0} alertes', log.alertesDeclenchees)
                        : tr('{0} alerte', log.alertesDeclenchees)
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')
                : tr("Échec d'envoi")}
            </Text>
          </View>
          {canExpand ? (
            <Ionicons
              name={expanded ? 'chevron-up' : 'chevron-down'}
              size={16}
              color={colors.inkMuted}
              style={styles.chevron}
            />
          ) : null}
        </View>

        <View style={styles.metadata}>
          <View style={[styles.httpBadge, { backgroundColor: `${httpStyle.color}22` }]}>
            <Text style={[styles.httpCode, { color: httpStyle.color }]}>{httpStyle.label}</Text>
          </View>
          <Text style={styles.duration}>{formatDuration(log.duration)}</Text>
          {simulatedCount > 0 ? <SimulatedBadge style={styles.simulatedBadge} /> : null}
        </View>

        {simulatedCount > 0 ? (
          <Text style={styles.simulatedSummary}>
            {simulatedCount > 1
              ? tr('{0} mesures simulées sur {1}', simulatedCount, log.measureCount)
              : tr('{0} mesure simulée sur {1}', simulatedCount, log.measureCount)}
          </Text>
        ) : null}

        {log.errorMessage ? (
          <Text style={styles.errorMessage}>{log.errorMessage}</Text>
        ) : null}
      </Pressable>

      {expanded && log.payload ? (
        <Animated.View entering={FadeInDown.duration(200)} exiting={FadeOutUp.duration(150)}>
          <View style={styles.payloadWrap}>
            <JsonViewer data={log.payload} />
          </View>
        </Animated.View>
      ) : null}
    </Card>
  );

  if (!onDelete) {
    return content;
  }

  return (
    <Swipeable
      renderRightActions={() => renderDeleteAction(() => onDelete(log.id))}
      overshootRight={false}
    >
      {content}
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  statusIcon: {
    marginRight: spacing.sm,
    marginTop: 2,
  },
  headerContent: {
    flex: 1,
  },
  timestamp: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.ink,
  },
  summary: {
    fontSize: typography.fontSize.sm,
    color: colors.inkMuted,
    marginTop: 2,
  },
  chevron: {
    marginLeft: spacing.sm,
  },
  metadata: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
  httpBadge: {
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  httpCode: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    fontFamily: typography.fontFamily.mono,
  },
  duration: {
    fontSize: typography.fontSize.xs,
    color: colors.inkMuted,
    fontFamily: typography.fontFamily.mono,
  },
  simulatedBadge: {
    marginLeft: 'auto',
  },
  simulatedSummary: {
    marginTop: spacing.xs,
    fontSize: typography.fontSize.xs,
    fontStyle: 'italic',
    color: colors.error,
  },
  errorMessage: {
    marginTop: spacing.sm,
    fontSize: typography.fontSize.sm,
    color: colors.error,
  },
  payloadWrap: {
    marginTop: spacing.md,
  },
  deleteAction: {
    backgroundColor: colors.error,
    justifyContent: 'center',
    alignItems: 'center',
    width: 88,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  deleteLabel: {
    color: colors.white,
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
    marginTop: 2,
  },
});

export default LogItem;
