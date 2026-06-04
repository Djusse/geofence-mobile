import axios from 'axios';
import { Platform } from 'react-native';

import { APP_VERSION, MOCK_CONNECTIVITY_TEST } from '@/constants/config';
import type { GeofenceBatchRequest, GeofenceTestRequest } from '@/types/api.types';
import type { SendResult } from '@/types/common.types';
import { validateSendingLink } from '@/utils/validators';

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

async function postToGeofence<TPayload>(
  link: string,
  payload: TPayload,
): Promise<SendResult> {
  const startedAt = Date.now();

  try {
    const response = await apiClient.post(link, payload);
    return {
      success: true,
      httpCode: response.status,
      duration: Date.now() - startedAt,
    };
  } catch (error) {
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
        return {
          success: false,
          httpCode: error.response.status,
          duration: Date.now() - startedAt,
          error: extractErrorMessage(error.response.data, error.message),
          category: 'api_error',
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
}

export async function sendBatch(
  link: string,
  payload: GeofenceBatchRequest,
): Promise<SendResult> {
  if (MOCK_CONNECTIVITY_TEST) {
    return {
      success: true,
      httpCode: 200,
      duration: 0,
    };
  }
  return postToGeofence(link, payload);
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

  const payload: GeofenceTestRequest = { mesures: [] };
  return postToGeofence(link, payload);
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
