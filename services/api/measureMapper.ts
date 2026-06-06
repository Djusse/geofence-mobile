import type {
  AppareilInfo,
  GeoJSONPoint,
  GeofenceBatchRequest,
  MeasurePayload,
  RequeteIngestionMesureV1,
  ValeurIngestionV1,
} from '@/types/api.types';

function isGeoJsonPoint(value: ValeurIngestionV1): value is GeoJSONPoint {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    value.type === 'Point' &&
    Array.isArray(value.coordinates)
  );
}

export function toIngestionValeur(valeur: ValeurIngestionV1): RequeteIngestionMesureV1['valeur'] {
  if (isGeoJsonPoint(valeur)) {
    const [lng, lat] = valeur.coordinates;
    return { lat, lng };
  }
  return valeur;
}

export function toIngestionRequest(
  measure: MeasurePayload,
  appareil: AppareilInfo,
): RequeteIngestionMesureV1 {
  const metadonnees: Record<string, unknown> = {
    plateforme: appareil.plateforme,
    version: appareil.version,
    capteurId: measure.capteurId,
  };

  if (measure.simulated) {
    metadonnees.simulated = true;
  }

  return {
    parametreId: measure.parametreId,
    valeur: toIngestionValeur(measure.valeur),
    timestamp: measure.timestampCapture,
    metadonnees,
  };
}

export function buildIngestionRequests(
  payload: GeofenceBatchRequest,
): RequeteIngestionMesureV1[] {
  return payload.mesures.map((measure) => toIngestionRequest(measure, payload.appareil));
}
