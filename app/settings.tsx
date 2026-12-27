import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { QrLinkScannerModal } from '@/components/onboarding/QrLinkScannerModal';
import { FrequencyPicker } from '@/components/sensors/FrequencyPicker';
import { Button } from '@/components/ui/Button';
import { APP_VERSION } from '@/constants/config';
import { DEVICE_TRANSMISSION_FREQUENCIES, getFrequencyLabel, getPickerOptions } from '@/constants/frequencies';
import { borderRadius, colors, spacing, typography } from '@/constants/theme';
import { usePermissionStatuses } from '@/hooks/usePermissionStatuses';
import { useQrImport } from '@/hooks/useQrImport';
import { setLocale, tr, useLocale } from '@/i18n';
import { geofenceApi } from '@/services/api/geofence';
import { unregisterBackgroundTask } from '@/services/background/backgroundService';
import { buildConnectivityMessage } from '@/services/config/qrImportMessages';
import { requestPermissionByType } from '@/services/permissions/sensorPermissionRequests';
import { storageService } from '@/services/storage/storageService';
import { useAppStore } from '@/store/appStore';
import { resetLogStore } from '@/store/logStore';
import { resetSensorStore, useSensorStore } from '@/store/sensorStore';
import { showToast } from '@/store/toastStore';
import { haptics } from '@/utils/haptics';
import { PERMISSION_LABELS } from '@/utils/permissionChecks';
import { getSensorPermissions, type SensorPermissionType } from '@/utils/permissions';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor={colors.white}
      />
    </View>
  );
}

export default function SettingsScreen() {
  const locale = useLocale();
  const { scanner } = useLocalSearchParams<{ scanner?: string }>();
  const objectName = useAppStore((state) => state.objectName);
  const sendingLink = useAppStore((state) => state.sendingLink);
  const autoRestart = useAppStore((state) => state.autoRestart);
  const notificationsEnabled = useAppStore((state) => state.notificationsEnabled);
  const intervalSeconds = useAppStore((state) => state.transmissionIntervalSeconds);
  const intervalLocked = useAppStore((state) => state.transmissionIntervalLockedByQr);
  const { setAutoRestart, setNotificationsEnabled, setTransmissionIntervalSeconds, resetApp } =
    useAppStore.getState();
  const sensors = useSensorStore((state) => state.sensors);
  const parameterMappings = useSensorStore((state) => state.parameterMappings);

  const { statuses, refresh } = usePermissionStatuses();
  const { importQr, importing, error } = useQrImport();
  const [scannerVisible, setScannerVisible] = useState(scanner === '1');
  const [testing, setTesting] = useState(false);
  const [resetVisible, setResetVisible] = useState(false);

  // Seules les autorisations utiles aux mesures de cet objet, et encore manquantes.
  const needed = new Set<SensorPermissionType>(
    sensors
      .filter((sensor) => parameterMappings.has(sensor.id) && !sensor.simulationConfig?.enabled)
      .flatMap((sensor) => getSensorPermissions(sensor.id)),
  );
  if (notificationsEnabled && Platform.OS !== 'web') {
    needed.add('notifications');
  }
  const missing = statuses ? [...needed].filter((permission) => statuses[permission] !== 'granted') : [];

  const allow = async (permission: SensorPermissionType) => {
    if (statuses?.[permission] === 'denied') {
      // Android et iOS ne reposent pas la question après un refus.
      await Linking.openSettings();
      return;
    }
    await requestPermissionByType(permission);
    await refresh();
  };

  const testConnection = async () => {
    if (!sendingLink) {
      return;
    }
    setTesting(true);
    const result = await geofenceApi.testConnectivity(sendingLink);
    setTesting(false);
    if (result.success) haptics.success();
    else haptics.error();
    showToast(
      buildConnectivityMessage(result.success, result.error, result.httpCode),
      result.success ? 'success' : 'error',
    );
  };

  const reset = async () => {
    setResetVisible(false);
    await unregisterBackgroundTask();
    await storageService.clearAll();
    resetApp();
    resetSensorStore();
    resetLogStore();
    await useSensorStore.getState().refreshCatalogAvailability();
    if (router.canDismiss()) router.dismissAll();
    router.replace('/onboarding' as Href);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Section title={tr("Objet connecté")}>
        <Text style={styles.objectName}>{objectName ?? tr("Mon objet")}</Text>
        {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
        {Platform.OS !== 'web' ? (
          <Button
            title={tr("Scanner un autre QR code")}
            variant="secondary"
            loading={importing}
            onPress={() => setScannerVisible(true)}
          />
        ) : null}
        <Button
          title={tr("Tester la connexion")}
          variant="ghost"
          loading={testing}
          disabled={!sendingLink}
          onPress={() => void testConnection()}
        />
      </Section>

      {missing.length > 0 ? (
        <Section title={tr("Autorisations manquantes")}>
          {missing.map((permission) => (
            <View key={permission} style={styles.row}>
              <Text style={styles.label}>{PERMISSION_LABELS[permission]}</Text>
              <Button title={tr("Autoriser")} variant="secondary" onPress={() => void allow(permission)} />
            </View>
          ))}
        </Section>
      ) : null}

      <Section title={tr("Envoi des mesures")}>
        {intervalLocked ? (
          <View style={styles.row}>
            <View style={styles.label}>
              <Text style={styles.labelText}>{tr("Fréquence d'envoi")}</Text>
              <Text style={styles.hint}>{tr("Se règle sur Yowfencer")}</Text>
            </View>
            <Text style={styles.value}>{getFrequencyLabel(intervalSeconds)}</Text>
          </View>
        ) : (
          <View style={styles.block}>
            <Text style={styles.labelText}>{tr("Fréquence d'envoi")}</Text>
            <FrequencyPicker
              value={intervalSeconds}
              onChange={(seconds) => void setTransmissionIntervalSeconds(seconds)}
              options={getPickerOptions(DEVICE_TRANSMISSION_FREQUENCIES, intervalSeconds)}
            />
          </View>
        )}
        <Toggle
          label={tr("Reprendre l'envoi à l'ouverture")}
          value={autoRestart}
          onChange={(value) => void setAutoRestart(value)}
        />
        <Toggle
          label={tr("Me prévenir si l'envoi échoue")}
          value={notificationsEnabled}
          onChange={(value) => void setNotificationsEnabled(value)}
        />
      </Section>

      <Section title={tr("Langue")}>
        <View style={styles.languages}>
          {(['fr', 'en'] as const).map((choice) => (
            <Pressable
              key={choice}
              accessibilityRole="radio"
              accessibilityState={{ checked: locale === choice }}
              onPress={() => void setLocale(choice)}
              style={[styles.language, locale === choice && styles.languageActive]}
            >
              <Text style={[styles.labelText, locale === choice && styles.languageTextActive]}>
                {choice === 'fr' ? 'Français' : 'English'}
              </Text>
            </Pressable>
          ))}
        </View>
      </Section>

      <Button
        title={tr("Déconnecter ce téléphone")}
        variant="danger"
        onPress={() => setResetVisible(true)}
        style={styles.reset}
      />
      <Text style={styles.version}>{tr("Version {0}", APP_VERSION)}</Text>

      <QrLinkScannerModal
        visible={scannerVisible}
        onClose={() => setScannerVisible(false)}
        onScan={(data) => void importQr(data)}
      />
      <ConfirmDialog
        visible={resetVisible}
        title={tr("Déconnecter ce téléphone ?")}
        message={tr("Il n'enverra plus de mesures. Pour le reconnecter, il faudra scanner le QR code de l'objet.")}
        confirmText={tr("Déconnecter")}
        cancelText={tr("Annuler")}
        variant="danger"
        onConfirm={() => void reset()}
        onCancel={() => setResetVisible(false)}
      />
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
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.inkMuted,
    marginBottom: spacing.sm,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  objectName: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    color: colors.ink,
    marginBottom: spacing.xs,
  },
  error: {
    fontSize: typography.fontSize.sm,
    lineHeight: typography.fontSize.sm * typography.lineHeight.normal,
    color: colors.error,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 48,
  },
  block: {
    gap: spacing.sm,
  },
  label: {
    flex: 1,
    fontSize: typography.fontSize.base,
    color: colors.ink,
  },
  labelText: {
    fontSize: typography.fontSize.base,
    color: colors.ink,
  },
  hint: {
    fontSize: typography.fontSize.sm,
    color: colors.inkMuted,
  },
  value: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.ink,
  },
  languages: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  language: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  languageActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  languageTextActive: {
    color: colors.white,
  },
  reset: {
    marginTop: spacing.sm,
  },
  version: {
    marginTop: spacing.lg,
    textAlign: 'center',
    fontSize: typography.fontSize.sm,
    color: colors.inkMuted,
  },
});
