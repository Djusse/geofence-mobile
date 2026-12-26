import type { MeasurePayload } from '@/types/api.types';
import type { SensorConfig } from '@/types/sensor.types';

/**
 * Un capteur produit des valeurs simulées s'il est fictif (créé à la main ou
 * importé depuis un paramètre « Autre » du QR) ou si son mode simulation est actif.
 */
export function isSimulatedSensor(
  sensor: Pick<SensorConfig, 'isCustom' | 'simulationConfig'>,
): boolean {
  return Boolean(sensor.isCustom) || Boolean(sensor.simulationConfig?.enabled);
}

/** Nombre de mesures simulées dans un lot déjà construit (payload de log). */
export function countSimulatedMeasures(
  mesures: readonly MeasurePayload[] | null | undefined,
): number {
  if (!mesures?.length) {
    return 0;
  }
  return mesures.filter((mesure) => mesure.simulated === true).length;
}
