jest.mock('@/constants/config', () => ({
  ...jest.requireActual('@/constants/config'),
  MOCK_CONNECTIVITY_TEST: false,
}));

jest.mock('@/services/api/client', () => ({
  apiClient: {
    post: jest.fn(),
  },
}));

import axios from 'axios';

import type { GeofenceBatchRequest } from '@/types/api.types';
import { apiClient } from '@/services/api/client';
import { sendBatch, testConnectivity } from '@/services/api/geofence';

const mockedPost = apiClient.post as jest.MockedFunction<typeof apiClient.post>;

describe('geofence API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sendBatch posts payload to the sending link', async () => {
    mockedPost.mockResolvedValue({ status: 200, data: { ok: true } });

    const payload: GeofenceBatchRequest = {
      timestamp: '2026-06-03T12:00:00.000Z',
      appareil: { plateforme: 'android', version: '1.0.0' },
      mesures: [
        {
          parametreId: 'param_1',
          capteurId: 'batterie',
          valeur: 80,
          timestampCapture: '2026-06-03T12:00:00.000Z',
        },
      ],
    };

    const result = await sendBatch('https://api.example.com/geofence/send', payload);

    expect(mockedPost).toHaveBeenCalledWith('https://api.example.com/geofence/send', payload);
    expect(result.success).toBe(true);
    expect(result.httpCode).toBe(200);
  });

  it('testConnectivity sends empty mesures test payload', async () => {
    mockedPost.mockResolvedValue({ status: 200, data: { ok: true } });

    const result = await testConnectivity('https://api.example.com/geofence/test');

    expect(mockedPost).toHaveBeenCalledWith('https://api.example.com/geofence/test', {
      mesures: [],
    });
    expect(result.success).toBe(true);
  });

  it('returns api_error on HTTP 400', async () => {
    const error = new axios.AxiosError('Request failed');
    error.response = {
      status: 400,
      data: { message: 'Bad request' },
    } as axios.AxiosResponse;
    mockedPost.mockRejectedValue(error);

    const result = await testConnectivity('https://api.example.com/geofence/fail');

    expect(result.success).toBe(false);
    expect(result.httpCode).toBe(400);
    expect(result.category).toBe('api_error');
  });
});
