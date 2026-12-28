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
const LOT_URL = `https://api.geofence.local/v1/mesures/${OBJECT_ID}/lot?apiKey=${API_KEY}`;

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

  it('sendBatch posts a single lot request with all measures', async () => {
    mockedPost.mockResolvedValue({
      status: 200,
      data: { accepte: 2, alertesDeclenchees: 0, echecs: [] },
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
          valeur: { type: 'Point', coordinates: [2.35, 48.85] },
          timestampCapture: '2026-06-03T12:00:00.000Z',
        },
      ],
    };

    const result = await sendBatch(LINK, payload);

    expect(mockedPost).toHaveBeenCalledTimes(1);
    expect(mockedPost).toHaveBeenCalledWith(
      LOT_URL,
      expect.objectContaining({
        mesures: expect.arrayContaining([
          expect.objectContaining({
            parametreId: payload.mesures[0].parametreId,
            valeur: 80,
          }),
          expect.objectContaining({
            parametreId: payload.mesures[1].parametreId,
            valeur: { lat: 48.85, lng: 2.35 },
          }),
        ]),
      }),
    );
    expect(result.success).toBe(true);
    expect(result.successCount).toBe(2);
    expect(result.sentSensorIds).toEqual(['batterie', 'gps_position']);
  });

  it('sendBatch aggregates alertesDeclenchees from lot response', async () => {
    mockedPost.mockResolvedValue({
      status: 200,
      data: { accepte: 2, alertesDeclenchees: 1, echecs: [] },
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

  it('sendBatch succeeds when only some measures are refused', async () => {
    const mesure = { capteurId: 'batterie', valeur: 21, timestampCapture: '2026-12-27T03:48:00Z' };
    const payload: GeofenceBatchRequest = {
      timestamp: '2026-12-27T03:48:00Z',
      appareil: { plateforme: 'android', version: '1.0.0' },
      mesures: [
        { ...mesure, parametreId: 'p1' },
        { ...mesure, parametreId: 'p2', capteurId: 'reseau_type', valeur: 'X' },
      ],
    };
    const refus = { parametreId: 'p2', message: "La valeur 'X' n'est pas autorisée" };
    mockedPost.mockResolvedValueOnce({ status: 200, data: { accepte: 1, alertesDeclenchees: 0, echecs: [refus] } });
    expect(await sendBatch(LINK, payload)).toMatchObject({
      success: true, successCount: 1, measureCount: 2, sentSensorIds: ['batterie'], error: refus.message,
    });

    mockedPost.mockResolvedValueOnce({
      status: 200,
      data: { accepte: 0, alertesDeclenchees: 0, echecs: [refus, { ...refus, parametreId: 'p1' }] },
    });
    expect(await sendBatch(LINK, payload)).toMatchObject({ success: false, successCount: 0, error: refus.message });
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
