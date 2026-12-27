import { Stack } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text } from 'react-native';

import { EmptyState } from '@/components/common/EmptyState';
import { LogItem } from '@/components/logs/LogItem';
import { colors, spacing, typography } from '@/constants/theme';
import { tr } from '@/i18n';
import { useLogStore } from '@/store/logStore';

export default function LogsScreen() {
  const logs = useLogStore((state) => state.logs);
  const clearLogs = useLogStore((state) => state.clearLogs);
  const latestFirst = useMemo(() => [...logs].reverse(), [logs]);

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () =>
            logs.length > 0 ? (
              <Pressable onPress={clearLogs} accessibilityRole="button" style={styles.clear}>
                <Text style={styles.clearLabel}>{tr("Effacer")}</Text>
              </Pressable>
            ) : null,
        }}
      />
      <FlatList
        style={styles.list}
        contentContainerStyle={styles.content}
        data={latestFirst}
        keyExtractor={(log) => log.id}
        renderItem={({ item }) => <LogItem log={item} />}
        ListEmptyComponent={
          <EmptyState
            icon="time-outline"
            title={tr("Aucun envoi pour le moment")}
            description={tr("Les envois apparaissent ici tant que l'application reste ouverte.")}
          />
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing['2xl'],
  },
  clear: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  clearLabel: {
    fontSize: typography.fontSize.base,
    color: colors.ink,
  },
});
