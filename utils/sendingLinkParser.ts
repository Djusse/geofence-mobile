import { API_BASE_URL, FORCE_INGEST_HOST } from '@/constants/config';
import { validateSendingLink } from '@/utils/validators';

const OBJECT_ID_PATTERN =
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/;

const MEASURES_PATH_PATTERN = /\/mesures\/([0-9a-fA-F-]{36})\/?$/i;

/**
 * Chemins canoniques reconnus dans un collage partiel (sans origine) :
 * - `v1/mesures/{uuid}?apiKey=...` (chemin complet) ;
 * - `{uuid}?apiKey=...` (fin du lien, exactement ce que l'utilisateur saisit
 *   après le préfixe prérempli `http://<hote>/v1/mesures/`).
 * La clé API est exigée : un identifiant seul n'est pas un lien exploitable, il
 * doit rester signalé comme incomplet au lieu d'être accepté silencieusement.
 */
const PARTIAL_MEASURES_PATH_PATTERN =
  /^\/?(?:v1\/mesures\/)?([0-9a-fA-F-]{36})\/?(?:\?(?=[^\s]*\bapi_?key\s*=)\S*)$/i;

/** Origine de l'instance de référence, ex. `http://13.49.68.169`. */
export const INGEST_ORIGIN = API_BASE_URL;

/** Préfixe proposé à l'utilisateur quand il ne saisit que la fin du lien. */
export const DEFAULT_INGEST_PREFIX = `${INGEST_ORIGIN}/v1/mesures/`;

export const CANONICAL_LINK_HINT = `${INGEST_ORIGIN}/v1/mesures/{objetId}?apiKey=dev_...`;

export interface ParsedSendingLink {
  ingestUrl: string;
  pingUrl: string;
  objetId: string;
  apiKey: string;
}

/** Hôtes de développement / documentation qu'on peut réécrire sans risque. */
const PLACEHOLDER_HOSTS: ReadonlySet<string> = new Set([
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '::1',
  'api.geofence.io',
  'api.geofence.local',
  'geofence.local',
]);

function isPrivateIpv4(hostname: string): boolean {
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true;
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true;
  if (/^169\.254\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true;
  const match = hostname.match(/^172\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/);
  if (match) {
    const second = Number(match[1]);
    return second >= 16 && second <= 31;
  }
  return false;
}

/**
 * Un hôte est réécrivable s'il s'agit d'une adresse locale/LAN ou d'un domaine
 * de documentation. Tout autre hôte `http://` est une instance réellement
 * configurée (auto-hébergement, on-premise) : son origine est préservée.
 */
export function isRewritableIngestHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (PLACEHOLDER_HOSTS.has(host)) return true;
  if (host.endsWith('.local') || host.endsWith('.localhost')) return true;
  return isPrivateIpv4(host);
}

/**
 * Réécrit l'origine d'un lien d'ingestion vers l'instance de référence.
 *
 * Objectif : un QR généré depuis un environnement de dev (localhost, IP LAN,
 * `api.geofence.io`) doit malgré tout déposer sur `API_BASE_URL`.
 *
 * Sécurité : seuls les hôtes de développement/documentation sont réécrits.
 * Une origine `http(s)://` réellement configurée côté backend (par exemple via
 * `GEOFENCE_INGESTION_BASE_URL`) est conservée telle quelle, sinon les mesures
 * d'une instance auto-hébergée seraient détournées vers l'instance de référence.
 * Les liens non canoniques sont également laissés intacts.
 */
export function withDefaultIngestHost(link: string): string {
  const trimmed = link.trim();
  if (!FORCE_INGEST_HOST || trimmed === '') {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (!MEASURES_PATH_PATTERN.test(parsed.pathname)) {
      return trimmed;
    }

    if (parsed.protocol !== 'http:') {
      return trimmed;
    }

    const reference = new URL(INGEST_ORIGIN);
    if (parsed.origin === reference.origin) {
      return trimmed;
    }

    if (!isRewritableIngestHost(parsed.hostname)) {
      return trimmed;
    }

    return `${INGEST_ORIGIN}${parsed.pathname}${parsed.search}`;
  } catch {
    return trimmed;
  }
}

/**
 * Normalise une saisie utilisateur (collage manuel, QR, presse-papier) :
 * - `/v1/mesures/{uuid}?apiKey=...` → préfixé par l'origine de référence ;
 * - `http(s)://autre-hote/...` → origine réécrite si `FORCE_INGEST_HOST` ;
 * - URL complète déjà correcte → inchangée.
 */
export function normalizeSendingLinkInput(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return '';
  }

  const partialMatch = trimmed.match(PARTIAL_MEASURES_PATH_PATTERN);
  if (partialMatch) {
    const [, objetId] = partialMatch;
    const query = trimmed.slice(trimmed.indexOf('?'));
    return `${INGEST_ORIGIN}/v1/mesures/${objetId}${query}`;
  }

  return withDefaultIngestHost(trimmed);
}

export function parseSendingLink(link: unknown): ParsedSendingLink | null {
  if (typeof link !== 'string' || link.trim() === '') {
    return null;
  }

  const normalized = withDefaultIngestHost(link.trim());
  if (!validateSendingLink(normalized)) {
    return null;
  }

  try {
    const parsed = new URL(normalized);
    const legacyObjectId = parsed.searchParams.get('objetId');
    if (legacyObjectId) {
      return null;
    }

    const pathMatch = parsed.pathname.match(MEASURES_PATH_PATTERN);
    if (!pathMatch) {
      return null;
    }

    const objetId = pathMatch[1];
    if (!OBJECT_ID_PATTERN.test(objetId)) {
      return null;
    }

    const apiKey =
      parsed.searchParams.get('apiKey')?.trim() ??
      parsed.searchParams.get('apikey')?.trim() ??
      '';
    if (!apiKey || /[/"'{}]/.test(apiKey)) {
      return null;
    }

    parsed.searchParams.delete('objetId');
    const ingestUrl = parsed.toString();
    const pingUrl = buildPingUrl(parsed.origin, parsed.pathname, parsed.search);

    return {
      ingestUrl,
      pingUrl,
      objetId,
      apiKey,
    };
  } catch {
    return null;
  }
}

function buildPingUrl(origin: string, pathname: string, search: string): string {
  const pingPath = pathname.endsWith('/') ? `${pathname}ping` : `${pathname}/ping`;
  return `${origin}${pingPath}${search}`;
}

export function isCanonicalSendingLink(link: unknown): boolean {
  return parseSendingLink(link) !== null;
}

/** URL d'ingestion par lot : POST /v1/mesures/{objetId}/lot?apiKey= */
export function buildLotIngestUrl(parsed: ParsedSendingLink): string {
  const url = new URL(parsed.ingestUrl);
  const basePath = url.pathname.replace(/\/$/, '');
  url.pathname = `${basePath}/lot`;
  return url.toString();
}
