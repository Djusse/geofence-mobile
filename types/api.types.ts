export interface GeoJSONPoint {
  type: 'Point';
  coordinates: [number, number];
}

export interface AppareilInfo {
  plateforme: 'ios' | 'android';
  version: string;
}

export interface MeasurePayload {
  parametreId: string;
  capteurId: string;
  valeur: number | string | GeoJSONPoint;
  timestampCapture: string;
  /** Présent et `true` lorsque la mesure provient du mode simulation. */
  simulated?: boolean;
}

export interface GeofenceBatchRequest {
  timestamp: string;
  appareil: AppareilInfo;
  mesures: MeasurePayload[];
}

export interface LatLngValeur {
  lat: number;
  lng: number;
}

export type ValeurIngestionV1 = number | string | LatLngValeur | GeoJSONPoint;

export interface RequeteIngestionMesureV1 {
  parametreId: string;
  valeur: ValeurIngestionV1;
  timestamp?: string;
  metadonnees?: Record<string, unknown>;
}

export interface ReponseIngestionMesureV1 {
  accepte: boolean;
  mesureId?: string;
  alertesDeclenchees?: number;
}

export interface RequeteIngestionLotV1 {
  mesures: Array<Omit<RequeteIngestionMesureV1, 'metadonnees'> & {
    metadonnees?: Record<string, unknown>;
  }>;
}

export interface ReponseIngestionLotV1 {
  accepte: number;
  alertesDeclenchees: number;
  echecs: Array<{ parametreId: string; message: string }>;
}
