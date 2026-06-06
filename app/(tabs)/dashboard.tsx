import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { ConnectionStatus } from '@/components/common/ConnectionStatus';
import { EmptyState } from '@/components/common/EmptyState';
import { MockModeBanner } from '@/components/common/MockModeBanner';
import { LogItem } from '@/components/logs/LogItem';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { StatusBadge } from '@/components/dashboard/StatusBadge';
import { ValueDisplay } from '@/components/dashboard/ValueDisplay';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/ui/Logo';
import { DASHBOARD_LOG_PREVIEW_COUNT } from '@/constants/config';
import { getFrequencyLabel } from '@/constants/frequencies';
import { borderRadius, colors, spacing, typography } from '@/constants/theme';
import { useBackgroundTask } from '@/hooks/useBackgroundTask';
import { useLocation } from '@/hooks/useLocation';
import { useSendData } from '@/hooks/useSendData';
import { useSensors } from '@/hooks/useSensors';
import { useAppStore } from '@/store/appStore';
import { useLogStore } from '@/store/logStore';
import { useSensorStore } from '@/store/sensorStore';
import { formatRelativeTime } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';
import { getTransmissionStatus } from '@/utils/transmissionStatus';

export default function DashboardScreen() {
  const isTransmitting = useAppStore((state) => state.isTransmitting);
  const wasTransmitting = useAppStore((state) => state.wasTransmitting);
  const autoRestart = useAppStore((state) => state.autoRestart);
  const isConfigured = useAppStore((state) => state.isConfigured);
  const networkStatus = useAppStore((state) => state.networkStatus);
  const lastSuccessAt = useAppStore((state) => state.lastSuccessAt);
  const totalSent = useAppStore((state) => state.totalSent);
  const totalErrors = useAppStore((state) => state.totalErrors);
  const consecutiveErrors = useAppStore((state) => state.consecutiveErrors);
  const transmissionIntervalSeconds = useAppStore((state) => state.transmissionIntervalSeconds);

  const activeSensorIds = useSensorStore((state) => state.activeSensorIds);
  const sensors = useSensorStore((state) => state.sensors);
  const values = useSensorStore((state) => state.values);
  const sparklineData = useSensorStore((state) => state.sparklineData);

  const logs = useLogStore((state) => state.logs);

  const { start, stop } = useBackgroundTask();

  useSendData();
  useSensors();
  useLocation();

  const pulse = useSharedValue(1);

  useEffect(() => {
    if (isTransmitting) {
      pulse.value = withRepeat(
        withSequence(
          withTiming(1.02, { duration: 900, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 900, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        false,
      );
      return;
    }
    pulse.value = 1;
  }, [isTransmitting, pulse]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  useEffect(() => {
    if (
      !autoRestart ||
      !wasTransmitting ||
      !isConfigured ||
      isTransmitting ||
      !networkStatus.connected ||
      activeSensorIds.length === 0
    ) {
      return;
    }
    void start();
  }, [
    autoRestart,
    wasTransmitting,
    isConfigured,
    isTransmitting,
    networkStatus.connected,
    activeSensorIds.length,
    start,
  ]);

  const transmissionStatus = getTransmissionStatus({ isTransmitting, consecutiveErrors });
  const activeSensors = sensors.filter((sensor) => sensor.enabled);
  const canTransmit = networkStatus.connected && activeSensorIds.length > 0;
  const recentLogs = [...logs].reverse().slice(0, DASHBOARD_LOG_PREVIEW_COUNT);

  const handleTransmissionToggle = async () => {
    if (isTransmitting) {
      haptics.warning();
      await stop();
      return;
    }
    haptics.success();
    await start();
  };

  const transmissionButtonTitle = isTransmitting
    ? 'ARRÊTER LA TRANSMISSION'
    : 'DÉMARRER LA TRANSMISSION';

  const transmissionIcon = isTransmitting ? (
    <Ionicons name="stop-circle" size={22} color={colors.error} />
  ) : (
    <Ionicons name="play-circle" size={22} color={colors.white} />
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <LinearGradient
        colors={[colors.gradientStart, colors.gradientMid, colors.gradientEnd]}
        style={styles.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.heroTop}>
          <View style={styles.heroBrand}>
            <View style={styles.logoWrap}>
              <Logo size={36} color={colors.white} />
            </View>
            <View>
              <Text style={styles.heroTitle}>Geofence Mobile</Text>
              <Text style={styles.heroSubtitle}>Dispositif IoT</Text>
            </View>
          </View>
          <StatusBadge status={transmissionStatus} size="sm" />
        </View>
        <ConnectionStatus status={networkStatus} size="sm" variant="onDark" />
      </LinearGradient>

      <MockModeBanner />

      <Animated.View style={pulseStyle}>
        <Button
          title={transmissionButtonTitle}
          onPress={() => void handleTransmissionToggle()}
          disabled={!isTransmitting && !canTransmit}
          variant={isTransmitting ? 'danger' : 'primary'}
          leftIcon={transmissionIcon}
          style={styles.transmissionButton}
        />
      </Animated.View>

      <Text style={styles.intervalHint}>
        Envoi groupé : {getFrequencyLabel(transmissionIntervalSeconds)} —{' '}
        {activeSensors.length} capteur{activeSensors.length > 1 ? 's' : ''} actif
        {activeSensors.length > 1 ? 's' : ''} par requête
      </Text>

      {autoRestart ? (
        <Text style={styles.autoRestartHint}>Redémarrage automatique activé</Text>
      ) : null}

      <View style={styles.metricsGrid}>
        <View style={styles.metricsRow}>
          <MetricCard
            title="Dernier envoi"
            value={lastSuccessAt ? formatRelativeTime(lastSuccessAt) : '—'}
            icon="time-outline"
          />
          <MetricCard
            title="Envois réussis"
            value={String(totalSent)}
            variant="success"
            icon="checkmark-circle-outline"
          />
        </View>
        <View style={styles.metricsRow}>
          <MetricCard
            title="Erreurs"
            value={String(totalErrors)}
            variant={totalErrors > 0 ? 'error' : 'default'}
            subtitle={consecutiveErrors > 0 ? `${consecutiveErrors} consécutive(s)` : undefined}
            icon="alert-circle-outline"
          />
          <MetricCard
            title="Capteurs actifs"
            value={`${activeSensorIds.length}/${sensors.length}`}
            icon="hardware-chip-outline"
          />
        </View>
      </View>

      <Text style={styles.sectionTitle}>Valeurs temps réel</Text>
      {activeSensors.length === 0 ? (
        <EmptyState
          icon="radio-outline"
          title="Aucun capteur actif"
          description="Activez des capteurs dans l'onglet Capteurs pour voir les mesures ici."
          actionLabel="Configurer les capteurs"
          onAction={() => router.push('/(tabs)/sensors' as Href)}
          style={styles.emptyState}
        />
      ) : (
        activeSensors.map((sensor) => {
          const reading = values.get(sensor.id);
          const isSimulated =
            Boolean(sensor.isCustom) || Boolean(sensor.simulationConfig?.enabled);
          return (
            <ValueDisplay
              key={sensor.id}
              sensor={sensor}
              value={reading?.value ?? sensor.lastValue}
              timestamp={reading?.timestamp ?? sensor.lastReadTime}
              sparklineData={sparklineData.get(sensor.id) ?? []}
              isSimulated={isSimulated}
              onPress={() => router.push(`/sensor/${sensor.id}` as Href)}
            />
          );
        })
      )}

      <Text style={styles.sectionTitle}>Derniers envois</Text>
      {recentLogs.length === 0 ? (
        <EmptyState
          icon="paper-plane-outline"
          title="Aucun envoi effectué"
          description="Démarrez la transmission pour envoyer des mesures à Geofence."
          style={styles.emptyStateCompact}
        />
      ) : (
        recentLogs.map((log) => <LogItem key={log.id} log={log} expanded={false} />)
      )}

      <Pressable onPress={() => router.push('/(tabs)/logs' as Href)} style={styles.logsLink}>
        <Text style={styles.logsLinkText}>Voir tous les logs →</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing['2xl'],
  },
  hero: {
    borderRadius: borderRadius.xl,
    padding: spacing.md,
    marginBottom: spacing.md,
    marginHorizontal: -spacing.xs,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  heroBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
    marginRight: spacing.sm,
  },
  logoWrap: {
    width: 52,
    height: 52,
    borderRadius: borderRadius.lg,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.white,
  },
  heroSubtitle: {
    fontSize: typography.fontSize.sm,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 2,
  },
  transmissionButton: {
    marginBottom: spacing.sm,
    minHeight: 56,
  },
  intervalHint: {
    fontSize: typography.fontSize.xs,
    color: colors.inkMuted,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  autoRestartHint: {
    fontSize: typography.fontSize.xs,
    color: colors.primary,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  metricsGrid: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: spacing.sm,
    marginTop: spacing.sm,
  },
  emptyState: {
    paddingVertical: spacing.lg,
  },
  emptyStateCompact: {
    paddingVertical: spacing.md,
  },
  logsLink: {
    marginTop: spacing.sm,
    alignSelf: 'flex-start',
  },
  logsLinkText: {
    color: colors.primary,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
  },
});
