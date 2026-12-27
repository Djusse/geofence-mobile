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
}
