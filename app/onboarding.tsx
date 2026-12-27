import * as Clipboard from 'expo-clipboard';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MockModeBanner } from '@/components/common/MockModeBanner';
import { QrLinkScannerModal } from '@/components/onboarding/QrLinkScannerModal';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/ui/Logo';
import { MOCK_CONNECTIVITY_TEST, SIMULATED_PARAMETER_ID_PREFIX } from '@/constants/config';
import { borderRadius, colors, spacing, typography } from '@/constants/theme';
import { useQrImport } from '@/hooks/useQrImport';
import { msg, tr } from '@/i18n';
import { useAppStore } from '@/store/appStore';
import { useSensorStore } from '@/store/sensorStore';
import { DEFAULT_INGEST_PREFIX } from '@/utils/sendingLinkParser';

const STEPS = [
  msg("Sur Yowfencer, ouvrez votre objet puis l'onglet Appareil."),
  msg('Scannez le QR code affiché.'),
  msg("Laissez le téléphone avec l'objet : les mesures partent toutes seules."),
];

export default function OnboardingScreen() {
  const [scannerVisible, setScannerVisible] = useState(false);
  const { importQr, importing, error } = useQrImport();

  const handlePaste = async () => {
    await importQr(await Clipboard.getStringAsync());
  };

  /** Développement sans serveur (EXPO_PUBLIC_MOCK_CONNECTIVITY). */
  const continueWithoutServer = async () => {
    const { sensors, setParameterId } = useSensorStore.getState();
    sensors.forEach((sensor) => setParameterId(sensor.id, `${SIMULATED_PARAMETER_ID_PREFIX}${sensor.id}`));
    await useAppStore.getState().setSendingLink(DEFAULT_INGEST_PREFIX);
    await useAppStore.getState().setConfigured(true);
    router.replace('/dashboard' as Href);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.hero}>
        <View style={styles.logo}>
          <Logo size={64} color={colors.white} />
        </View>
        <Text style={styles.title}>{tr("Connectez ce téléphone à votre objet")}</Text>

        <View style={styles.steps}>
          {STEPS.map((step, index) => (
            <View key={step} style={styles.step}>
              <Text style={styles.stepNumber}>{index + 1}</Text>
              <Text style={styles.stepText}>{tr(step)}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.actions}>
        <MockModeBanner />
        {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
        {Platform.OS !== 'web' ? (
          <Button
            title={tr("Scanner le QR code")}
            loading={importing}
            onPress={() => setScannerVisible(true)}
            style={styles.mainButton}
          />
        ) : null}
        <Button
          title={tr("Coller le contenu du QR code")}
          variant="ghost"
          disabled={importing}
          onPress={() => void handlePaste()}
        />
        {MOCK_CONNECTIVITY_TEST ? (
          <Button
            title={tr("Continuer sans serveur")}
            variant="ghost"
            onPress={() => void continueWithoutServer()}
          />
        ) : null}
      </View>

      <QrLinkScannerModal
        visible={scannerVisible}
        onClose={() => setScannerVisible(false)}
        onScan={(data) => void importQr(data)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
  },
  hero: {
    flex: 1,
    justifyContent: 'center',
  },
  logo: {
    width: 104,
    height: 104,
    borderRadius: borderRadius.xl + 8,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  title: {
    fontSize: typography.fontSize['3xl'],
    lineHeight: typography.fontSize['3xl'] * typography.lineHeight.tight,
    fontWeight: typography.fontWeight.bold,
    color: colors.ink,
    marginBottom: spacing.xl,
  },
  steps: {
    gap: spacing.md,
  },
  step: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  stepNumber: {
    width: spacing.md,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.accent,
  },
  stepText: {
    flex: 1,
    fontSize: typography.fontSize.base,
    lineHeight: typography.fontSize.base * typography.lineHeight.normal,
    color: colors.inkMuted,
  },
  actions: {
    paddingBottom: spacing.lg,
    gap: spacing.sm,
  },
  mainButton: {
    minHeight: 56,
  },
  error: {
    fontSize: typography.fontSize.sm,
    lineHeight: typography.fontSize.sm * typography.lineHeight.normal,
    color: colors.error,
    textAlign: 'center',
  },
});
