import { Ionicons } from '@expo/vector-icons';
import { Stack, router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/common/EmptyState';
import { MockModeBanner } from '@/components/common/MockModeBanner';
import { MeasureRow } from '@/components/dashboard/MeasureRow';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { getFrequencyLabel } from '@/constants/frequencies';
import { borderRadius, colors, spacing, typography } from '@/constants/theme';
import { useBackgroundTask } from '@/hooks/useBackgroundTask';
import { useLocation } from '@/hooks/useLocation';
import { useSendData } from '@/hooks/useSendData';
import { useSensorAvailability } from '@/hooks/useSensorAvailability';
import { tr } from '@/i18n';
import { activateSensor } from '@/services/sensors/activateSensor';
import { useAppStore } from '@/store/appStore';
import { useSensorStore } from '@/store/sensorStore';
import { formatRelativeTime } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

/** Rafraîchit « il y a 12 s » même quand rien d'autre ne change. */
function useTick(milliseconds: number) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((tick) => tick + 1), milliseconds);
    return () => clearInterval(id);
  }, [milliseconds]);
}

function HeaderButton({ icon, label, href, alert }: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  href: string;
  alert?: boolean;
}) {
  return (
    <Pressable
      onPress={() => router.push(href as Href)}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
    >
      <Ionicons name={icon} size={24} color={colors.ink} />
      {alert ? <View style={styles.headerDot} /> : null}
    </Pressable>
  );
}

export default function DashboardScreen() {
  const { scan } = useLocalSearchParams<{ scan?: string }>();
  const objectName = useAppStore((state) => state.objectName);
  const isTransmitting = useAppStore((state) => state.isTransmitting);
  const wasTransmitting = useAppStore((state) => state.wasTransmitting);
  const autoRestart = useAppStore((state) => state.autoRestart);
  const connected = useAppStore((state) => state.networkStatus.connected);
  const lastSuccessAt = useAppStore((state) => state.lastSuccessAt);
  const consecutiveErrors = useAppStore((state) => state.consecutiveErrors);
  const intervalSeconds = useAppStore((state) => state.transmissionIntervalSeconds);

  const activeCount = useSensorStore((state) => state.activeSensorIds.length);
  const sensors = useSensorStore((state) => state.sensors);
  const parameterMappings = useSensorStore((state) => state.parameterMappings);
  const values = useSensorStore((state) => state.values);

  const { start, stop } = useBackgroundTask();
  useSendData();
  useLocation();
  useSensorAvailability();
  useTick(5000);

  // Démarre l'envoi juste après un scan, ou à la réouverture si l'option est active.
  const startedScan = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (isTransmitting || !connected || activeCount === 0) {
      return;
    }
    const newScan = scan !== undefined && scan !== startedScan.current;
    if (newScan || (autoRestart && wasTransmitting)) {
      startedScan.current = scan;
      void start();
    }
  }, [scan, autoRestart, wasTransmitting, isTransmitting, connected, activeCount, start]);

  const measures = sensors.filter((sensor) => parameterMappings.has(sensor.id));

  const state = !connected
    ? { label: tr("Pas de connexion internet"), color: colors.accent }
    : consecutiveErrors > 0
      ? { label: tr("Les derniers envois ont échoué"), color: colors.accent }
      : isTransmitting
        ? { label: tr("Envoi en cours"), color: '#34D399' }
        : { label: tr("À l'arrêt"), color: colors.inkDisabled };

  const toggle = async () => {
    startedScan.current = scan;
    if (isTransmitting) {
      haptics.warning();
      await stop();
    } else {
      haptics.success();
      await start();
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={styles.headerButtons}>
              <HeaderButton icon="time-outline" label={tr("Historique")} href="/logs" alert={consecutiveErrors > 0} />
              <HeaderButton icon="settings-outline" label={tr("Réglages")} href="/settings" />
            </View>
          ),
        }}
      />

      <MockModeBanner />

      <View style={styles.status}>
        <Text style={styles.objectName}>{objectName ?? tr("Mon objet")}</Text>
        <View style={styles.stateRow}>
          <View style={[styles.stateDot, { backgroundColor: state.color }]} />
          <Text style={styles.stateLabel}>{state.label}</Text>
        </View>
        <Text style={styles.stateDetail}>
          {lastSuccessAt
            ? tr("Dernier envoi : {0}", formatRelativeTime(lastSuccessAt))
            : tr("Aucun envoi pour le moment")}
          {' · '}
          {tr("toutes les {0}", getFrequencyLabel(intervalSeconds))}
        </Text>
      </View>

      {measures.length === 0 ? (
        <EmptyState
          icon="qr-code-outline"
          title={tr("Aucune mesure à envoyer")}
          description={tr("Scannez le QR code de l'objet pour récupérer ses mesures.")}
          actionLabel={tr("Scanner le QR code")}
          onAction={() => router.push('/settings?scanner=1' as Href)}
        />
      ) : (
        <>
          <Button
            title={isTransmitting ? tr("Arrêter l'envoi") : tr("Démarrer l'envoi")}
            onPress={() => void toggle()}
            disabled={!isTransmitting && (!connected || activeCount === 0)}
            variant={isTransmitting ? 'secondary' : 'primary'}
            style={styles.mainButton}
          />

          <Card padding="md" elevated={false} style={styles.measures}>
            {measures.map((sensor, index) => (
              <MeasureRow
                key={sensor.id}
                sensor={sensor}
                reading={values.get(sensor.id)}
                first={index === 0}
                onPress={() => router.push(`/sensor/${sensor.id}` as Href)}
                onActivate={() => void activateSensor(sensor.id)}
              />
            ))}
          </Card>
        </>
      )}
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
  headerButtons: {
    flexDirection: 'row',
  },
  headerButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerDot: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 9,
    height: 9,
    borderRadius: borderRadius.full,
    backgroundColor: colors.accent,
  },
  pressed: {
    opacity: 0.5,
  },
  status: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  objectName: {
    fontSize: typography.fontSize['2xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.white,
    marginBottom: spacing.md,
  },
  stateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  stateDot: {
    width: 10,
    height: 10,
    borderRadius: borderRadius.full,
  },
  stateLabel: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.white,
  },
  stateDetail: {
    marginTop: spacing.xs,
    fontSize: typography.fontSize.sm,
    color: 'rgba(255,255,255,0.75)',
  },
  mainButton: {
    minHeight: 56,
    marginBottom: spacing.md,
  },
  measures: {
    paddingVertical: 0,
  },
});
