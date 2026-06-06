jest.mock('@/constants/config', () => ({
  ...jest.requireActual('@/constants/config'),
  MOCK_CONNECTIVITY_TEST: false,
}));

jest.mock('@/services/api/client', () => ({
  apiClient: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

import axios from 'axios';

import type { GeofenceBatchRequest } from '@/types/api.types';
import { apiClient } from '@/services/api/client';
import { sendBatch, testConnectivity } from '@/services/api/geofence';

const mockedGet = apiClient.get as jest.MockedFunction<typeof apiClient.get>;
const mockedPost = apiClient.post as jest.MockedFunction<typeof apiClient.post>;

const OBJECT_ID = '550e8400-e29b-41d4-a716-446655440000';
const API_KEY = 'dev_testkey1234567890';
const LINK = `https://api.geofence.local/v1/mesures/${OBJECT_ID}?apiKey=${API_KEY}`;

describe('geofence API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('testConnectivity calls ping endpoint', async () => {
    mockedGet.mockResolvedValue({ status: 200, data: { ok: true } });

    const result = await testConnectivity(LINK);

    expect(mockedGet).toHaveBeenCalledWith(
      `https://api.geofence.local/v1/mesures/${OBJECT_ID}/ping?apiKey=${API_KEY}`,
    );
    expect(result.success).toBe(true);
    expect(result.httpCode).toBe(200);
  });

  it('sendBatch posts one request per measure', async () => {
    mockedPost.mockResolvedValue({ status: 200, data: { accepte: true } });

    const payload: GeofenceBatchRequest = {
      timestamp: '2026-06-03T12:00:00.000Z',
      appareil: { plateforme: 'android', version: '1.0.0' },
      mesures: [
        {
          parametreId: '550e8400-e29b-41d4-a716-446655440001',
          capteurId: 'batterie',
          valeur: 80,
          timestampCapture: '2026-06-03T12:00:00.000Z',
        },
        {
          parametreId: '550e8400-e29b-41d4-a716-446655440002',
          capteurId: 'gps_position',
          valeur: { type: 'Point', coordinates: [2.35, 48.85] },
          timestampCapture: '2026-06-03T12:00:00.000Z',
        },
      ],
    };

    const result = await sendBatch(LINK, payload);

    expect(mockedPost).toHaveBeenCalledTimes(2);
    expect(mockedPost).toHaveBeenCalledWith(LINK, {
      parametreId: payload.mesures[0].parametreId,
      valeur: 80,
      timestamp: payload.mesures[0].timestampCapture,
      metadonnees: expect.objectContaining({ capteurId: 'batterie' }),
    });
    expect(mockedPost).toHaveBeenCalledWith(LINK, {
      parametreId: payload.mesures[1].parametreId,
      valeur: { lat: 48.85, lng: 2.35 },
      timestamp: payload.mesures[1].timestampCapture,
      metadonnees: expect.objectContaining({ capteurId: 'gps_position' }),
    });
    expect(result.success).toBe(true);
    expect(result.successCount).toBe(2);
    expect(result.sentSensorIds).toEqual(['batterie', 'gps_position']);
  });

  it('sendBatch aggregates alertesDeclenchees from responses', async () => {
    mockedPost
      .mockResolvedValueOnce({
        status: 200,
        data: { accepte: true, alertesDeclenchees: 1 },
      })
      .mockResolvedValueOnce({
        status: 200,
        data: { accepte: true, alertesDeclenchees: 0 },
      });

    const payload: GeofenceBatchRequest = {
      timestamp: '2026-06-03T12:00:00.000Z',
      appareil: { plateforme: 'android', version: '1.0.0' },
      mesures: [
        {
          parametreId: '550e8400-e29b-41d4-a716-446655440001',
          capteurId: 'batterie',
          valeur: 80,
          timestampCapture: '2026-06-03T12:00:00.000Z',
        },
        {
          parametreId: '550e8400-e29b-41d4-a716-446655440002',
          capteurId: 'gps_position',
          valeur: 42,
          timestampCapture: '2026-06-03T12:00:00.000Z',
        },
      ],
    };

    const result = await sendBatch(LINK, payload);

    expect(result.alertesDeclenchees).toBe(1);
  });

  it('sendBatch marks fatal on HTTP 401', async () => {
    const error = new axios.AxiosError('Unauthorized');
    error.response = {
      status: 401,
      data: { message: 'Clé API invalide.' },
    } as axios.AxiosResponse;
    mockedPost.mockRejectedValue(error);

    const payload: GeofenceBatchRequest = {
      timestamp: '2026-06-03T12:00:00.000Z',
      appareil: { plateforme: 'android', version: '1.0.0' },
      mesures: [
        {
          parametreId: '550e8400-e29b-41d4-a716-446655440001',
          capteurId: 'batterie',
          valeur: 80,
          timestampCapture: '2026-06-03T12:00:00.000Z',
        },
      ],
    };

    const result = await sendBatch(LINK, payload);

    expect(result.success).toBe(false);
    expect(result.fatal).toBe(true);
    expect(result.httpCode).toBe(401);
  });

  it('returns api_error on invalid link format', async () => {
    const result = await testConnectivity('https://api.example.com/v1/mesures?objetId=abc');

    expect(result.success).toBe(false);
    expect(result.httpCode).toBe(400);
    expect(result.category).toBe('api_error');
    expect(mockedGet).not.toHaveBeenCalled();
  });
});
