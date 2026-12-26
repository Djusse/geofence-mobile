/**
 * Messages utilisateur après import QR / configuration mobile.
 */

import { tr } from '@/i18n';
import type { ApplyMobileQrConfigResult } from '@/services/config/applyMobileQrConfig';
import { MOCK_CONNECTIVITY_TEST } from '@/constants/config';

/**
 * Message de refus d'un QR visant un autre type d'appareil (L4.3 / décision A8).
 * Réexporté depuis le parser pour rester la source unique du libellé.
 */
export { buildDeviceKindRejectionMessage } from '@/utils/mobileQrConfigParser';

export function buildQrImportSummaryMessage(result: ApplyMobileQrConfigResult): string {
  if (result.parsed.kind !== 'config') {
    return tr("Lien importé depuis le QR code");
  }

  const parts: string[] = [];
  if (result.catalogueMapped > 0) {
    parts.push(
      result.catalogueMapped > 1
        ? tr('{0} capteurs catalogue', result.catalogueMapped)
        : tr('{0} capteur catalogue', result.catalogueMapped),
    );
  }
  if (result.fictifsCreated > 0) {
    parts.push(
      result.fictifsCreated > 1
        ? tr('{0} capteurs fictifs', result.fictifsCreated)
        : tr('{0} capteur fictif', result.fictifsCreated),
    );
  }

  if (parts.length === 0) {
    return tr("Configuration importée");
  }

  return tr("Configuration importée : {0}", parts.join(', '));
}

export function buildConnectivityMessage(success: boolean, error?: string, httpCode?: number): string {
  if (success) {
    return MOCK_CONNECTIVITY_TEST
      ? tr("Connexion simulée (backend non connecté)")
      : tr("Connexion réussie");
  }
  return error ?? tr("Erreur HTTP {0}", httpCode ?? 0);
}

export function extractLienEnvoiFromResult(result: ApplyMobileQrConfigResult): string | null {
  if (result.parsed.kind === 'config') {
    return result.parsed.payload.lienEnvoi;
  }
  if (result.parsed.kind === 'link-only') {
    return result.parsed.lienEnvoi;
  }
  return null;
}
