import { resetSensorStore, useSensorStore } from '@/store/sensorStore';

describe('sensorStore', () => {
  beforeEach(() => {
    resetSensorStore();
  });

  it('toggles a sensor on and off', () => {
    useSensorStore.getState().toggleSensor('gps_position');
    expect(useSensorStore.getState().sensors.find((s) => s.id === 'gps_position')?.enabled).toBe(
      true,
    );
    expect(useSensorStore.getState().activeSensorIds).toContain('gps_position');

    useSensorStore.getState().toggleSensor('gps_position');
    expect(useSensorStore.getState().activeSensorIds).not.toContain('gps_position');
  });

  it('updates frequency for a sensor', () => {
    useSensorStore.getState().setFrequency('gps_position', 30);
    expect(
      useSensorStore.getState().sensors.find((s) => s.id === 'gps_position')?.frequencySeconds,
    ).toBe(30);
  });

  it('stores parameter mappings', () => {
    useSensorStore.getState().setParameterId('gps_position', 'param_position');
    expect(useSensorStore.getState().parameterMappings.get('gps_position')).toBe('param_position');
  });

  it('updates sensor values and sparkline data', () => {
    useSensorStore.getState().updateValue('batterie', 87);
    expect(useSensorStore.getState().values.get('batterie')?.value).toBe(87);

    useSensorStore.getState().updateSparkline('batterie', 80);
    useSensorStore.getState().updateSparkline('batterie', 85);
    expect(useSensorStore.getState().sparklineData.get('batterie')).toEqual([80, 85]);
  });

  it('disables unavailable sensors', () => {
    useSensorStore.getState().toggleSensor('accelerometre');
    useSensorStore.getState().setAvailability('accelerometre', false);
    const sensor = useSensorStore.getState().sensors.find((s) => s.id === 'accelerometre');
    expect(sensor?.available).toBe(false);
    expect(sensor?.enabled).toBe(false);
  });
});
