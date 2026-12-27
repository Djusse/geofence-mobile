/** Messages affichés après la lecture d'un QR de configuration. */

import { MOCK_CONNECTIVITY_TEST } from '@/constants/config';
import { tr } from '@/i18n';

export function buildConnectivityMessage(success: boolean, error?: string, httpCode?: number): string {
  if (success) {
    return MOCK_CONNECTIVITY_TEST
      ? tr("Connexion simulée (backend non connecté)")
      : tr("Connexion réussie");
  }
  return error ?? tr("Erreur HTTP {0}", httpCode ?? 0);
}
