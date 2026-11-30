/**
 * Messages utilisateur après import QR / configuration mobile.
 */

import type { ApplyMobileQrConfigResult } from '@/services/config/applyMobileQrConfig';
import { MOCK_CONNECTIVITY_TEST } from '@/constants/config';

/**
 * Message de refus d'un QR visant un autre type d'appareil (L4.3 / décision A8).
 * Réexporté depuis le parser pour rester la source unique du libellé.
 */
export { buildDeviceKindRejectionMessage } from '@/utils/mobileQrConfigParser';

export function buildQrImportSummaryMessage(result: ApplyMobileQrConfigResult): string {
  if (result.parsed.kind !== 'config') {
    return 'Lien importé depuis le QR code';
  }

  const parts: string[] = [];
  if (result.catalogueMapped > 0) {
    parts.push(
      `${result.catalogueMapped} capteur${result.catalogueMapped > 1 ? 's' : ''} catalogue`,
    );
  }
  if (result.fictifsCreated > 0) {
    parts.push(
      `${result.fictifsCreated} capteur${result.fictifsCreated > 1 ? 's' : ''} fictif${result.fictifsCreated > 1 ? 's' : ''}`,
    );
  }

  if (parts.length === 0) {
    return 'Configuration importée';
  }

  return `Configuration importée : ${parts.join(', ')}`;
}

export function buildConnectivityMessage(success: boolean, error?: string, httpCode?: number): string {
  if (success) {
    return MOCK_CONNECTIVITY_TEST
      ? 'Connexion simulée (backend non connecté)'
      : 'Connexion réussie';
  }
  return error ?? `Erreur HTTP ${httpCode ?? 0}`;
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
