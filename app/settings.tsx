import * as WebBrowser from 'expo-web-browser';
import { router, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';

import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { SectionHeader } from '@/components/common/SectionHeader';
import { MockModeBanner } from '@/components/common/MockModeBanner';
import { QrImportRecapCard } from '@/components/onboarding/QrImportRecapCard';
import { QrLinkScannerModal } from '@/components/onboarding/QrLinkScannerModal';
import { FrequencyPicker } from '@/components/sensors/FrequencyPicker';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { APP_VERSION, LINK_REVEAL_DURATION_MS, MOCK_CONNECTIVITY_TEST } from '@/constants/config';
import { DEVICE_TRANSMISSION_FREQUENCIES, getPickerOptions } from '@/constants/frequencies';
import { colors, spacing, typography } from '@/constants/theme';
import { usePermissionStatuses } from '@/hooks/usePermissionStatuses';
import { usePermissions } from '@/hooks/usePermissions';
import { geofenceApi } from '@/services/api/geofence';
import { applyMobileQrConfig } from '@/services/config/applyMobileQrConfig';
import { buildQrImportRecap, type QrImportRecap } from '@/services/config/qrImportRecap';
import {
  buildConnectivityMessage,
  buildDeviceKindRejectionMessage,
  buildQrImportSummaryMessage,
} from '@/services/config/qrImportMessages';
import { storageService } from '@/services/storage/storageService';
import { useAppStore } from '@/store/appStore';
import { resetLogStore } from '@/store/logStore';
import { resetSensorStore } from '@/store/sensorStore';
import { showToast } from '@/store/toastStore';
import { generateRandomWord, maskSendingLink } from '@/utils/formatters';
import {
  getPermissionStatusLabel,
  getPermissionStatusVariant,
  PERMISSION_LABELS,
} from '@/utils/permissionChecks';
import { ALL_SENSOR_PERMISSIONS } from '@/utils/permissions';
import {
  CANONICAL_LINK_HINT,
  DEFAULT_INGEST_PREFIX,
  isCanonicalSendingLink,
  normalizeSendingLinkInput,
} from '@/utils/sendingLinkParser';
import { validateSendingLink } from '@/utils/validators';
import { haptics } from '@/utils/haptics';

export default function SettingsScreen() {
  const sendingLink = useAppStore((state) => state.sendingLink);
  const autoRestart = useAppStore((state) => state.autoRestart);
  const notificationsEnabled = useAppStore((state) => state.notificationsEnabled);
  const transmissionIntervalSeconds = useAppStore((state) => state.transmissionIntervalSeconds);
  const transmissionIntervalLockedByQr = useAppStore(
    (state) => state.transmissionIntervalLockedByQr,
  );
  const isTransmitting = useAppStore((state) => state.isTransmitting);
  const setSendingLink = useAppStore((state) => state.setSendingLink);
  const setAutoRestart = useAppStore((state) => state.setAutoRestart);
  const setNotificationsEnabled = useAppStore((state) => state.setNotificationsEnabled);
  const setTransmissionIntervalSeconds = useAppStore(
    (state) => state.setTransmissionIntervalSeconds,
  );
  const stopTransmission = useAppStore((state) => state.stopTransmission);
  const resetApp = useAppStore((state) => state.resetApp);

  const { statuses: permissionStatuses, refresh: refreshPermissions } = usePermissionStatuses();
  const { requestNotificationPermission } = usePermissions();

  const [linkRevealed, setLinkRevealed] = useState(false);
  const [isEditingLink, setIsEditingLink] = useState(false);
  const [editedLink, setEditedLink] = useState('');
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null);
  const [resetVisible, setResetVisible] = useState(false);
  const [resetWord] = useState(() => generateRandomWord());
  const [qrScannerVisible, setQrScannerVisible] = useState(false);
  const [isApplyingQr, setIsApplyingQr] = useState(false);
  const [qrRecap, setQrRecap] = useState<QrImportRecap | null>(null);

  const revealTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (revealTimeoutRef.current) {
        clearTimeout(revealTimeoutRef.current);
      }
    };
  }, []);

  const displayLink = sendingLink
    ? linkRevealed
      ? sendingLink
      : maskSendingLink(sendingLink)
    : '—';

  const handleRevealLink = () => {
    setLinkRevealed(true);
    if (revealTimeoutRef.current) {
      clearTimeout(revealTimeoutRef.current);
    }
    revealTimeoutRef.current = setTimeout(() => {
      setLinkRevealed(false);
    }, LINK_REVEAL_DURATION_MS);
  };

  const isEditedLinkValid = MOCK_CONNECTIVITY_TEST
    ? validateSendingLink(editedLink)
    : isCanonicalSendingLink(editedLink);

  /** Réécrit la saisie sur l'instance de référence avant toute validation réseau. */
  const normalizeEditedLink = () => {
    const normalized = normalizeSendingLinkInput(editedLink);
    setEditedLink(normalized);
    return normalized;
  };

  const startEditingLink = () => {
    setEditedLink(sendingLink || DEFAULT_INGEST_PREFIX);
    setIsEditingLink(true);
    setTestResult(null);
  };

  const handleSaveLink = async () => {
    const target = normalizeEditedLink();
    const targetValid = MOCK_CONNECTIVITY_TEST
      ? validateSendingLink(target)
      : isCanonicalSendingLink(target);

    if (!targetValid) {
      Alert.alert(
        'Lien invalide',
        MOCK_CONNECTIVITY_TEST
          ? 'Le format du lien d\'envoi est incorrect.'
          : `Format attendu :\n${CANONICAL_LINK_HINT}`,
      );
      return;
    }

    setIsTesting(true);
    const result = await geofenceApi.testConnectivity(target);
    setIsTesting(false);

    if (!result.success) {
      setTestResult('error');
      haptics.error();
      showToast(result.error ?? 'Impossible de contacter l\'API', 'error');
      Alert.alert('Test échoué', result.error ?? 'Impossible de contacter l\'API.');
      return;
    }

    if (isTransmitting) {
      stopTransmission();
    }

    await setSendingLink(target);
    setIsEditingLink(false);
    setTestResult('success');
    setLinkRevealed(false);
    haptics.success();
    showToast('Lien d\'envoi mis à jour', 'success');
  };

  const handleTestLink = async () => {
    const linkToTest = isEditingLink ? normalizeEditedLink() : sendingLink;
    const linkValid = linkToTest
      ? MOCK_CONNECTIVITY_TEST
        ? validateSendingLink(linkToTest)
        : isCanonicalSendingLink(linkToTest)
      : false;
    if (!linkToTest || !linkValid) {
      return;
    }

    setIsTesting(true);
    const result = await geofenceApi.testConnectivity(linkToTest);
    setIsTesting(false);
    setTestResult(result.success ? 'success' : 'error');
    if (result.success) {
      haptics.success();
      showToast(
        MOCK_CONNECTIVITY_TEST ? 'Connexion simulée' : 'Connexion réussie',
        'success',
      );
    } else {
      haptics.error();
      showToast(result.error ?? 'Connexion échouée', 'error');
    }
  };

  const handleReset = async () => {
    await storageService.clearAll();
    resetApp();
    resetSensorStore();
    resetLogStore();
    setResetVisible(false);
    router.replace('/onboarding' as Href);
  };

  const handleQrScan = async (raw: string) => {
    setIsApplyingQr(true);
    setQrScannerVisible(false);

    try {
      const result = await applyMobileQrConfig(raw.trim());
      if (!result.success) {
        // L4.3 / décision A8 : refus explicite d'un QR destiné à un autre type
        // d'appareil (boîtier matériel) au lieu d'un import silencieux.
        const rejection =
          result.parsed.kind === 'invalid'
            ? buildDeviceKindRejectionMessage(result.parsed.rejectedDeviceKind)
            : null;
        setQrRecap(null);
        showToast(rejection ?? result.error ?? 'QR non reconnu', 'error');
        haptics.error();
        return;
      }

      if (result.parsed.kind === 'config') {
        // L4.2 : récapitulatif séparant capteurs du téléphone et grandeurs simulées.
        setQrRecap(buildQrImportRecap(result));
        showToast(buildQrImportSummaryMessage(result), 'success');
        if (result.permissionBlockedSensorIds.length > 0) {
          showToast(
            'UUID configurés ; activez les capteurs après avoir accordé les permissions',
            'info',
          );
        }
      } else {
        setQrRecap(null);
        showToast('Lien mis à jour depuis le QR code', 'info');
      }

      if (result.connectivityTest) {
        const message = buildConnectivityMessage(
          result.connectivityTest.success,
          result.connectivityTest.error,
          result.connectivityTest.httpCode,
        );
        setTestResult(result.connectivityTest.success ? 'success' : 'error');
        showToast(message, result.connectivityTest.success ? 'success' : 'error');
        if (result.connectivityTest.success) {
          haptics.success();
        } else {
          haptics.error();
        }
      }
    } finally {
      setIsApplyingQr(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <MockModeBanner />
      <SectionHeader title="Connexion Yeofencer" />
      <View style={styles.section}>
        {!isEditingLink ? (
          <>
            <Text style={styles.linkLabel}>Lien d'envoi</Text>
            <Text style={styles.linkValue}>{displayLink}</Text>
            <View style={styles.row}>
              <Button title="Révéler" variant="secondary" onPress={handleRevealLink} style={styles.rowButton} />
              <Button
                title="Modifier"
                variant="secondary"
                onPress={startEditingLink}
                style={styles.rowButton}
              />
            </View>
            <Button
              title="Tester la connexion"
              variant="ghost"
              loading={isTesting}
              onPress={() => void handleTestLink()}
            />
            {Platform.OS !== 'web' ? (
              <Button
                title="Scanner QR configuration"
                variant="secondary"
                loading={isApplyingQr}
                disabled={isApplyingQr}
                onPress={() => setQrScannerVisible(true)}
                style={styles.qrButton}
              />
            ) : null}
          </>
        ) : (
          <>
            <Input
              label="Nouveau lien d'envoi"
              value={editedLink}
              onChangeText={(text) => {
                setEditedLink(text);
                setTestResult(null);
              }}
              onBlurValidate={normalizeEditedLink}
              placeholder="{objetId}?apiKey=dev_..."
              error={
                editedLink.trim() !== '' && !isEditedLinkValid
                  ? `Format attendu : ${CANONICAL_LINK_HINT}`
                  : undefined
              }
              autoCapitalize="none"
              autoCorrect={false}
            />
            <View style={styles.row}>
              <Button
                title="Annuler"
                variant="secondary"
                onPress={() => setIsEditingLink(false)}
                style={styles.rowButton}
              />
              <Button
                title="Enregistrer"
                loading={isTesting}
                onPress={() => void handleSaveLink()}
                style={styles.rowButton}
              />
            </View>
          </>
        )}

        {testResult ? (
          <Badge
            label={
              testResult === 'success'
                ? MOCK_CONNECTIVITY_TEST
                  ? 'Connexion simulée'
                  : 'Connexion OK'
                : 'Connexion échouée'
            }
            variant={testResult === 'success' ? 'success' : 'error'}
            style={styles.testBadge}
          />
        ) : null}
      </View>

      {qrRecap ? <QrImportRecapCard recap={qrRecap} /> : null}

      <QrLinkScannerModal
        visible={qrScannerVisible}
        onClose={() => setQrScannerVisible(false)}
        onScan={(data) => {
          void handleQrScan(data);
        }}
      />

      <SectionHeader title="Comportement" />
      <View style={styles.section}>
        <Text style={styles.intervalLabel}>Intervalle d&apos;envoi de l&apos;appareil</Text>
        <Text style={styles.intervalHint}>
          Tous les paramètres actifs sont envoyés ensemble à chaque intervalle (1 requête HTTP).
        </Text>
        <FrequencyPicker
          value={transmissionIntervalSeconds}
          onChange={(seconds) => void setTransmissionIntervalSeconds(seconds)}
          options={getPickerOptions(DEVICE_TRANSMISSION_FREQUENCIES, transmissionIntervalSeconds)}
          disabled={transmissionIntervalLockedByQr}
        />
        {transmissionIntervalLockedByQr ? (
          <Text style={styles.intervalLockHint}>
            Intervalle imposé par le dispositif : il a été transmis par le QR de configuration et
            ne peut plus être modifié ici. Scannez un nouveau QR pour le changer.
          </Text>
        ) : null}
        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Notifications d'erreurs</Text>
          <Switch
            value={notificationsEnabled}
            onValueChange={(value) => void setNotificationsEnabled(value)}
            trackColor={{ false: colors.border, true: colors.primaryPale }}
            thumbColor={notificationsEnabled ? colors.primary : colors.inkDisabled}
          />
        </View>
        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Démarrage automatique</Text>
          <Switch
            value={autoRestart}
            onValueChange={(value) => void setAutoRestart(value)}
            trackColor={{ false: colors.border, true: colors.primaryPale }}
            thumbColor={autoRestart ? colors.primary : colors.inkDisabled}
          />
        </View>
      </View>

      <SectionHeader title="Permissions" />
      <View style={styles.section}>
        {permissionStatuses
          ? ALL_SENSOR_PERMISSIONS.map((permission) => {
              const status = permissionStatuses[permission];
              return (
                <View key={permission} style={styles.permissionRow}>
                  <Text style={styles.permissionLabel}>{PERMISSION_LABELS[permission]}</Text>
                  <Badge
                    label={getPermissionStatusLabel(status)}
                    variant={getPermissionStatusVariant(status)}
                  />
                </View>
              );
            })
          : null}

        {permissionStatuses?.location_foreground === 'granted' &&
        permissionStatuses.location_background !== 'granted' ? (
          <Text style={styles.permissionWarning}>
            Seul l'accès « Lors de l'utilisation » est accordé. Le GPS ne fonctionnera pas en
            arrière-plan.
          </Text>
        ) : null}

        <Button
          title="Demander les notifications"
          variant="ghost"
          onPress={() => void requestNotificationPermission().then(() => refreshPermissions())}
        />
      </View>

      <SectionHeader title="À propos" />
      <View style={styles.section}>
        <Text style={styles.aboutText}>Version {APP_VERSION}</Text>
        <Button
          title="Documentation Yeofencer"
          variant="ghost"
          onPress={() => void WebBrowser.openBrowserAsync('https://geofence.io/docs')}
        />
      </View>

      <Button
        title="Réinitialiser l'app"
        variant="danger"
        onPress={() => setResetVisible(true)}
        style={styles.resetButton}
      />

      <ConfirmDialog
        visible={resetVisible}
        title="Réinitialisation complète"
        message="Cette action supprime le lien, les paramètres, les capteurs et l'historique."
        confirmText="Réinitialiser"
        cancelText="Annuler"
        variant="danger"
        requireWordConfirmation
        confirmationWord={resetWord}
        onConfirm={() => void handleReset()}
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
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  linkLabel: {
    fontSize: typography.fontSize.sm,
    color: colors.inkMuted,
    marginBottom: spacing.xs,
  },
  linkValue: {
    fontSize: typography.fontSize.sm,
    fontFamily: typography.fontFamily.mono,
    color: colors.ink,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  rowButton: {
    flex: 1,
  },
  testBadge: {
    marginTop: spacing.sm,
  },
  qrButton: {
    marginTop: spacing.sm,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  toggleLabel: {
    fontSize: typography.fontSize.base,
    color: colors.ink,
  },
  intervalLabel: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.ink,
    marginBottom: spacing.xs,
  },
  intervalHint: {
    fontSize: typography.fontSize.sm,
    color: colors.inkMuted,
    marginBottom: spacing.sm,
    lineHeight: typography.fontSize.sm * typography.lineHeight.normal,
  },
  intervalLockHint: {
    marginTop: spacing.xs,
    fontSize: typography.fontSize.xs,
    color: colors.inkMuted,
    fontStyle: 'italic',
    lineHeight: typography.fontSize.xs * typography.lineHeight.normal,
  },
  permissionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  permissionLabel: {
    flex: 1,
    fontSize: typography.fontSize.sm,
    color: colors.inkSecondary,
    marginRight: spacing.sm,
  },
  permissionWarning: {
    marginTop: spacing.sm,
    fontSize: typography.fontSize.xs,
    color: colors.warning,
    lineHeight: typography.fontSize.xs * typography.lineHeight.relaxed,
  },
  aboutText: {
    fontSize: typography.fontSize.sm,
    color: colors.inkMuted,
    marginBottom: spacing.sm,
  },
  resetButton: {
    marginTop: spacing.xl,
  },
});
