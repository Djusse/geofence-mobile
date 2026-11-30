/**
 * Récapitulatif post-scan (L4.2) : sépare explicitement les paramètres réellement
 * mesurés par le téléphone des grandeurs simulées.
 *
 * Le classement s'appuie sur l'état du store *après* application du QR, et non sur
 * la seule forme du payload : un capteur du catalogue qui s'est retrouvé en
 * émulation (matériel indisponible) produit bel et bien des valeurs générées et
 * doit donc apparaître côté « simulé » (décision A4/Q5).
 */

import { getSensorById } from '@/constants/sensors';
import type { ApplyMobileQrConfigResult } from '@/services/config/applyMobileQrConfig';
import { useSensorStore } from '@/store/sensorStore';
import type { SensorConfig } from '@/types/sensor.types';
import type { MobileQrParametreType } from '@/utils/mobileQrConfigParser';
import { isSimulatedSensor } from '@/utils/simulationStatus';

/** Sous-ensemble d'un capteur suffisant pour classer un paramètre. */
export type QrImportRecapSensor = Pick<
  SensorConfig,
  'id' | 'enabled' | 'isCustom' | 'simulationConfig'
>;

/** Vue minimale du store nécessaire au classement. */
export interface QrImportRecapSnapshot {
  sensors: readonly QrImportRecapSensor[];
  parameterMappings: ReadonlyMap<string, string>;
}

/** Raison pour laquelle une grandeur est simulée. */
export type QrImportRecapReason = 'fictif' | 'capteur-indisponible';

export interface QrImportRecapItem {
  parametreId: string;
  parametreNom: string;
  type: MobileQrParametreType;
  /** Le capteur associé est-il activé après l'import ? */
  active: boolean;
  /** La valeur provient-elle d'une génération logicielle ? */
  simulated: boolean;
  reason?: QrImportRecapReason;
  valeursPossibles?: string[];
}

export interface QrImportRecap {
  objetNom: string;
  /** Paramètres envoyés depuis un capteur physique du téléphone. */
  physical: QrImportRecapItem[];
  /** Paramètres dont les valeurs sont générées par l'application. */
  simulated: QrImportRecapItem[];
  skippedUnknownCatalogueIds: string[];
  permissionBlockedSensorIds: string[];
}

function findSensorById(
  sensors: readonly QrImportRecapSensor[],
  sensorId: string,
): QrImportRecapSensor | undefined {
  return sensors.find((sensor) => sensor.id === sensorId);
}

/** Retrouve le capteur fictif associé à un `parametreId` via les mappings persistés. */
function findCustomSensorIdByParametreId(
  snapshot: QrImportRecapSnapshot,
  parametreId: string,
): string | undefined {
  for (const [sensorId, mappedParametreId] of snapshot.parameterMappings) {
    if (mappedParametreId !== parametreId) {
      continue;
    }
    const sensor = findSensorById(snapshot.sensors, sensorId);
    if (sensor?.isCustom) {
      return sensorId;
    }
  }
  return undefined;
}

/**
 * Construit le récapitulatif d'un import QR. Retourne `null` pour un QR « lien seul »
 * (aucun paramètre n'est concerné).
 */
export function buildQrImportRecap(
  result: ApplyMobileQrConfigResult,
  snapshot: QrImportRecapSnapshot = useSensorStore.getState(),
): QrImportRecap | null {
  if (result.parsed.kind !== 'config') {
    return null;
  }

  const { payload } = result.parsed;
  const skipped = new Set(result.skippedUnknownCatalogueIds);
  const physical: QrImportRecapItem[] = [];
  const simulated: QrImportRecapItem[] = [];

  for (const entry of payload.capteursCatalogue) {
    // Capteur inconnu du catalogue mobile : signalé à part, il n'est ni physique ni simulé.
    if (skipped.has(entry.capteurId) || getSensorById(entry.capteurId) === undefined) {
      continue;
    }

    const sensor = findSensorById(snapshot.sensors, entry.capteurId);
    const simulatedEntry = sensor ? isSimulatedSensor(sensor) : false;
    const item: QrImportRecapItem = {
      parametreId: entry.parametreId,
      parametreNom: entry.parametreNom,
      type: entry.type,
      active: sensor?.enabled ?? false,
      simulated: simulatedEntry,
      ...(simulatedEntry ? { reason: 'capteur-indisponible' as const } : {}),
      ...(entry.valeursPossibles?.length
        ? { valeursPossibles: entry.valeursPossibles }
        : {}),
    };

    (simulatedEntry ? simulated : physical).push(item);
  }

  for (const entry of payload.capteursFictifs) {
    const sensorId = findCustomSensorIdByParametreId(snapshot, entry.parametreId);
    const sensor = sensorId ? findSensorById(snapshot.sensors, sensorId) : undefined;
    simulated.push({
      parametreId: entry.parametreId,
      parametreNom: entry.parametreNom,
      type: entry.type,
      active: sensor?.enabled ?? false,
      simulated: true,
      reason: 'fictif',
      ...(entry.valeursPossibles?.length
        ? { valeursPossibles: entry.valeursPossibles }
        : {}),
    });
  }

  return {
    objetNom: payload.objet.nom,
    physical,
    simulated,
    skippedUnknownCatalogueIds: result.skippedUnknownCatalogueIds,
    permissionBlockedSensorIds: result.permissionBlockedSensorIds,
  };
}

/** Nombre total de paramètres suivis par l'import. */
export function countRecapParameters(recap: QrImportRecap): number {
  return recap.physical.length + recap.simulated.length;
}
