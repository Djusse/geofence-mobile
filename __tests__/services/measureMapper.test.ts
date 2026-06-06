import { toIngestionRequest, toIngestionValeur } from '@/services/api/measureMapper';
import type { MeasurePayload } from '@/types/api.types';

describe('measureMapper', () => {
  it('converts GeoJSON point to lat/lng object', () => {
    expect(
      toIngestionValeur({
        type: 'Point',
        coordinates: [11.5, 3.86],
      }),
    ).toEqual({ lat: 3.86, lng: 11.5 });
  });

  it('builds v1 ingestion request with metadonnees', () => {
    const measure: MeasurePayload = {
      parametreId: '550e8400-e29b-41d4-a716-446655440001',
      capteurId: 'gps_position',
      valeur: { type: 'Point', coordinates: [2.35, 48.85] },
      timestampCapture: '2026-06-06T10:00:00.000Z',
      simulated: true,
    };

    const request = toIngestionRequest(measure, {
      plateforme: 'android',
      version: '1.0.0',
    });

    expect(request.parametreId).toBe(measure.parametreId);
    expect(request.valeur).toEqual({ lat: 48.85, lng: 2.35 });
    expect(request.metadonnees).toMatchObject({
      plateforme: 'android',
      capteurId: 'gps_position',
      simulated: true,
    });
  });
});
