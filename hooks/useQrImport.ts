import { router, type Href } from 'expo-router';
import { useCallback, useState } from 'react';

import { tr } from '@/i18n';
import { applyMobileQrConfig } from '@/services/config/applyMobileQrConfig';
import { buildConnectivityMessage } from '@/services/config/qrImportMessages';
import { requestPermissionByType } from '@/services/permissions/sensorPermissionRequests';
import { useAppStore } from '@/store/appStore';
import { useSensorStore } from '@/store/sensorStore';
import { showToast } from '@/store/toastStore';
import { haptics } from '@/utils/haptics';
import { buildDeviceKindRejectionMessage } from '@/utils/mobileQrConfigParser';

/** Lit un QR (ou son contenu collé), configure l'application puis ouvre l'accueil. */
export function useQrImport() {
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const importQr = useCallback(async (raw: string) => {
    setImporting(true);
    setError(null);

    const fail = (message: string) => {
      setError(message);
      haptics.error();
    };

    try {
      const result = await applyMobileQrConfig(raw.trim());
      if (!result.success) {
        const rejection =
          result.parsed.kind === 'invalid'
            ? buildDeviceKindRejectionMessage(result.parsed.rejectedDeviceKind)
            : null;
        fail(rejection ?? result.error ?? tr("QR non reconnu"));
        return;
      }

      // Un lien seul change l'adresse d'envoi, mais ne dit pas quoi mesurer.
      if (useSensorStore.getState().parameterMappings.size === 0) {
        fail(tr("Ce code ne contient aucune mesure. Ajoutez-en une à l'objet sur Yowfencer, puis scannez de nouveau."));
        return;
      }

      const test = result.connectivityTest;
      if (test && !test.success) {
        fail(buildConnectivityMessage(false, test.error, test.httpCode));
        return;
      }

      const { isConfigured, notificationsEnabled, setConfigured } = useAppStore.getState();
      if (!isConfigured && notificationsEnabled) {
        await requestPermissionByType('notifications');
      }
      await setConfigured(true);
      haptics.success();
      showToast(
        result.skippedUnknownCatalogueIds.length > 0
          ? tr("Téléphone connecté. Certaines mesures demandent une version plus récente de l'application.")
          : tr("Téléphone connecté"),
        result.skippedUnknownCatalogueIds.length > 0 ? 'info' : 'success',
      );
      // `scan` demande à l'accueil de démarrer l'envoi.
      router.dismissTo(`/dashboard?scan=${Date.now()}` as Href);
    } catch {
      fail(tr("Lecture impossible. Vérifiez votre connexion et réessayez."));
    } finally {
      setImporting(false);
    }
  }, []);

  return { importQr, importing, error };
}
