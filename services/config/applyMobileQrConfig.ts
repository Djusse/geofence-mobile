/**
 * Application du payload QR v1 sur les stores mobile.
 * @see plan.md §1.3
 */

import { getSensorById } from '@/constants/sensors';
import { testConnectivity } from '@/services/api/geofence';
import { fetchMobileConfig } from '@/services/config/fetchMobileConfig';
import {
  hasSensorPermissionGranted,
  requestPermissionForSensor,
} from '@/services/permissions/sensorPermissionRequests';
import { useAppStore } from '@/store/appStore';
import { useSensorStore } from '@/store/sensorStore';
import type { SendResult } from '@/types/common.types';
import type { CreateCustomSensorInput } from '@/types/sensor.types';
import { sensorRequiresPermissions } from '@/utils/permissions';
import {
  parseScannedQrContent,
  type MobileQrCatalogueEntry,
  type MobileQrConfigPayload,
  type MobileQrFictifEntry,
  type ParsedQrContent,
} from '@/utils/mobileQrConfigParser';
import { normalizeSendingLinkInput } from '@/utils/sendingLinkParser';

export interface ApplyMobileQrConfigOptions {
  /** Lance le ping après import (D10, défaut true). */
  runConnectivityTest?: boolean;
}

export interface ApplyMobileQrConfigResult {
  success: boolean;
  parsed: ParsedQrContent;
  catalogueMapped: number;
  catalogueActivated: number;
  fictifsCreated: number;
  fictifsActivated: number;
  skippedUnknownCatalogueIds: string[];
  permissionBlockedSensorIds: string[];
  connectivityTest?: SendResult;
  error?: string;
}

function findExistingCustomSensorByParametreId(parametreId: string): string | undefined {
  const { sensors, parameterMappings } = useSensorStore.getState();
  for (const [sensorId, mappedId] of parameterMappings.entries()) {
    if (mappedId === parametreId) {
      const sensor = sensors.find((item) => item.id === sensorId);
      if (sensor?.isCustom) {
        return sensorId;
      }
    }
  }
  return undefined;
}

function buildFictifSimulationConfig(
  entry: MobileQrFictifEntry,
): CreateCustomSensorInput['simulationConfig'] | undefined {
  if (!entry.valeursPossibles?.length) {
    return undefined;
  }
  return {
    enabled: true,
    possibleValues: entry.valeursPossibles,
  };
}

async function applyCatalogueEntry(entry: MobileQrCatalogueEntry): Promise<{
  mapped: boolean;
  activated: boolean;
  skippedUnknown: boolean;
  permissionBlocked: boolean;
}> {
  const sensorStore = useSensorStore.getState();
  const catalogSensor = getSensorById(entry.capteurId);
  if (!catalogSensor) {
    return {
      mapped: false,
      activated: false,
      skippedUnknown: true,
      permissionBlocked: false,
    };
  }

  sensorStore.setParameterId(entry.capteurId, entry.parametreId);

  // Les valeurs autorisées d'un paramètre CHAINE ne doivent pas transformer un
  // capteur physique en capteur simulé (A2/A4) : on ne touche pas à `enabled`,
  // seul le repli sur émulation ci-dessous active la simulation.
  if (entry.valeursPossibles?.length) {
    sensorStore.setSimulationConfig(entry.capteurId, {
      ...(useSensorStore.getState().sensors.find((item) => item.id === entry.capteurId)
        ?.simulationConfig ?? { enabled: false }),
      possibleValues: entry.valeursPossibles,
    });
  }

  if (!entry.activer) {
    return { mapped: true, activated: false, skippedUnknown: false, permissionBlocked: false };
  }

  const sensor = useSensorStore.getState().sensors.find((item) => item.id === entry.capteurId);
  if (!sensor) {
    return { mapped: true, activated: false, skippedUnknown: false, permissionBlocked: false };
  }

  if (sensor.enabled) {
    const needsPermission = sensor.available && sensorRequiresPermissions(entry.capteurId);
    const permissionOk = !needsPermission || (await hasSensorPermissionGranted(entry.capteurId));
    if (needsPermission && !permissionOk) {
      sensorStore.toggleSensor(entry.capteurId);
    }
    return {
      mapped: true,
      activated: permissionOk,
      skippedUnknown: false,
      permissionBlocked: needsPermission && !permissionOk,
    };
  }

  if (!sensor.available) {
    sensorStore.setSimulationConfig(entry.capteurId, {
      ...(sensor.simulationConfig ?? { enabled: false }),
      enabled: true,
      ...(entry.valeursPossibles?.length ? { possibleValues: entry.valeursPossibles } : {}),
    });
  } else if (sensorRequiresPermissions(entry.capteurId)) {
    const granted = await requestPermissionForSensor(entry.capteurId);
    if (!granted) {
      return {
        mapped: true,
        activated: false,
        skippedUnknown: false,
        permissionBlocked: true,
      };
    }
  }

  sensorStore.toggleSensor(entry.capteurId);

  const updated = useSensorStore.getState().sensors.find((item) => item.id === entry.capteurId);
  const permissionBlocked =
    updated !== undefined &&
    updated.available &&
    sensorRequiresPermissions(entry.capteurId) &&
    !(await hasSensorPermissionGranted(entry.capteurId));

  return {
    mapped: true,
    activated: updated?.enabled === true && !permissionBlocked,
    skippedUnknown: false,
    permissionBlocked,
  };
}

function applyFictifEntry(entry: MobileQrFictifEntry): { created: boolean; activated: boolean } {
  const sensorStore = useSensorStore.getState();
  const existingCustomId = findExistingCustomSensorByParametreId(entry.parametreId);
  const simulationConfig = buildFictifSimulationConfig(entry);

  let sensorId = existingCustomId;
  if (!sensorId) {
    const input: CreateCustomSensorInput = {
      name: entry.parametreNom,
      type: entry.type,
      parametreId: entry.parametreId,
      unit: entry.unite,
      simulationConfig,
    };
    const created = sensorStore.addCustomSensor(input);
    sensorId = created.id;
  } else {
    sensorStore.setParameterId(sensorId, entry.parametreId);
    if (simulationConfig) {
      const existing = useSensorStore.getState().sensors.find((item) => item.id === sensorId);
      sensorStore.setSimulationConfig(sensorId, {
        ...(existing?.simulationConfig ?? { enabled: false }),
        ...simulationConfig,
      });
    }
  }

  if (!entry.activer) {
    return { created: !existingCustomId, activated: false };
  }

  const sensor = useSensorStore.getState().sensors.find((item) => item.id === sensorId);
  if (sensor && !sensor.enabled) {
    sensorStore.toggleSensor(sensorId);
  }

  const activated =
    useSensorStore.getState().sensors.find((item) => item.id === sensorId)?.enabled === true;

  return { created: !existingCustomId, activated };
}

async function applyConfigPayload(
  payload: MobileQrConfigPayload,
  options: ApplyMobileQrConfigOptions,
): Promise<Omit<ApplyMobileQrConfigResult, 'parsed'>> {
  let catalogueMapped = 0;
  let catalogueActivated = 0;
  let fictifsCreated = 0;
  let fictifsActivated = 0;
  const skippedUnknownCatalogueIds: string[] = [];
  const permissionBlockedSensorIds: string[] = [];

  for (const entry of payload.capteursCatalogue) {
    const result = await applyCatalogueEntry(entry);
    if (result.skippedUnknown) {
      skippedUnknownCatalogueIds.push(entry.capteurId);
      continue;
    }
    if (result.mapped) {
      catalogueMapped += 1;
    }
    if (result.activated) {
      catalogueActivated += 1;
    }
    if (result.permissionBlocked) {
      permissionBlockedSensorIds.push(entry.capteurId);
    }
  }

  for (const entry of payload.capteursFictifs) {
    const result = applyFictifEntry(entry);
    if (result.created) {
      fictifsCreated += 1;
    }
    if (result.activated) {
      fictifsActivated += 1;
    }
  }

  // Un QR généré depuis un autre environnement est ramené sur l'instance de référence
  // avant d'être persisté, pour que les envois partent bien vers `API_BASE_URL`.
  const lienEnvoi = normalizeSendingLinkInput(payload.lienEnvoi);
  await useAppStore.getState().setSendingLink(lienEnvoi);

  // L6 : l'intervalle porté par le QR fait autorité — il vient du dispositif
  // configuré sur la plateforme. On l'applique ET on verrouille le réglage pour
  // que l'utilisateur ne puisse plus le diverger localement. Un nouveau scan
  // écrase la valeur précédente : c'est la seule voie de modification.
  if (
    typeof payload.transmissionIntervalSeconds === 'number' &&
    payload.transmissionIntervalSeconds > 0
  ) {
    await useAppStore
      .getState()
      .applyTransmissionIntervalFromQr(payload.transmissionIntervalSeconds);
  }

  let connectivityTest: SendResult | undefined;
  if (options.runConnectivityTest !== false) {
    connectivityTest = await testConnectivity(lienEnvoi);
  }

  return {
    success: true,
    catalogueMapped,
    catalogueActivated,
    fictifsCreated,
    fictifsActivated,
    skippedUnknownCatalogueIds,
    permissionBlockedSensorIds,
    connectivityTest,
  };
}

/**
 * Parse et applique un contenu QR.
 *
 * Trois formats sont acceptés, tous ramenés au même pipeline d'écriture :
 * - JSON `geofence-mobile-config` v1 (QR inline, repli hors ligne) ;
 * - URL courte `/v1/config-mobile/{jeton}` (QR nominal, L8.2/L8.5) : le
 *   payload est résolu par le serveur puis validé comme un payload inline ;
 * - lien d'envoi canonique seul (rétrocompatibilité).
 */
export async function applyMobileQrConfig(
  raw: string,
  options: ApplyMobileQrConfigOptions = {},
): Promise<ApplyMobileQrConfigResult> {
  const parsed = parseScannedQrContent(raw);

  if (parsed.kind === 'invalid') {
    return {
      success: false,
      parsed,
      catalogueMapped: 0,
      catalogueActivated: 0,
      fictifsCreated: 0,
      fictifsActivated: 0,
      skippedUnknownCatalogueIds: [],
      permissionBlockedSensorIds: [],
      error: parsed.reason,
    };
  }

  if (parsed.kind === 'link-only') {
    const lienEnvoi = normalizeSendingLinkInput(parsed.lienEnvoi);
    await useAppStore.getState().setSendingLink(lienEnvoi);

    let connectivityTest: SendResult | undefined;
    if (options.runConnectivityTest !== false) {
      connectivityTest = await testConnectivity(lienEnvoi);
    }

    return {
      success: true,
      parsed,
      catalogueMapped: 0,
      catalogueActivated: 0,
      fictifsCreated: 0,
      fictifsActivated: 0,
      skippedUnknownCatalogueIds: [],
      permissionBlockedSensorIds: [],
      connectivityTest,
    };
  }

  if (parsed.kind === 'config-url') {
    const resolved = await fetchMobileConfig(parsed.url);
    if (!resolved.success) {
      // Un refus pour cause de type d'appareil est requalifié en `invalid` :
      // les écrans affichent alors le message A8 explicite au lieu d'un simple
      // « erreur réseau / jeton », qui masquerait la vraie cause.
      const failureParsed: ParsedQrContent = resolved.rejectedDeviceKind
        ? {
            kind: 'invalid',
            raw: parsed.raw,
            reason: resolved.error,
            rejectedDeviceKind: resolved.rejectedDeviceKind,
          }
        : parsed;
      return {
        success: false,
        parsed: failureParsed,
        catalogueMapped: 0,
        catalogueActivated: 0,
        fictifsCreated: 0,
        fictifsActivated: 0,
        skippedUnknownCatalogueIds: [],
        permissionBlockedSensorIds: [],
        error: resolved.error,
      };
    }

    // Le reste du traitement est strictement celui d'un QR inline : un seul
    // chemin d'écriture, donc l'intervalle imposé est verrouillé de la même
    // façon et aucun mapping ne peut diverger entre les deux formats.
    const applied = await applyConfigPayload(resolved.payload, options);
    const resolvedParsed: ParsedQrContent = {
      kind: 'config',
      payload: resolved.payload,
      raw: parsed.raw,
    };
    return {
      parsed: resolvedParsed,
      ...applied,
    };
  }

  const applied = await applyConfigPayload(parsed.payload, options);
  return {
    parsed,
    ...applied,
  };
}
