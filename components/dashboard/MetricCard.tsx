import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { colors, spacing, typography } from '@/constants/theme';

interface MetricCardProps {
  title: string;
  value: string;
  subtitle?: string;
  variant?: 'default' | 'success' | 'error';
  icon?: keyof typeof Ionicons.glyphMap;
}

function getValueColor(variant: MetricCardProps['variant']): string {
  switch (variant) {
    case 'success':
      return colors.success;
    case 'error':
      return colors.error;
    default:
      return colors.ink;
  }
}

function getIconColor(variant: MetricCardProps['variant']): string {
  switch (variant) {
    case 'success':
      return colors.success;
    case 'error':
      return colors.error;
    default:
      return colors.primary;
  }
}

export function MetricCard({
  title,
  value,
  subtitle,
  variant = 'default',
  icon,
}: MetricCardProps) {
  return (
    <Card style={styles.card} padding="md">
      <View style={styles.header}>
        {icon ? (
          <View style={[styles.iconWrap, { backgroundColor: `${getIconColor(variant)}18` }]}>
            <Ionicons name={icon} size={18} color={getIconColor(variant)} />
          </View>
        ) : null}
        <Text style={styles.title}>{title}</Text>
      </View>
      <Text style={[styles.value, { color: getValueColor(variant) }]}>{value}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  iconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    fontSize: typography.fontSize.sm,
    color: colors.inkMuted,
    fontWeight: typography.fontWeight.medium,
  },
  value: {
    fontSize: typography.fontSize['2xl'],
    fontWeight: typography.fontWeight.bold,
  },
  subtitle: {
    marginTop: 4,
    fontSize: typography.fontSize.xs,
    color: colors.inkMuted,
  },
});

export default MetricCard;
