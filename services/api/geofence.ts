import axios from 'axios';
import { Platform } from 'react-native';

import {
  APP_VERSION,
  INGESTION_CONCURRENCY,
  MOCK_CONNECTIVITY_TEST,
  USE_BATCH_INGESTION,
} from '@/constants/config';
import type {
  GeofenceBatchRequest,
  ReponseIngestionLotV1,
  ReponseIngestionMesureV1,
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

function mapAxiosError(error: unknown, startedAt: number): SendResult {
  if (axios.isAxiosError(error)) {
    if (error.code === 'ECONNABORTED') {
      return {
        success: false,
        httpCode: 0,
        duration: Date.now() - startedAt,
        error: 'Request timeout (>10s)',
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
      error: 'Network error - check connection',
      category: 'network',
    };
  }

  const message = error instanceof Error ? error.message : 'Unknown error';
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
    return mapAxiosError(error, startedAt);
  }
}

function parseIngestionResponse(data: unknown): Pick<SendResult, 'alertesDeclenchees'> {
  if (!data || typeof data !== 'object') {
    return {};
  }
  const response = data as ReponseIngestionMesureV1;
  if (typeof response.alertesDeclenchees === 'number' && response.alertesDeclenchees >= 0) {
    return { alertesDeclenchees: response.alertesDeclenchees };
  }
  return {};
}

async function postToGeofence(url: string, payload: RequeteIngestionMesureV1): Promise<SendResult> {
  const startedAt = Date.now();
  try {
    const response = await apiClient.post(url, payload);
    return {
      success: true,
      httpCode: response.status,
      duration: Date.now() - startedAt,
      ...parseIngestionResponse(response.data),
    };
  } catch (error) {
    return mapAxiosError(error, startedAt);
  }
}

async function mapWithConcurrency<TInput, TResult>(
  items: TInput[],
  mapper: (item: TInput) => Promise<TResult>,
  concurrency: number,
): Promise<TResult[]> {
  if (items.length === 0) {
    return [];
  }

  const results: TResult[] = new Array(items.length);
  let nextIndex = 0;

  async function worker(): Promise<void> {
    while (nextIndex < items.length) {
      const currentIndex = nextIndex;
      nextIndex += 1;
      results[currentIndex] = await mapper(items[currentIndex]);
    }
  }

  const workers = Array.from(
    { length: Math.min(concurrency, items.length) },
    () => worker(),
  );
  await Promise.all(workers);
  return results;
}

export async function sendMeasure(
  parsedLink: ParsedSendingLink,
  request: RequeteIngestionMesureV1,
): Promise<SendResult> {
  if (MOCK_CONNECTIVITY_TEST) {
    return {
      success: true,
      httpCode: 200,
      duration: 0,
    };
  }
  return postToGeofence(parsedLink.ingestUrl, request);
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
      error: firstFailure ?? 'Échec partiel ou total de l\'envoi',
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
      error: `Lien d'envoi invalide. Format attendu : ${CANONICAL_LINK_HINT}`,
      category: 'api_error',
      measureCount,
      successCount: 0,
      sentSensorIds: [],
    };
  }

  const requests = buildIngestionRequests(payload);

  if (USE_BATCH_INGESTION && measureCount > 1) {
    return sendBatchViaLot(parsedLink, payload, requests, startedAt);
  }

  const results = await mapWithConcurrency(
    payload.mesures.map((measure, index) => ({
      measure,
      request: requests[index],
    })),
    async ({ request }) => sendMeasure(parsedLink, request),
    INGESTION_CONCURRENCY,
  );

  const sentSensorIds: string[] = [];
  let fatalResult: SendResult | null = null;
  let firstError: SendResult | null = null;
  let totalAlertesDeclenchees = 0;

  results.forEach((result, index) => {
    if (result.success) {
      sentSensorIds.push(payload.mesures[index].capteurId);
      totalAlertesDeclenchees += result.alertesDeclenchees ?? 0;
      return;
    }
    if (!firstError) {
      firstError = result;
    }
    if (result.fatal) {
      fatalResult = result;
    }
  });

  const successCount = sentSensorIds.length;
  const duration = Date.now() - startedAt;
  const blockingResult = fatalResult ?? firstError;

  if (successCount === measureCount) {
    return {
      success: true,
      httpCode: 200,
      duration,
      measureCount,
      successCount,
      sentSensorIds,
      alertesDeclenchees: totalAlertesDeclenchees > 0 ? totalAlertesDeclenchees : undefined,
    };
  }

  return {
    success: false,
    httpCode: blockingResult?.httpCode ?? 0,
    duration,
    error: blockingResult?.error ?? 'Échec partiel ou total de l\'envoi',
    category: blockingResult?.category ?? 'unknown',
    fatal: blockingResult?.fatal,
    measureCount,
    successCount,
    sentSensorIds,
    alertesDeclenchees: totalAlertesDeclenchees > 0 ? totalAlertesDeclenchees : undefined,
  };
}

export async function testConnectivity(link: string): Promise<SendResult> {
  if (MOCK_CONNECTIVITY_TEST) {
    if (!validateSendingLink(link)) {
      return {
        success: false,
        httpCode: 400,
        duration: 0,
        error: 'URL HTTPS invalide',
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
      error: `Format de lien invalide. Attendu : ${CANONICAL_LINK_HINT}`,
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
  sendMeasure,
  sendBatch,
  testConnectivity,
  buildAppareilInfo,
};

export default geofenceApi;
