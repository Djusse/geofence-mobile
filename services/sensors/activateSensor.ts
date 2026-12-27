import { requestPermissionForSensor } from '@/services/permissions/sensorPermissionRequests';
import { useSensorStore } from '@/store/sensorStore';
import { sensorRequiresPermissions } from '@/utils/permissions';

/**
 * Active un capteur : demande l'autorisation nécessaire, ou passe en valeurs
 * simulées si le téléphone n'a pas ce capteur. Renvoie `false` en cas de refus.
 */
export async function activateSensor(id: string): Promise<boolean> {
  const store = useSensorStore.getState();
  const sensor = store.sensors.find((item) => item.id === id);
  if (!sensor) {
    return false;
  }
  if (sensor.enabled) {
    return true;
  }

  if (!sensor.available) {
    store.setSimulationConfig(id, { ...sensor.simulationConfig, enabled: true });
  } else if (sensorRequiresPermissions(id) && !(await requestPermissionForSensor(id))) {
    return false;
  }

  store.toggleSensor(id);
  return true;
}
