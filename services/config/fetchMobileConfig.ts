/**
 * Résolution d'un QR « jeton » (L8.5).
 *
 * Le QR encode seulement `GET /v1/config-mobile/{jeton}` ; le payload complet
 * `geofence-mobile-config` v1 — mappings **et** intervalle imposé par le
 * dispositif — est reconstruit par le serveur à la volée. Ce module ne fait
 * que récupérer la réponse et la passer dans le validateur existant, pour que
 * l'import emprunte ensuite exactement le même chemin qu'un QR inline.
 */

import { tr } from '@/i18n';
import axios from 'axios';

import { MOCK_CONNECTIVITY_TEST } from '@/constants/config';
import { apiClient } from '@/services/api/client';
import {
  isMobileQrConsumerDispositif,
  normalizeMobileQrDeviceKind,
  parseConfigPayload,
  type MobileQrConfigPayload,
} from '@/utils/mobileQrConfigParser';

/** Réponse de `GET /v1/config-mobile/{token}` (L8.2). */
export interface ConfigMobileResponse {
  objetId: string;
  appareilId: string;
  typeAppareil: string;
  nomObjet: string;
  configuration: Record<string, unknown>;
  expireLe?: string;
  resoluLe?: string;
}

export type FetchMobileConfigResult =
  | {
      success: true;
      payload: MobileQrConfigPayload;
      /** Date de fin de validité du jeton, telle qu'annoncée par le serveur. */
      expireLe?: string;
    }
  | {
      success: false;
      error: string;
      /** Renseigné quand le refus vient du type d'appareil (décision A8). */
      rejectedDeviceKind?: string;
      httpStatus?: number;
    };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/** Message actionnable par statut HTTP : le mobile ne peut pas deviner pourquoi. */
function messageForStatus(status: number): string {
  switch (status) {
    case 404:
      return tr("Lien de configuration introuvable : ce QR code a peut-être déjà été remplacé par un plus récent.");
    case 410:
      return tr("Ce QR code a expiré ou a été révoqué. Générez un nouveau QR code depuis la page Appareil de la plateforme.");
    case 409:
      return tr("Ce QR code n'est plus utilisable : l'objet ou le dispositif a été désactivé sur la plateforme.");
    case 400:
      return tr("Lien de configuration invalide.");
    default:
      return tr("Le serveur a refusé la configuration (HTTP {0}).", status);
  }
}

function mapTransportError(error: unknown): FetchMobileConfigResult {
  if (axios.isAxiosError(error)) {
    if (error.response) {
      const status = error.response.status;
      return { success: false, error: messageForStatus(status), httpStatus: status };
    }
    return {
      success: false,
      error:
        tr("Impossible de joindre la plateforme pour récupérer la configuration. Vérifiez votre connexion, puis réessayez : ce QR code a besoin du réseau."),
    };
  }
  const message = error instanceof Error ? error.message : String(error);
  return { success: false, error: message };
}

/** Valide la réponse HTTP avant de la laisser entrer dans le pipeline d'import. */
function toConfigMobileResponse(data: unknown): ConfigMobileResponse | null {
  if (!isRecord(data)) {
    return null;
  }
  if (
    !isNonEmptyString(data.objetId) ||
    !isNonEmptyString(data.appareilId) ||
    !isNonEmptyString(data.typeAppareil) ||
    !isRecord(data.configuration)
  ) {
    return null;
  }
  return {
    objetId: data.objetId.trim(),
    appareilId: data.appareilId.trim(),
    typeAppareil: data.typeAppareil.trim(),
    nomObjet: isNonEmptyString(data.nomObjet) ? data.nomObjet.trim() : data.objetId.trim(),
    configuration: data.configuration,
    expireLe: isNonEmptyString(data.expireLe) ? data.expireLe.trim() : undefined,
    resoluLe: isNonEmptyString(data.resoluLe) ? data.resoluLe.trim() : undefined,
  };
}

/**
 * Récupère et valide la configuration liée à une URL de jeton.
 *
 * Aucune logique de mapping n'est dupliquée ici : `parseConfigPayload` applique
 * les mêmes règles de validation et d'aliasing qu'un payload lu dans un QR.
 */
export async function fetchMobileConfig(url: string): Promise<FetchMobileConfigResult> {
  if (MOCK_CONNECTIVITY_TEST) {
    return {
      success: false,
      error:
        tr("Mode simulation actif : un QR code de configuration ne peut pas être résolu. Scannez le QR complet généré en mode hors ligne."),
    };
  }

  let data: unknown;
  try {
    const response = await apiClient.get(url);
    data = response.data;
  } catch (error) {
    return mapTransportError(error);
  }

  const body = toConfigMobileResponse(data);
  if (!body) {
    return {
      success: false,
      error: tr("Réponse de configuration invalide : la plateforme n'a pas renvoyé un payload Yowfencer v1."),
    };
  }

  // Décision A8 : un jeton émis pour un boîtier matériel ne doit jamais être
  // importé silencieusement par l'application mobile.
  const wireKind = normalizeMobileQrDeviceKind(body.typeAppareil);
  if (wireKind !== undefined && wireKind !== 'mobile_app') {
    return {
      success: false,
      error: tr("QR non applicable : ce code est destiné à un {0}, pas à l'application mobile.", body.typeAppareil),
      rejectedDeviceKind: body.typeAppareil,
    };
  }

  const payload = parseConfigPayload(body.configuration);
  if (!payload) {
    return {
      success: false,
      error: tr("Configuration illisible : le payload renvoyé par la plateforme n'est pas un Yowfencer v1 valide."),
    };
  }

  if (!isMobileQrConsumerDispositif(payload.dispositif)) {
    return {
      success: false,
      error: tr("QR non applicable : ce code est destiné à un {0}, pas à l'application mobile.", payload.dispositif?.typeAppareil ?? tr("autre type d’appareil")),
      rejectedDeviceKind: payload.dispositif?.typeAppareil,
    };
  }

  return { success: true, payload, expireLe: body.expireLe };
}
