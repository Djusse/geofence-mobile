/**
 * Types et parsing du payload QR v1 (`geofence-mobile-config`).
 * @see plan.md §3.3
 */

import { tr } from '@/i18n';
import { API_BASE_URL } from '@/constants/config';
import { isCanonicalSendingLink, isRewritableIngestHost } from '@/utils/sendingLinkParser';

export const MOBILE_QR_SCHEMA = 'geofence-mobile-config' as const;
export const MOBILE_QR_VERSION = 1 as const;

/** Type de dispositif pouvant consommer un QR de configuration (décisions A5/A8). */
export type MobileQrDeviceKind = 'mobile_app' | 'hardware_sensor';

/** Seul type de dispositif accepté par l'application mobile (décision A8). */
export const MOBILE_QR_CONSUMER_KIND: MobileQrDeviceKind = 'mobile_app';

export type MobileQrParametreType = 'NUMERIQUE' | 'GEOSPATIAL' | 'CHAINE';

export interface MobileQrDispositif {
  typeAppareil: string;
  appairage?: string;
}

export interface MobileQrLimites {
  min?: number;
  max?: number;
}

export interface MobileQrCatalogueEntry {
  capteurId: string;
  parametreId: string;
  parametreNom: string;
  type: MobileQrParametreType;
  activer: boolean;
  valeursPossibles?: string[];
  /** Limites d'alerte du paramètre, pour simuler des valeurs réalistes. */
  limites?: MobileQrLimites;
}

export interface MobileQrFictifEntry {
  parametreId: string;
  parametreNom: string;
  type: MobileQrParametreType;
  unite?: string;
  activer: boolean;
  valeursPossibles?: string[];
  /** Limites d'alerte du paramètre, pour simuler des valeurs réalistes. */
  limites?: MobileQrLimites;
}

export interface MobileQrConfigPayload {
  v: number;
  schema: string;
  generatedAt?: string;
  objet: {
    id: string;
    nom: string;
  };
  /**
   * Dispositif ciblé par le QR (décision A8). Absent des QR émis avant
   * l'introduction du champ : l'absence est tolérée pour ne pas casser
   * l'import d'un QR déjà imprimé.
   */
  dispositif?: MobileQrDispositif;
  lienEnvoi: string;
  transmissionIntervalSeconds?: number;
  capteursCatalogue: MobileQrCatalogueEntry[];
  capteursFictifs: MobileQrFictifEntry[];
}

export type ParsedQrContent =
  | { kind: 'config'; payload: MobileQrConfigPayload; raw: string }
  /**
   * QR « jeton » (L8.2/L8.5) : le code n'encode qu'une URL courte
   * `/v1/config-mobile/{jeton}`. Le payload complet (mappings + intervalle)
   * est résolu par le serveur au moment de l'import.
   */
  | { kind: 'config-url'; url: string; token: string; raw: string }
  | { kind: 'link-only'; lienEnvoi: string; raw: string }
  | { kind: 'invalid'; raw: string; reason: string; rejectedDeviceKind?: string };

/** Chemin public de résolution d'un jeton de configuration mobile (L8.2). */
const MOBILE_CONFIG_PATH_PATTERN = /^\/v1\/config-mobile\/([A-Za-z0-9_-]+)\/?$/;

export interface ParsedMobileConfigUrl {
  /** URL absolue à interroger, ramenée sur l'instance de référence si besoin. */
  url: string;
  /** Jeton opaque encodé dans le QR. */
  token: string;
}

/**
 * Reconnaît une URL `/v1/config-mobile/{jeton}` (absolue ou réduite au chemin)
 * et ramène son origine sur `API_BASE_URL` quand elle vise un hôte de
 * développement (localhost, LAN, domaine de documentation) que le téléphone
 * ne peut pas atteindre — même logique que pour les liens d'ingestion.
 */
export function parseMobileConfigUrl(raw: string): ParsedMobileConfigUrl | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  const pathOnly = trimmed.match(MOBILE_CONFIG_PATH_PATTERN);
  if (pathOnly) {
    // Le backend mappe exactement `/v1/config-mobile/{token}`, sans slash final.
    return { url: `${API_BASE_URL}/v1/config-mobile/${pathOnly[1]}`, token: pathOnly[1] };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }

  const match = parsed.pathname.match(MOBILE_CONFIG_PATH_PATTERN);
  if (!match) {
    return null;
  }
  const token = match[1];

  if (isRewritableIngestHost(parsed.hostname)) {
    return { url: `${API_BASE_URL}/v1/config-mobile/${token}`, token };
  }
  return { url: `${parsed.origin}/v1/config-mobile/${token}`, token };
}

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

/**
 * Replie les diacritiques pour que `Capteur Matériel` et `capteur_materiel`
 * soient reconnus comme le même alias.
 */
function foldDiacritics(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/**
 * Normalise un `typeAppareil` libre vers `mobile_app` / `hardware_sensor`.
 * Retourne `undefined` si la valeur n'est pas exploitable.
 */
export function normalizeMobileQrDeviceKind(value: unknown): MobileQrDeviceKind | undefined {
  if (!isNonEmptyString(value)) {
    return undefined;
  }
  switch (foldDiacritics(value.trim().toLowerCase()).replace(/[\s-]+/g, '_')) {
    case 'mobile_app':
    case 'mobile':
    case 'smartphone':
    case 'application_mobile':
      return 'mobile_app';
    case 'hardware_sensor':
    case 'hardware':
    case 'sensor':
    case 'capteur':
    case 'capteur_materiel':
    case 'hardware_provisioning':
      return 'hardware_sensor';
    default:
      return undefined;
  }
}

function parseDispositif(value: unknown): MobileQrDispositif | undefined {
  if (!isRecord(value) || !isNonEmptyString(value.typeAppareil)) {
    return undefined;
  }
  return {
    typeAppareil: value.typeAppareil.trim(),
    appairage: isNonEmptyString(value.appairage) ? value.appairage.trim() : undefined,
  };
}

/** Vrai si le QR peut être consommé par l'application mobile (décision A8). */
export function isMobileQrConsumerDispositif(dispositif?: MobileQrDispositif): boolean {
  // Un QR sans bloc `dispositif` reste accepté (rétrocompatibilité).
  if (!dispositif) {
    return true;
  }
  return normalizeMobileQrDeviceKind(dispositif.typeAppareil) === MOBILE_QR_CONSUMER_KIND;
}

/** Libellés lisibles des types d'appareil (alignés sur les profils web/backend). */
const DEVICE_KIND_LABELS: Record<string, string> = {
  get mobile_app() { return tr("application mobile"); },
  get hardware_sensor() { return tr("boîtier / capteur matériel"); },
};

/**
 * Message de refus explicite (L4.3 / décision A8) : un QR émis pour un autre
 * dispositif ne doit jamais être importé silencieusement par l'app mobile.
 * Retourne `null` quand le refus n'est pas dû au type d'appareil.
 */
export function buildDeviceKindRejectionMessage(rejectedDeviceKind?: string): string | null {
  if (!rejectedDeviceKind) {
    return null;
  }
  const label = DEVICE_KIND_LABELS[rejectedDeviceKind] ?? rejectedDeviceKind;
  return tr("QR non applicable : ce code est destiné à un {0}, pas à l'application mobile. Demandez un QR « application mobile » à votre administrateur.", label);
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

function parseLimites(value: unknown): MobileQrLimites | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  const { min, max } = value;
  const limites: MobileQrLimites = {
    ...(typeof min === 'number' && Number.isFinite(min) ? { min } : {}),
    ...(typeof max === 'number' && Number.isFinite(max) ? { max } : {}),
  };
  return Object.keys(limites).length > 0 ? limites : undefined;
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
    limites: parseLimites(value.limites),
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
    limites: parseLimites(value.limites),
  };
}

/**
 * L8.6 — décode la forme compacte du payload, utilisée par le QR de secours
 * quand la forme complète dépasse la capacité d'encodage.
 *
 * La compaction ne retire que le nom des clés et `generatedAt` : le lien
 * d'envoi, l'intervalle imposé et l'intégralité des mappings sont reconstruits
 * à l'identique, puis revalidés par `parseConfigPayload` via la forme complète.
 */
function expandCompactPayload(value: Record<string, unknown>): Record<string, unknown> | null {
  if (value.v !== MOBILE_QR_VERSION || value.c !== 1) {
    return null;
  }

  const catalogue = Array.isArray(value.k)
    ? value.k.flatMap((entry) => {
        if (!isRecord(entry)) {
          return [];
        }
        return [
          {
            capteurId: entry.k,
            parametreId: entry.p,
            parametreNom: entry.n,
            type: entry.t,
            // `a: 0` est le seul marqueur d'inactivation ; absence = actif.
            activer: entry.a !== 0,
            valeursPossibles: entry.v,
            limites: entry.m,
          },
        ];
      })
    : [];

  const fictifs = Array.isArray(value.f)
    ? value.f.flatMap((entry) => {
        if (!isRecord(entry)) {
          return [];
        }
        return [
          {
            parametreId: entry.p,
            parametreNom: entry.n,
            type: entry.t,
            unite: entry.u,
            activer: entry.a !== 0,
            valeursPossibles: entry.v,
            limites: entry.m,
          },
        ];
      })
    : [];

  const full: Record<string, unknown> = {
    v: MOBILE_QR_VERSION,
    schema: MOBILE_QR_SCHEMA,
    objet: { id: value.o, nom: value.nm },
    lienEnvoi: value.l,
    transmissionIntervalSeconds: value.i,
    capteursCatalogue: catalogue,
    capteursFictifs: fictifs,
  };

  if (isRecord(value.d)) {
    full.dispositif = { typeAppareil: value.d.t, appairage: value.d.g };
  }

  return full;
}

/**
 * Valide et normalise un payload `geofence-mobile-config` v1, sous sa forme
 * complète **ou** compacte (L8.6).
 *
 * Exporté (L8.5) pour que la configuration résolue depuis
 * `GET /v1/config-mobile/{jeton}` passe exactement par les mêmes règles de
 * validation et d'aliasing qu'un payload lu dans un QR inline.
 */
export function parseConfigPayload(value: unknown): MobileQrConfigPayload | null {
  if (!isRecord(value)) {
    return null;
  }

  // L8.6 : un payload compact est d'abord ré-expansé vers la forme complète,
  // puis validé par le même chemin. Aucune règle n'est dupliquée, donc un QR
  // compact ne peut pas être accepté là où son équivalent complet serait refusé.
  const expanded = expandCompactPayload(value);
  if (expanded) {
    return parseConfigPayload(expanded);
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
    dispositif: parseDispositif(value.dispositif),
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
  // Un QR « jeton » ne porte aucun lien d'envoi : il faut le résoudre en ligne.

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
    return { kind: 'invalid', raw, reason: tr("Contenu QR vide") };
  }

  const parsedJson = tryParseJson(trimmed);
  if (parsedJson !== null) {
    const payload = parseConfigPayload(parsedJson);
    if (payload) {
      // L4.3 / décision A8 : l'app mobile refuse un QR destiné à un autre
      // dispositif (ex. boîtier matériel) au lieu d'importer silencieusement
      // des capteurs qu'elle ne peut pas mesurer.
      if (!isMobileQrConsumerDispositif(payload.dispositif)) {
        return {
          kind: 'invalid',
          raw: trimmed,
          reason: tr("QR destiné à un autre type d'appareil ({0})", payload.dispositif?.typeAppareil ?? 'inconnu'),
          rejectedDeviceKind: payload.dispositif?.typeAppareil,
        };
      }
      return { kind: 'config', payload, raw: trimmed };
    }
  }

  // L8.5 : QR « jeton » — testé AVANT le lien canonique, car
  // `/v1/config-mobile/{jeton}` n'a ni UUID d'objet ni clé API et serait
  // rejeté comme lien invalide, mais il doit être résolu côté serveur.
  const configUrl = parseMobileConfigUrl(trimmed);
  if (configUrl) {
    return {
      kind: 'config-url',
      url: configUrl.url,
      token: configUrl.token,
      raw: trimmed,
    };
  }

  if (isCanonicalSendingLink(trimmed)) {
    return { kind: 'link-only', lienEnvoi: trimmed, raw: trimmed };
  }

  return { kind: 'invalid', raw: trimmed, reason: tr("QR non reconnu") };
}
