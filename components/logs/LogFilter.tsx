import { msg, tr } from '@/i18n';
import { LayoutAnimation, Platform, Pressable, StyleSheet, Text, UIManager, View } from 'react-native';

import { colors, spacing, typography } from '@/constants/theme';
import type { LogFilter as LogFilterValue } from '@/types/log.types';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface LogFilterProps {
  value: LogFilterValue;
  onChange: (filter: LogFilterValue) => void;
  counts: Record<LogFilterValue, number>;
}

const TABS: { key: LogFilterValue; label: string }[] = [
  { key: 'all', get label() { return tr("Tous"); } },
  { key: 'success', get label() { return tr("Succès"); } },
  { key: 'error', get label() { return tr("Erreurs"); } },
];

export function LogFilter({ value, onChange, counts }: LogFilterProps) {
  const handleChange = (filter: LogFilterValue) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    onChange(filter);
  };

  return (
    <View style={styles.container} testID="log-filter" accessibilityRole="tablist">
      {TABS.map((tab) => {
        const isActive = value === tab.key;
        const count = counts[tab.key];
        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={tr(count > 1 ? msg('{0}, {1} entrées') : msg('{0}, {1} entrée'), tab.label, count)}
            onPress={() => handleChange(tab.key)}
            style={[styles.tab, isActive && styles.tabActive]}
          >
            <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
              {tab.label}
            </Text>
            <View style={[styles.countBadge, isActive && styles.countBadgeActive]}>
              <Text style={[styles.countText, isActive && styles.countTextActive]}>{count}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: colors.primaryUltraLight,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tab: {
    flex: 1,
    minHeight: 44,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    flexDirection: 'row',
    gap: 6,
  },
  tabActive: {
    backgroundColor: colors.white,
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  tabLabel: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.medium,
    color: colors.inkMuted,
  },
  tabLabelActive: {
    color: colors.primary,
    fontWeight: typography.fontWeight.semibold,
  },
  countBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  countBadgeActive: {
    backgroundColor: colors.primaryPale,
  },
  countText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
    color: colors.inkMuted,
  },
  countTextActive: {
    color: colors.primary,
  },
});

export default LogFilter;
