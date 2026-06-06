jest.mock('@/constants/config', () => ({
  ...jest.requireActual('@/constants/config'),
  MOCK_CONNECTIVITY_TEST: false,
  USE_BATCH_INGESTION: true,
}));

jest.mock('@/services/api/client', () => ({
  apiClient: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

import type { GeofenceBatchRequest } from '@/types/api.types';
import { apiClient } from '@/services/api/client';
import { sendBatch } from '@/services/api/geofence';

const mockedPost = apiClient.post as jest.MockedFunction<typeof apiClient.post>;

const OBJECT_ID = '550e8400-e29b-41d4-a716-446655440000';
const API_KEY = 'dev_testkey1234567890';
const LINK = `https://api.geofence.local/v1/mesures/${OBJECT_ID}?apiKey=${API_KEY}`;
const LOT_URL = `https://api.geofence.local/v1/mesures/${OBJECT_ID}/lot?apiKey=${API_KEY}`;

describe('geofence API batch lot', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sendBatch uses lot endpoint when flag enabled', async () => {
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

    expect(mockedPost).toHaveBeenCalledTimes(1);
    expect(mockedPost).toHaveBeenCalledWith(
      LOT_URL,
      expect.objectContaining({
        mesures: expect.arrayContaining([
          expect.objectContaining({ parametreId: payload.mesures[0].parametreId }),
        ]),
      }),
    );
    expect(result.success).toBe(true);
    expect(result.successCount).toBe(2);
    expect(result.alertesDeclenchees).toBe(1);
  });
});
