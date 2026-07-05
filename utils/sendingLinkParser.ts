import { validateSendingLink } from '@/utils/validators';

const OBJECT_ID_PATTERN =
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/;

const MEASURES_PATH_PATTERN = /\/mesures\/([0-9a-fA-F-]{36})\/?$/i;

export interface ParsedSendingLink {
  ingestUrl: string;
  pingUrl: string;
  objetId: string;
  apiKey: string;
}

export const CANONICAL_LINK_HINT =
  'https://api.example.com/v1/mesures/{objetId}?apiKey=dev_...';

export function parseSendingLink(link: unknown): ParsedSendingLink | null {
  if (!validateSendingLink(link)) {
    return null;
  }

  const trimmed = String(link).trim();

  try {
    const parsed = new URL(trimmed);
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
