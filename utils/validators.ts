import { tr } from '@/i18n';
import { ALLOW_LOCAL_DEV_SENDING_LINK, TRUSTED_HTTP_HOSTS } from '@/constants/config';

const HTTPS_PROTOCOL = 'https:';
const HTTP_PROTOCOL = 'http:';

/** Hôtes autorisés en http:// lorsque EXPO_PUBLIC_ALLOW_LOCAL_DEV_LINK=true */
const LOCAL_DEV_HOSTS = new Set(['localhost', '127.0.0.1', '10.0.2.2', '10.209.7.138', '172.23.217.138']);

export const LATITUDE_BOUNDS = { min: -90, max: 90 } as const;
export const LONGITUDE_BOUNDS = { min: -180, max: 180 } as const;

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function toFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim().replace(',', '.');
    if (trimmed === '') {
      return null;
    }
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function isPrivateIp(hostname: string): boolean {
  if (LOCAL_DEV_HOSTS.has(hostname)) return true;
  return /^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[0-1])\.)/.test(hostname);
}

/** Hôte d'ingestion de référence : accepté en http:// même hors mode dev. */
function isTrustedHttpHost(hostname: string): boolean {
  return TRUSTED_HTTP_HOSTS.has(hostname);
}

export function validateSendingLink(url: unknown): boolean {
  if (!isNonEmptyString(url)) {
    return false;
  }

  const trimmed = url.trim();

  try {
    const parsed = new URL(trimmed);
    const isLocalDevHost =
      ALLOW_LOCAL_DEV_SENDING_LINK && isPrivateIp(parsed.hostname);
    const isTrustedHttp = isTrustedHttpHost(parsed.hostname);

    if (parsed.protocol === HTTPS_PROTOCOL) {
      // production / staging
    } else if (parsed.protocol === HTTP_PROTOCOL && (isLocalDevHost || isTrustedHttp)) {
      // dev E2E local, ou instance de référence servie en clair
    } else {
      return false;
    }

    if (!parsed.hostname) {
      return false;
    }
    if (!isLocalDevHost && !isTrustedHttp && !parsed.hostname.includes('.')) {
      return false;
    }
    return parsed.pathname.length > 1 || parsed.search.length > 0;
  } catch {
    return false;
  }
}

export function validateParameterId(id: unknown): boolean {
  if (!isNonEmptyString(id)) {
    return false;
  }
  const trimmed = id.trim();
  if (trimmed.length === 0) {
    return false;
  }
  return !/\s/.test(trimmed);
}

const UUID_PATTERN =
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/;

/** Valide un UUID de paramètre Yowfencer (requis hors mode mock). */
export function validateParameterUuid(id: unknown): boolean {
  return isNonEmptyString(id) && UUID_PATTERN.test(id.trim());
}

export interface NumericRangeErrors {
  min?: string;
  max?: string;
}

/** Vérifie que min et max sont des nombres et que min < max (strict). */
export function validateNumericRange(min: unknown, max: unknown): NumericRangeErrors {
  const errors: NumericRangeErrors = {};
  const minNum = toFiniteNumber(min);
  const maxNum = toFiniteNumber(max);

  if (minNum === null) {
    errors.min = tr("Entrez un nombre valide.");
  }
  if (maxNum === null) {
    errors.max = tr("Entrez un nombre valide.");
  }
  if (minNum !== null && maxNum !== null && minNum >= maxNum) {
    errors.max = tr("La valeur max doit être supérieure à la valeur min.");
  }

  return errors;
}

export interface GeospatialBoundsInput {
  latMin: unknown;
  latMax: unknown;
  lngMin: unknown;
  lngMax: unknown;
}

export interface GeospatialBoundsErrors {
  latMin?: string;
  latMax?: string;
  lngMin?: string;
  lngMax?: string;
}

function validateCoordinatePair(
  minValue: unknown,
  maxValue: unknown,
  bounds: { min: number; max: number },
  unitLabel: string,
): { minError?: string; maxError?: string } {
  const result: { minError?: string; maxError?: string } = {};
  const minNum = toFiniteNumber(minValue);
  const maxNum = toFiniteNumber(maxValue);

  const rangeMessage = tr("Valeur attendue entre {0} et {1} ({2}).", bounds.min, bounds.max, unitLabel);

  if (minNum === null) {
    result.minError = tr("Entrez un nombre valide.");
  } else if (minNum < bounds.min || minNum > bounds.max) {
    result.minError = rangeMessage;
  }

  if (maxNum === null) {
    result.maxError = tr("Entrez un nombre valide.");
  } else if (maxNum < bounds.min || maxNum > bounds.max) {
    result.maxError = rangeMessage;
  }

  if (!result.minError && !result.maxError && minNum !== null && maxNum !== null && minNum >= maxNum) {
    result.maxError = tr("Le max doit être supérieur au min.");
  }

  return result;
}

/** Vérifie les bornes géospatiales : plages valides et min < max. */
export function validateGeospatialBounds(input: GeospatialBoundsInput): GeospatialBoundsErrors {
  const errors: GeospatialBoundsErrors = {};

  const lat = validateCoordinatePair(input.latMin, input.latMax, LATITUDE_BOUNDS, 'latitude');
  if (lat.minError) {
    errors.latMin = lat.minError;
  }
  if (lat.maxError) {
    errors.latMax = lat.maxError;
  }

  const lng = validateCoordinatePair(input.lngMin, input.lngMax, LONGITUDE_BOUNDS, 'longitude');
  if (lng.minError) {
    errors.lngMin = lng.minError;
  }
  if (lng.maxError) {
    errors.lngMax = lng.maxError;
  }

  return errors;
}

/** Vérifie qu'au moins une valeur non vide est fournie pour un capteur CHAINE. */
export function validateStringValues(values: readonly string[] | undefined): string | null {
  const cleaned = (values ?? []).map((value) => value.trim()).filter(Boolean);
  if (cleaned.length === 0) {
    return tr("Renseignez au moins une valeur possible.");
  }
  return null;
}

export function hasErrors(errors: Record<string, string | undefined> | object): boolean {
  return Object.values(errors).some((message) => Boolean(message));
}
