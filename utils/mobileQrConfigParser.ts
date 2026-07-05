/**
 * Types et parsing du payload QR v1 (`geofence-mobile-config`).
 * @see plan.md §3.3
 */

import { isCanonicalSendingLink } from '@/utils/sendingLinkParser';

export const MOBILE_QR_SCHEMA = 'geofence-mobile-config' as const;
export const MOBILE_QR_VERSION = 1 as const;

export type MobileQrParametreType = 'NUMERIQUE' | 'GEOSPATIAL' | 'CHAINE';

export interface MobileQrCatalogueEntry {
  capteurId: string;
  parametreId: string;
  parametreNom: string;
  type: MobileQrParametreType;
  activer: boolean;
  valeursPossibles?: string[];
}

export interface MobileQrFictifEntry {
  parametreId: string;
  parametreNom: string;
  type: MobileQrParametreType;
  unite?: string;
  activer: boolean;
  valeursPossibles?: string[];
}

export interface MobileQrConfigPayload {
  v: number;
  schema: string;
  generatedAt?: string;
  objet: {
    id: string;
    nom: string;
  };
  lienEnvoi: string;
  transmissionIntervalSeconds?: number;
  capteursCatalogue: MobileQrCatalogueEntry[];
  capteursFictifs: MobileQrFictifEntry[];
}

export type ParsedQrContent =
  | { kind: 'config'; payload: MobileQrConfigPayload; raw: string }
  | { kind: 'link-only'; lienEnvoi: string; raw: string }
  | { kind: 'invalid'; raw: string; reason: string };

const PARAMETRE_TYPES = new Set<MobileQrParametreType>(['NUMERIQUE', 'GEOSPATIAL', 'CHAINE']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isParametreType(value: unknown): value is MobileQrParametreType {
  return typeof value === 'string' && PARAMETRE_TYPES.has(value as MobileQrParametreType);
}

function parseValeursPossibles(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const values = value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter(Boolean);
  return values.length > 0 ? values : undefined;
}

function parseCatalogueEntry(value: unknown): MobileQrCatalogueEntry | null {
  if (!isRecord(value)) {
    return null;
  }
  if (
    !isNonEmptyString(value.capteurId) ||
    !isNonEmptyString(value.parametreId) ||
    !isNonEmptyString(value.parametreNom) ||
    !isParametreType(value.type)
  ) {
    return null;
  }
  return {
    capteurId: value.capteurId.trim(),
    parametreId: value.parametreId.trim(),
    parametreNom: value.parametreNom.trim(),
    type: value.type,
    activer: value.activer !== false,
    valeursPossibles: parseValeursPossibles(value.valeursPossibles),
  };
}

function parseFictifEntry(value: unknown): MobileQrFictifEntry | null {
  if (!isRecord(value)) {
    return null;
  }
  if (
    !isNonEmptyString(value.parametreId) ||
    !isNonEmptyString(value.parametreNom) ||
    !isParametreType(value.type)
  ) {
    return null;
  }
  return {
    parametreId: value.parametreId.trim(),
    parametreNom: value.parametreNom.trim(),
    type: value.type,
    unite: isNonEmptyString(value.unite) ? value.unite.trim() : undefined,
    activer: value.activer !== false,
    valeursPossibles: parseValeursPossibles(value.valeursPossibles),
  };
}

function parseConfigPayload(value: unknown): MobileQrConfigPayload | null {
  if (!isRecord(value)) {
    return null;
  }
  if (value.v !== MOBILE_QR_VERSION || value.schema !== MOBILE_QR_SCHEMA) {
    return null;
  }
  if (!isRecord(value.objet) || !isNonEmptyString(value.objet.id)) {
    return null;
  }
  if (!isNonEmptyString(value.lienEnvoi) || !isCanonicalSendingLink(value.lienEnvoi)) {
    return null;
  }

  const catalogueRaw = Array.isArray(value.capteursCatalogue) ? value.capteursCatalogue : [];
  const fictifsRaw = Array.isArray(value.capteursFictifs) ? value.capteursFictifs : [];
  const capteursCatalogue = catalogueRaw
    .map(parseCatalogueEntry)
    .filter((entry): entry is MobileQrCatalogueEntry => entry !== null);
  const capteursFictifs = fictifsRaw
    .map(parseFictifEntry)
    .filter((entry): entry is MobileQrFictifEntry => entry !== null);

  return {
    v: MOBILE_QR_VERSION,
    schema: MOBILE_QR_SCHEMA,
    generatedAt: isNonEmptyString(value.generatedAt) ? value.generatedAt : undefined,
    objet: {
      id: value.objet.id.trim(),
      nom: isNonEmptyString(value.objet.nom) ? value.objet.nom.trim() : value.objet.id.trim(),
    },
    lienEnvoi: value.lienEnvoi.trim(),
    transmissionIntervalSeconds:
      typeof value.transmissionIntervalSeconds === 'number' &&
      value.transmissionIntervalSeconds > 0
        ? value.transmissionIntervalSeconds
        : undefined,
    capteursCatalogue,
    capteursFictifs,
  };
}

function tryParseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Extrait un lien d'envoi canonique depuis un scan ou un collage (JSON partiel ou complet).
 */
export function tryExtractLienEnvoiFromRaw(raw: string): string | null {
  const parsed = parseScannedQrContent(raw);
  if (parsed.kind === 'config') {
    return parsed.payload.lienEnvoi;
  }
  if (parsed.kind === 'link-only') {
    return parsed.lienEnvoi;
  }

  const json = tryParseJson(raw.trim());
  if (isRecord(json) && isNonEmptyString(json.lienEnvoi)) {
    const link = json.lienEnvoi.trim();
    if (isCanonicalSendingLink(link)) {
      return link;
    }
  }

  return null;
}

/**
 * Interprète le contenu scanné (JSON v1 ou URL canonique).
 */
export function parseScannedQrContent(raw: string): ParsedQrContent {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { kind: 'invalid', raw, reason: 'Contenu QR vide' };
  }

  const parsedJson = tryParseJson(trimmed);
  if (parsedJson !== null) {
    const payload = parseConfigPayload(parsedJson);
    if (payload) {
      return { kind: 'config', payload, raw: trimmed };
    }
  }

  if (isCanonicalSendingLink(trimmed)) {
    return { kind: 'link-only', lienEnvoi: trimmed, raw: trimmed };
  }

  return { kind: 'invalid', raw: trimmed, reason: 'QR non reconnu' };
}

export function isMobileQrConfigPayload(value: unknown): value is MobileQrConfigPayload {
  return parseConfigPayload(value) !== null;
}
