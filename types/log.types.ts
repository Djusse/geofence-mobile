import type { GeofenceBatchRequest } from './api.types';

export type LogFilter = 'all' | 'success' | 'error';

export type LogStatus = 'success' | 'error';

export interface LogEntry {
  id: string;
  timestamp: Date;
  status: LogStatus;
  httpCode: number;
  measureCount: number;
  duration: number;
  errorMessage?: string;
  /** Total d'alertes déclenchées sur les mesures acceptées du cycle. */
  alertesDeclenchees?: number;
  payload?: GeofenceBatchRequest;
}

export interface LogState {
  logs: LogEntry[];
  maxLogs: number;
}
