import { tr } from '@/i18n';
import axios from 'axios';
import { Platform } from 'react-native';

import {
  APP_VERSION,
  MOCK_CONNECTIVITY_TEST,
} from '@/constants/config';
import type {
  GeofenceBatchRequest,
  ReponseIngestionLotV1,
  RequeteIngestionMesureV1,
} from '@/types/api.types';
import type { BatchSendResult, SendResult } from '@/types/common.types';
import {
  buildLotIngestUrl,
  CANONICAL_LINK_HINT,
  parseSendingLink,
  type ParsedSendingLink,
} from '@/utils/sendingLinkParser';
import { validateSendingLink } from '@/utils/validators';

import { buildIngestionRequests } from './measureMapper';
import { apiClient } from './client';

function extractErrorMessage(data: unknown, fallback: string): string {
  if (typeof data === 'string' && data.length > 0) {
    return data;
  }
  if (data && typeof data === 'object' && 'message' in data) {
    const message = (data as { message?: unknown }).message;
    if (typeof message === 'string' && message.length > 0) {
      return message;
    }
  }
  return fallback;
}

function networkErrorHint(url: string): string {
  try {
    const parsed = new URL(url);
    const isPrivateHost =
      parsed.hostname === 'localhost' ||
      /^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[0-1])\.)/.test(parsed.hostname);
    if (parsed.protocol === 'http:' && isPrivateHost) {
      return (
        tr("Connexion LAN impossible — vérifiez le même Wi-Fi que le serveur. En build release, regénérez l'APK/IPA après mise à jour réseau (HTTP LAN).")
      );
    }
  } catch {
    // ignore
  }
  return tr("Erreur réseau - vérifiez la connexion");
}

function mapAxiosError(error: unknown, startedAt: number, requestUrl?: string): SendResult {
  if (axios.isAxiosError(error)) {
    if (error.code === 'ECONNABORTED') {
      return {
        success: false,
        httpCode: 0,
        duration: Date.now() - startedAt,
        error: tr("Délai d'attente dépassé (>10 s)"),
        category: 'timeout',
      };
    }

    if (error.response) {
      const httpCode = error.response.status;
      return {
        success: false,
        httpCode,
        duration: Date.now() - startedAt,
        error: extractErrorMessage(error.response.data, error.message),
        category: 'api_error',
        fatal: httpCode === 401 || httpCode === 403,
      };
    }

    return {
      success: false,
      httpCode: 0,
      duration: Date.now() - startedAt,
      error: requestUrl ? networkErrorHint(requestUrl) : tr("Erreur réseau - vérifiez la connexion"),
      category: 'network',
    };
  }

  const message = error instanceof Error ? error.message : tr("Erreur inconnue");
  return {
    success: false,
    httpCode: 0,
    duration: Date.now() - startedAt,
    error: message,
    category: 'unknown',
  };
}

async function getFromGeofence(url: string): Promise<SendResult> {
  const startedAt = Date.now();
  try {
    const response = await apiClient.get(url);
    return {
      success: true,
      httpCode: response.status,
      duration: Date.now() - startedAt,
    };
  } catch (error) {
    return mapAxiosError(error, startedAt, url);
  }
}

async function sendBatchViaLot(
  parsedLink: ParsedSendingLink,
  payload: GeofenceBatchRequest,
  requests: RequeteIngestionMesureV1[],
  startedAt: number,
): Promise<BatchSendResult> {
  const measureCount = payload.mesures.length;
  const lotUrl = buildLotIngestUrl(parsedLink);

  try {
    const response = await apiClient.post<ReponseIngestionLotV1>(lotUrl, { mesures: requests });
    const body = response.data;
    const failedParamIds = new Set(body.echecs?.map((echec) => echec.parametreId) ?? []);
    const sentSensorIds = payload.mesures
      .filter((measure) => !failedParamIds.has(measure.parametreId))
      .map((measure) => measure.capteurId);
    const successCount = body.accepte ?? sentSensorIds.length;
    const duration = Date.now() - startedAt;
    const alertesDeclenchees =
      body.alertesDeclenchees > 0 ? body.alertesDeclenchees : undefined;

    if (successCount === measureCount) {
      return {
        success: true,
        httpCode: response.status,
        duration,
        measureCount,
        successCount,
        sentSensorIds,
        alertesDeclenchees,
      };
    }

    const firstFailure = body.echecs?.[0]?.message;
    return {
      success: false,
      httpCode: response.status,
      duration,
      error: firstFailure ?? tr("Échec partiel ou total de l'envoi"),
      category: 'api_error',
      measureCount,
      successCount,
      sentSensorIds,
      alertesDeclenchees,
    };
  } catch (error) {
    const mapped = mapAxiosError(error, startedAt);
    return {
      ...mapped,
      measureCount,
      successCount: 0,
      sentSensorIds: [],
    };
  }
}

export async function sendBatch(
  link: string,
  payload: GeofenceBatchRequest,
): Promise<BatchSendResult> {
  const measureCount = payload.mesures.length;
  const startedAt = Date.now();

  if (MOCK_CONNECTIVITY_TEST) {
    return {
      success: true,
      httpCode: 200,
      duration: 0,
      measureCount,
      successCount: measureCount,
      sentSensorIds: payload.mesures.map((measure) => measure.capteurId),
    };
  }

  const parsedLink = parseSendingLink(link);
  if (!parsedLink) {
    return {
      success: false,
      httpCode: 400,
      duration: Date.now() - startedAt,
      error: tr("Lien d'envoi invalide. Format attendu : {0}", CANONICAL_LINK_HINT),
      category: 'api_error',
      measureCount,
      successCount: 0,
      sentSensorIds: [],
    };
  }

  const requests = buildIngestionRequests(payload);

  return sendBatchViaLot(parsedLink, payload, requests, startedAt);
}

export async function testConnectivity(link: string): Promise<SendResult> {
  if (MOCK_CONNECTIVITY_TEST) {
    if (!validateSendingLink(link)) {
      return {
        success: false,
        httpCode: 400,
        duration: 0,
        error: tr("URL HTTPS invalide"),
        category: 'api_error',
      };
    }
    return {
      success: true,
      httpCode: 200,
      duration: 0,
    };
  }

  const parsedLink = parseSendingLink(link);
  if (!parsedLink) {
    return {
      success: false,
      httpCode: 400,
      duration: 0,
      error: tr("Format de lien invalide. Attendu : {0}", CANONICAL_LINK_HINT),
      category: 'api_error',
    };
  }

  return getFromGeofence(parsedLink.pingUrl);
}

export function buildAppareilInfo() {
  return {
    plateforme: Platform.OS === 'ios' ? 'ios' : 'android',
    version: APP_VERSION,
  } as const;
}

export const geofenceApi = {
  sendBatch,
  testConnectivity,
  buildAppareilInfo,
};

export default geofenceApi;
