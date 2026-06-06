export const APP_VERSION = '1.0.0';

export const MAX_LOGS = 100;

export const CONSECUTIVE_ERROR_THRESHOLD = 3;

export const REQUEST_TIMEOUT_MS = 10_000;

export const LINK_REVEAL_DURATION_MS = 30_000;

export const BACKGROUND_TASK_NAME = 'GEOFENCE_BACKGROUND_TASK';

export const IOS_BACKGROUND_MIN_FREQUENCY_SECONDS = 900;

export const SPARKLINE_MAX_POINTS = 30;

export const DASHBOARD_LOG_PREVIEW_COUNT = 5;

export const RESET_CONFIRMATION_WORD_LENGTH = 8;

export const SIMULATION_FLAG_KEY = 'simulated' as const;

/** PoC : mode simulation sans backend (test connexion mock, IDs auto, pas d'appels API réels). */
export const MOCK_CONNECTIVITY_TEST =
  process.env.EXPO_PUBLIC_MOCK_CONNECTIVITY === 'true';

/**
 * Autorise http://localhost, 127.0.0.1 et 10.0.2.2 (émulateur Android) pour les tests E2E locaux.
 * À activer uniquement en développement : EXPO_PUBLIC_ALLOW_LOCAL_DEV_LINK=true
 */
export const ALLOW_LOCAL_DEV_SENDING_LINK =
  process.env.EXPO_PUBLIC_ALLOW_LOCAL_DEV_LINK === 'true';

/** Envoie plusieurs mesures via POST /v1/mesures/{id}/lot (1 requête HTTP). */
export const USE_BATCH_INGESTION =
  process.env.EXPO_PUBLIC_USE_BATCH_INGESTION === 'true';

/** Nombre maximal de requêtes d'ingestion parallèles par cycle. */
export const INGESTION_CONCURRENCY = 3;

export const SIMULATED_PARAMETER_ID_PREFIX = 'sim_';
