import { tr } from '@/i18n';
import { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { LogFilter } from '@/components/logs/LogFilter';
import { LogItem } from '@/components/logs/LogItem';
import { LogSummaryBanner } from '@/components/logs/LogSummaryBanner';
import { colors, spacing, typography } from '@/constants/theme';
import { useLogStore } from '@/store/logStore';
import { showToast } from '@/store/toastStore';
import type { LogFilter as LogFilterValue } from '@/types/log.types';
import { haptics } from '@/utils/haptics';

const EMPTY_CONFIG: Record<
  LogFilterValue,
  {
    title: string;
    description: string;
    icon: 'list-outline' | 'checkmark-circle-outline' | 'alert-circle-outline';
  }
> = {
  all: {
    get title() { return tr("Aucun envoi effectué"); },
    get description() { return tr("Démarrez la transmission depuis le dashboard pour voir l'historique ici."); },
    icon: 'list-outline',
  },
  success: {
    get title() { return tr("Aucun envoi réussi"); },
    get description() { return tr("Les envois réussis apparaîtront ici une fois la transmission active."); },
    icon: 'checkmark-circle-outline',
  },
  error: {
    get title() { return tr("Aucune erreur enregistrée"); },
    get description() { return tr("Tout fonctionne correctement pour le moment."); },
    icon: 'alert-circle-outline',
  },
};

export default function LogsScreen() {
  const logs = useLogStore((state) => state.logs);
  const filterLogs = useLogStore((state) => state.filterLogs);
  const clearLogs = useLogStore((state) => state.clearLogs);
  const removeLog = useLogStore((state) => state.removeLog);

  const [activeFilter, setActiveFilter] = useState<LogFilterValue>('all');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [confirmClearVisible, setConfirmClearVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const filteredLogs = useMemo(
    () => [...filterLogs(activeFilter)].reverse(),
    [filterLogs, activeFilter, logs],
  );

  const counts = useMemo(
    () => ({
      all: logs.length,
      success: logs.filter((log) => log.status === 'success').length,
      error: logs.filter((log) => log.status === 'error').length,
    }),
    [logs],
  );

  const toggleExpanded = (id: string) => {
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleDeleteLog = useCallback(
    (id: string) => {
      removeLog(id);
      setExpandedIds((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
      haptics.light();
      showToast(tr("Entrée supprimée"), 'info');
    },
    [removeLog],
  );

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 400);
  }, []);

  const listHeader = (
    <View style={styles.listHeader}>
      <LogFilter value={activeFilter} onChange={setActiveFilter} counts={counts} />
      <LogSummaryBanner logs={logs} />
      <Text style={styles.footerNote}>{tr("Les logs sont en mémoire uniquement · Glissez pour supprimer")}</Text>
    </View>
  );

  return (
    <GestureHandlerRootView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{tr("Historique")}</Text>
        <Pressable
          onPress={() => setConfirmClearVisible(true)}
          accessibilityRole="button"
          accessibilityLabel={tr("Effacer tout l'historique")}
          style={styles.clearPressable}
        >
          <Text style={styles.clearButton}>{tr("Effacer")}</Text>
        </Pressable>
      </View>

      <FlatList
        data={filteredLogs}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={listHeader}
        stickyHeaderIndices={[0]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon={EMPTY_CONFIG[activeFilter].icon}
            title={EMPTY_CONFIG[activeFilter].title}
            description={EMPTY_CONFIG[activeFilter].description}
          />
        }
        renderItem={({ item }) => (
          <LogItem
            log={item}
            expanded={expandedIds.has(item.id)}
            onToggle={toggleExpanded}
            onDelete={handleDeleteLog}
          />
        )}
      />

      <ConfirmDialog
        visible={confirmClearVisible}
        title={tr("Effacer l'historique")}
        message={tr("Supprimer tous les logs d'envoi ? Cette action est irréversible.")}
        confirmText={tr('Effacer')}
        cancelText={tr('Annuler')}
        variant="danger"
        onConfirm={() => {
          clearLogs();
          setExpandedIds(new Set());
          setConfirmClearVisible(false);
          showToast(tr("Historique effacé"), 'info');
        }}
        onCancel={() => setConfirmClearVisible(false)}
      />
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  title: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    color: colors.ink,
  },
  clearPressable: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  clearButton: {
    color: colors.error,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
  },
  listHeader: {
    backgroundColor: colors.surface,
    paddingBottom: spacing.sm,
  },
  listContent: {
    paddingBottom: spacing['2xl'],
    flexGrow: 1,
  },
  footerNote: {
    fontSize: typography.fontSize.xs,
    color: colors.inkMuted,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
});
