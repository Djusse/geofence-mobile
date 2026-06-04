export type TransmissionStatus = 'ACTIF' | 'ERREUR' | 'PAUSE' | 'INACTIF';

export type NetworkConnectionType =
  | 'WIFI'
  | '4G'
  | '3G'
  | '2G'
  | '5G'
  | 'ETHERNET'
  | 'AUCUNE'
  | 'INCONNUE';

export interface NetworkStatus {
  connected: boolean;
  type: NetworkConnectionType;
  label: string;
}

export type SendErrorCategory = 'timeout' | 'api_error' | 'network' | 'unknown';

export interface SendResult {
  success: boolean;
  httpCode: number;
  duration: number;
  error?: string;
  category?: SendErrorCategory;
}

export interface AppStatus {
  transmissionStatus: TransmissionStatus;
  networkStatus: NetworkStatus;
  activeSensorCount: number;
  totalSensorCount: number;
}
