export interface NetworkStatus {
  connected: boolean;
}

export type SendErrorCategory = 'timeout' | 'api_error' | 'network' | 'unknown';

export interface SendResult {
  success: boolean;
  httpCode: number;
  duration: number;
  error?: string;
  category?: SendErrorCategory;
  /** Arrêt de transmission recommandé (401/403). */
  fatal?: boolean;
  /** Alertes déclenchées côté backend pour cette mesure. */
  alertesDeclenchees?: number;
}

export interface BatchSendResult extends SendResult {
  measureCount: number;
  /** Mesures acceptées : un envoi réussi peut en compter moins que `measureCount`. */
  successCount: number;
  sentSensorIds: string[];
}
