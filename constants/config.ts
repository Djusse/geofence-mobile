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
 * Autorise http:// vers IP privées / localhost (tests LAN avec APK/IPA release).
 * Désactiver pour un build store strict : EXPO_PUBLIC_ALLOW_LOCAL_DEV_LINK=false
 */
export const ALLOW_LOCAL_DEV_SENDING_LINK =
  process.env.EXPO_PUBLIC_ALLOW_LOCAL_DEV_LINK !== 'false';

/**
 * Origine de l'instance Yeofencer en ligne où le mobile dépose les mesures.
 * Surchargeable au build : EXPO_PUBLIC_API_BASE_URL=http://13.49.68.169
 */
export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://13.49.68.169'
).replace(/\/+$/, '');

function hostOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

/**
 * Hôtes http:// toujours acceptés, même quand `ALLOW_LOCAL_DEV_SENDING_LINK` est false :
 * l'instance en ligne de référence peut être servie en clair (IP sans TLS).
 */
export const TRUSTED_HTTP_HOSTS: ReadonlySet<string> = new Set(
  [process.env.EXPO_PUBLIC_ALLOWED_HTTP_HOSTS, hostOf(API_BASE_URL)]
    .filter((value): value is string => Boolean(value))
    .flatMap((value) => value.split(',').map((host) => host.trim()).filter(Boolean)),
);

/**
 * Réécrit l'origine des liens scannés vers `API_BASE_URL` afin qu'un QR généré
 * depuis un autre environnement (localhost, IP LAN, domaine de doc) dépose
 * malgré tout sur l'instance de référence.
 * Désactiver : EXPO_PUBLIC_FORCE_INGEST_HOST=false
 */
export const FORCE_INGEST_HOST =
  process.env.EXPO_PUBLIC_FORCE_INGEST_HOST !== 'false';

/** Intervalle par défaut entre deux envois groupés (tous paramètres actifs). */
export const DEFAULT_TRANSMISSION_INTERVAL_SECONDS = 30;

/** Nombre maximal de requêtes d'ingestion parallèles par cycle (legacy fan-out, désactivé). */
export const INGESTION_CONCURRENCY = 3;

export const SIMULATED_PARAMETER_ID_PREFIX = 'sim_';
