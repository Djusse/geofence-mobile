import * as Clipboard from 'expo-clipboard';
import { msg, tr } from '@/i18n';
import { router, type Href } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeInDown, SlideInRight, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MockModeBanner } from '@/components/common/MockModeBanner';
import { StepIndicator } from '@/components/common/StepIndicator';
import { OnboardingIntro } from '@/components/onboarding/OnboardingIntro';
import { QrImportRecapCard } from '@/components/onboarding/QrImportRecapCard';
import { QrLinkScannerModal } from '@/components/onboarding/QrLinkScannerModal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { MOCK_CONNECTIVITY_TEST, SIMULATED_PARAMETER_ID_PREFIX } from '@/constants/config';
import { createDefaultSensors } from '@/constants/sensors';
import { borderRadius, colors, spacing, typography } from '@/constants/theme';
import { usePermissions } from '@/hooks/usePermissions';
import { geofenceApi } from '@/services/api/geofence';
import { applyMobileQrConfig } from '@/services/config/applyMobileQrConfig';
import { buildQrImportRecap, type QrImportRecap } from '@/services/config/qrImportRecap';
import {
  buildConnectivityMessage,
  buildQrImportSummaryMessage,
  extractLienEnvoiFromResult,
} from '@/services/config/qrImportMessages';
import { useAppStore } from '@/store/appStore';
import { useSensorStore } from '@/store/sensorStore';
import { showToast } from '@/store/toastStore';
import { haptics } from '@/utils/haptics';
import {
  CANONICAL_LINK_HINT,
  DEFAULT_INGEST_PREFIX,
  isCanonicalSendingLink,
  normalizeSendingLinkInput,
} from '@/utils/sendingLinkParser';
import {
  buildDeviceKindRejectionMessage,
  parseScannedQrContent,
  tryExtractLienEnvoiFromRaw,
} from '@/utils/mobileQrConfigParser';
import { validateParameterUuid, validateSendingLink } from '@/utils/validators';

type OnboardingStep = 'intro' | 'link' | 'parameters';

const ONBOARDING_STEPS = [msg('Lien d\'envoi'), msg('Paramètres')];

const GUIDE_ITEMS = [
  msg('Créez un objet dans la plateforme Yowfencer'),
  msg('Ouvrez la page Appareil et scannez le QR de configuration mobile'),
  msg('Le lien, les UUID et les capteurs seront configurés automatiquement'),
];

export default function OnboardingScreen() {
  const [step, setStep] = useState<OnboardingStep>('intro');
  // Le serveur d'ingestion est prérempli : l'utilisateur ne complète que l'UUID et la clé.
  const [link, setLink] = useState(DEFAULT_INGEST_PREFIX);
  const [linkError, setLinkError] = useState<string | undefined>();
  const [isTesting, setIsTesting] = useState(false);
  const [testSuccess, setTestSuccess] = useState<boolean | null>(null);
  const [testMessage, setTestMessage] = useState('');
  const [parameterIds, setParameterIds] = useState<Record<string, string>>({});
  const [isFinishing, setIsFinishing] = useState(false);
  const [isApplyingQr, setIsApplyingQr] = useState(false);
  const [qrScannerVisible, setQrScannerVisible] = useState(false);
  const [importedFromFullQr, setImportedFromFullQr] = useState(false);
  const [qrRecap, setQrRecap] = useState<QrImportRecap | null>(null);

  const setSendingLink = useAppStore((state) => state.setSendingLink);
  const setConfigured = useAppStore((state) => state.setConfigured);
  const setParameterId = useSensorStore((state) => state.setParameterId);
  const { requestNotificationPermission } = usePermissions();

  const sensors = useMemo(() => createDefaultSensors(), []);
  const isLinkValid = MOCK_CONNECTIVITY_TEST
    ? validateSendingLink(link)
    : isCanonicalSendingLink(link);
  const canStart = isLinkValid && testSuccess === true;

  const validateLink = useCallback((value: string) => {
    if (!value.trim()) {
      setLinkError(undefined);
      return;
    }
    const valid = MOCK_CONNECTIVITY_TEST
      ? validateSendingLink(value)
      : isCanonicalSendingLink(value);
    setLinkError(
      valid
        ? undefined
        : MOCK_CONNECTIVITY_TEST
          ? tr("URL invalide")
          : tr("Format attendu : {0}", CANONICAL_LINK_HINT),
    );
  }, []);

  /**
   * Valide une saisie en la réécrivant sur l'instance de référence :
   * complète une URL partielle, corrige une origine `localhost`/LAN issue d'un QR.
   * À appeler au collage, au scan et à la sortie du champ — jamais pendant la frappe.
   *
   * Ne touche pas à `importedFromFullQr` : la normalisation ne change pas la
   * provenance du lien, seulement son origine.
   */
  const commitLink = useCallback(
    (raw: string) => {
      const normalized = normalizeSendingLinkInput(raw);
      setLink(normalized);
      setTestSuccess(null);
      setTestMessage('');
      validateLink(normalized);
      return normalized;
    },
    [validateLink],
  );

  const handleLinkChange = (value: string) => {
    setLink(value);
    setTestSuccess(null);
    setTestMessage('');
    setImportedFromFullQr(false);
    validateLink(value);
  };

  function applyConnectivityResult(success: boolean, message: string) {
    setTestSuccess(success);
    setTestMessage(message);
    if (success) {
      haptics.success();
    } else {
      haptics.error();
    }
  }

  const finishOnboarding = useCallback(
    async (skipParameterMapping = false) => {
      if (isFinishing) {
        return;
      }

      if (!skipParameterMapping && !MOCK_CONNECTIVITY_TEST) {
        const invalidSensor = sensors.find((sensor) => {
          const customId = parameterIds[sensor.id]?.trim();
          return customId !== undefined && customId !== '' && !validateParameterUuid(customId);
        });
        if (invalidSensor) {
          showToast(
            tr("UUID invalide pour « {0} » — copiez l'identifiant depuis la plateforme web.", invalidSensor.name),
            'error',
          );
          haptics.error();
          return;
        }
      }

      setIsFinishing(true);
      try {
        for (const sensor of sensors) {
          const customId = parameterIds[sensor.id]?.trim();

          if (!skipParameterMapping && customId) {
            setParameterId(sensor.id, customId);
          } else if (MOCK_CONNECTIVITY_TEST) {
            setParameterId(
              sensor.id,
              customId && !skipParameterMapping
                ? customId
                : `${SIMULATED_PARAMETER_ID_PREFIX}${sensor.id}`,
            );
          }
        }

        if (!MOCK_CONNECTIVITY_TEST && Platform.OS !== 'web') {
          await requestNotificationPermission();
        }

        await setConfigured(true);
        haptics.success();
        showToast(tr("Configuration terminée"), 'success');
        router.replace('/(tabs)/dashboard' as Href);
      } catch (error) {
        console.error('finishOnboarding failed:', error);
        if (MOCK_CONNECTIVITY_TEST) {
          await setConfigured(true);
          router.replace('/(tabs)/dashboard' as Href);
        }
      } finally {
        setIsFinishing(false);
      }
    },
    [
      isFinishing,
      parameterIds,
      requestNotificationPermission,
      sensors,
      setConfigured,
      setParameterId,
    ],
  );

  const importQrOrLinkContent = useCallback(
    async (raw: string) => {
      const trimmed = raw.trim();
      if (!trimmed) {
        return;
      }

      const preview = parseScannedQrContent(trimmed);
      if (preview.kind === 'invalid') {
        setTestSuccess(null);
        setTestMessage('');
        setImportedFromFullQr(false);
        setQrRecap(null);
        // L4.3 / décision A8 : message explicite quand le QR vise un autre
        // dispositif que l'application mobile (ex. boîtier matériel).
        showToast(
          buildDeviceKindRejectionMessage(preview.rejectedDeviceKind) ?? preview.reason,
          'error',
        );
        haptics.error();
        return;
      }

      setIsApplyingQr(true);
      setQrScannerVisible(false);

      try {
        const result = await applyMobileQrConfig(trimmed);
        if (!result.success) {
          // L4.3 / décision A8 : un QR destiné à un autre type d'appareil est
          // refusé avec un message qui explique quoi demander à l'administrateur.
          const rejection =
            result.parsed.kind === 'invalid'
              ? buildDeviceKindRejectionMessage(result.parsed.rejectedDeviceKind)
              : null;
          setQrRecap(null);
          showToast(rejection ?? result.error ?? tr("QR non reconnu"), 'error');
          haptics.error();
          return;
        }

        const lienEnvoi = extractLienEnvoiFromResult(result);
        if (lienEnvoi) {
          commitLink(lienEnvoi);
        }

        if (result.parsed.kind === 'config') {
          setImportedFromFullQr(true);
          // L4.2 : récapitulatif séparant capteurs du téléphone et grandeurs simulées.
          setQrRecap(buildQrImportRecap(result));

          if (result.connectivityTest) {
            const message = buildConnectivityMessage(
              result.connectivityTest.success,
              result.connectivityTest.error,
              result.connectivityTest.httpCode,
            );
            applyConnectivityResult(result.connectivityTest.success, message);
          }

          showToast(buildQrImportSummaryMessage(result), 'success');

          if (result.permissionBlockedSensorIds.length > 0) {
            showToast(
              tr("UUID configurés ; activez les capteurs après avoir accordé les permissions"),
              'info',
            );
          }

          if (result.connectivityTest?.success) {
            await finishOnboarding(true);
          } else if (result.connectivityTest) {
            showToast(
              buildConnectivityMessage(
                false,
                result.connectivityTest.error,
                result.connectivityTest.httpCode,
              ),
              'error',
            );
          }
          return;
        }

        if (result.connectivityTest) {
          const message = buildConnectivityMessage(
            result.connectivityTest.success,
            result.connectivityTest.error,
            result.connectivityTest.httpCode,
          );
          applyConnectivityResult(result.connectivityTest.success, message);
          showToast(message, result.connectivityTest.success ? 'success' : 'error');
        } else {
          showToast(tr("Lien scanné depuis le QR code"), 'info');
        }
      } finally {
        setIsApplyingQr(false);
      }
    },
    [commitLink, finishOnboarding],
  );

  const handlePaste = async () => {
    const text = await Clipboard.getStringAsync();
    if (!text) {
      return;
    }

    const trimmed = text.trim();
    if (parseScannedQrContent(trimmed).kind !== 'invalid') {
      await importQrOrLinkContent(trimmed);
      return;
    }

    // Collage partiel : `/v1/mesures/{uuid}?apiKey=...` reçoit l'origine de référence.
    const extractedLink = tryExtractLienEnvoiFromRaw(normalizeSendingLinkInput(trimmed));
    if (extractedLink) {
      commitLink(extractedLink);
      showToast(tr("Lien extrait du contenu collé"), 'info');
      return;
    }

    showToast(tr("Contenu non reconnu — attendu : QR Yowfencer ou lien d'envoi"), 'error');
    haptics.error();
  };

  const handleTestConnection = async () => {
    if (!isLinkValid) {
      return;
    }

    setIsTesting(true);
    setTestSuccess(null);
    setTestMessage('');

    const target = commitLink(link);
    const result = await geofenceApi.testConnectivity(target);

    setIsTesting(false);
    setTestSuccess(result.success);
    const message = result.success
      ? MOCK_CONNECTIVITY_TEST
        ? tr("Connexion simulée (backend non connecté)")
        : tr("Connexion réussie")
      : result.error ?? tr("Erreur HTTP {0}", result.httpCode);
    setTestMessage(message);

    if (result.success) {
      haptics.success();
      showToast(message, 'success');
    } else {
      haptics.error();
      showToast(message, 'error');
    }
  };

  const handleContinueToParameters = async () => {
    if (!canStart) {
      return;
    }
    const target = commitLink(link);
    if (!isCanonicalSendingLink(target)) {
      return;
    }
    await setSendingLink(target);

    if (importedFromFullQr) {
      await finishOnboarding(true);
      return;
    }

    const mappings = useSensorStore.getState().parameterMappings;
    const initial: Record<string, string> = {};
    for (const sensor of sensors) {
      const mapped = mappings.get(sensor.id);
      if (mapped) {
        initial[sensor.id] = mapped;
      }
    }
    setParameterIds(initial);
    setStep('parameters');
  };

  if (step === 'intro') {
    return <OnboardingIntro onContinue={() => setStep('link')} />;
  }

  if (step === 'parameters') {
    return (
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView contentContainerStyle={styles.scrollContent}>
            <StepIndicator steps={ONBOARDING_STEPS.map((step) => tr(step))} currentStep={1} />

            <Animated.View entering={SlideInRight.duration(350)}>
              <Text style={styles.title}>{tr("Mapping des paramètres")}</Text>
              <Text style={styles.subtitle}>
                {tr("Associez l'UUID de chaque paramètre Yowfencer au capteur correspondant.")}
                {MOCK_CONNECTIVITY_TEST
                  ? tr(" En mode simulation, des IDs par défaut seront générés automatiquement.")
                  : tr(" Les UUID sont visibles dans la plateforme web (page objet → paramètres).")}
              </Text>
            </Animated.View>

            {sensors.map((sensor) => (
              <View key={sensor.id} style={styles.parameterRow}>
                <Input
                  label={sensor.name}
                  value={parameterIds[sensor.id] ?? ''}
                  onChangeText={(text) =>
                    setParameterIds((current) => ({ ...current, [sensor.id]: text }))
                  }
                  placeholder={tr("ID pour {0}", sensor.id)}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
            ))}

            <View style={styles.actions}>
              <Button
                title={tr("Ignorer")}
                variant="secondary"
                loading={isFinishing}
                disabled={isFinishing}
                onPress={() => void finishOnboarding(true)}
              />
              <Button
                title={tr("Terminer")}
                loading={isFinishing}
                disabled={isFinishing}
                onPress={() => void finishOnboarding(false)}
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <StepIndicator steps={ONBOARDING_STEPS.map((step) => tr(step))} currentStep={0} />

          <Animated.View entering={FadeInDown.duration(500)}>
            <Text style={styles.title}>{tr("Lien d'envoi")}</Text>
            <Text style={styles.subtitle}>
              {tr("Scannez le QR de configuration ou complétez le lien fourni par la plateforme Yowfencer. Le serveur d'ingestion est déjà prérempli.")}
            </Text>
          </Animated.View>

          <View style={styles.guide}>
            {GUIDE_ITEMS.map((item, index) => (
              <View key={tr(item)} style={styles.guideRow}>
                <View style={styles.guideBullet}>
                  <Text style={styles.guideBulletText}>{index + 1}</Text>
                </View>
                <Text style={styles.guideText}>{item}</Text>
              </View>
            ))}
          </View>

          <MockModeBanner />

          <View style={styles.linkRow}>
            <View style={styles.linkInput}>
              <Input
                label={tr("Lien d'envoi Yowfencer")}
                value={link}
                onChangeText={handleLinkChange}
                onBlurValidate={commitLink}
                error={linkError}
                placeholder="{objetId}?apiKey=dev_..."
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
              />
            </View>
            <Button title={tr("Coller")} variant="secondary" onPress={() => void handlePaste()} style={styles.pasteButton} />
          </View>

          {Platform.OS !== 'web' ? (
            <Button
              title={tr("Scanner QR code")}
              variant="ghost"
              loading={isApplyingQr}
              disabled={isApplyingQr || isFinishing}
              onPress={() => setQrScannerVisible(true)}
              style={styles.qrButton}
            />
          ) : null}

          <QrLinkScannerModal
            visible={qrScannerVisible}
            onClose={() => setQrScannerVisible(false)}
            onScan={(data) => {
              void importQrOrLinkContent(data);
            }}
          />

          {importedFromFullQr ? (
            <Badge
              label={tr("Configuration QR importée — mappings enregistrés")}
              variant="success"
              style={styles.validationBadge}
            />
          ) : null}

          {qrRecap ? <QrImportRecapCard recap={qrRecap} /> : null}

          {isLinkValid ? (
            <Badge
              label={MOCK_CONNECTIVITY_TEST ? tr("Format URL valide") : tr("Lien Yowfencer valide")}
              variant="success"
              style={styles.validationBadge}
            />
          ) : null}

          <Button
            title={tr("Tester la connexion")}
            variant="secondary"
            loading={isTesting}
            disabled={!isLinkValid}
            onPress={() => void handleTestConnection()}
            style={styles.testButton}
          />

          {testSuccess !== null ? (
            <Animated.View entering={ZoomIn.springify().damping(14)}>
              <Badge
                label={testMessage}
                variant={testSuccess ? 'success' : 'error'}
                style={styles.testBadge}
              />
            </Animated.View>
          ) : null}

          <Button
            title={importedFromFullQr ? tr('Terminer →') : tr('Commencer →')}
            disabled={!canStart || isFinishing || isApplyingQr}
            loading={isFinishing}
            onPress={() => void handleContinueToParameters()}
            style={styles.startButton}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing['2xl'],
  },
  title: {
    fontSize: typography.fontSize['2xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.ink,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: typography.fontSize.base,
    color: colors.inkMuted,
    textAlign: 'center',
    lineHeight: typography.fontSize.base * typography.lineHeight.normal,
    marginBottom: spacing.md,
  },
  guide: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  guideRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  guideBullet: {
    width: 24,
    height: 24,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primaryPale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideBulletText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
  },
  guideText: {
    flex: 1,
    fontSize: typography.fontSize.sm,
    color: colors.inkSecondary,
    lineHeight: typography.fontSize.sm * typography.lineHeight.normal,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  linkInput: {
    flex: 1,
  },
  pasteButton: {
    marginBottom: spacing.xs,
  },
  qrButton: {
    marginTop: spacing.sm,
  },
  validationBadge: {
    marginTop: spacing.sm,
  },
  testButton: {
    marginTop: spacing.md,
  },
  testBadge: {
    marginTop: spacing.sm,
  },
  startButton: {
    marginTop: spacing.lg,
  },
  parameterRow: {
    marginBottom: spacing.sm,
  },
  actions: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
});
