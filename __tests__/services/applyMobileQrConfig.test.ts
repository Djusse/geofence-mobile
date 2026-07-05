import { applyMobileQrConfig } from '@/services/config/applyMobileQrConfig';
import { testConnectivity } from '@/services/api/geofence';
import { resetSensorStore, useSensorStore } from '@/store/sensorStore';
import { useAppStore } from '@/store/appStore';
import { MOBILE_QR_SCHEMA, MOBILE_QR_VERSION } from '@/utils/mobileQrConfigParser';

jest.mock('@/services/api/geofence', () => ({
  testConnectivity: jest.fn(),
}));

jest.mock('@/services/permissions/sensorPermissionRequests', () => ({
  requestPermissionForSensor: jest.fn().mockResolvedValue(true),
  hasSensorPermissionGranted: jest.fn().mockResolvedValue(true),
}));

const mockedTestConnectivity = testConnectivity as jest.MockedFunction<typeof testConnectivity>;

const VALID_LINK =
  'https://api.example.com/v1/mesures/550e8400-e29b-41d4-a716-446655440000?apiKey=dev_test';

function buildConfig(overrides: Record<string, unknown> = {}) {
  return JSON.stringify({
    v: MOBILE_QR_VERSION,
    schema: MOBILE_QR_SCHEMA,
    objet: { id: '550e8400-e29b-41d4-a716-446655440000', nom: 'Test' },
    lienEnvoi: VALID_LINK,
    capteursCatalogue: [
      {
        capteurId: 'batterie',
        parametreId: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
        parametreNom: 'batterie',
        type: 'NUMERIQUE',
        activer: true,
      },
    ],
    capteursFictifs: [
      {
        parametreId: 'c3d4e5f6-a7b8-9012-cdef-123456789012',
        parametreNom: 'humidite',
        type: 'NUMERIQUE',
        unite: '%',
        activer: true,
      },
    ],
    ...overrides,
  });
}

describe('applyMobileQrConfig', () => {
  beforeEach(() => {
    resetSensorStore();
    useAppStore.setState({ sendingLink: null, isConfigured: false });
    mockedTestConnectivity.mockReset();
    mockedTestConnectivity.mockResolvedValue({
      success: true,
      httpCode: 200,
      duration: 12,
    });
  });

  it('maps catalogue sensors, creates fictifs, sets link and tests connectivity', async () => {
    const result = await applyMobileQrConfig(buildConfig());

    expect(result.success).toBe(true);
    expect(result.catalogueMapped).toBe(1);
    expect(result.fictifsCreated).toBe(1);
    expect(useAppStore.getState().sendingLink).toBe(VALID_LINK);
    expect(useSensorStore.getState().parameterMappings.get('batterie')).toBe(
      'b2c3d4e5-f6a7-8901-bcde-f12345678901',
    );
    expect(
      [...useSensorStore.getState().parameterMappings.entries()].some(
        ([sensorId, parametreId]) =>
          sensorId.startsWith('custom_') &&
          parametreId === 'c3d4e5f6-a7b8-9012-cdef-123456789012',
      ),
    ).toBe(true);
    expect(mockedTestConnectivity).toHaveBeenCalledWith(VALID_LINK);
  });

  it('enables simulation for unavailable catalogue sensors before activation', async () => {
    useSensorStore.getState().setAvailability('batterie', false);

    const result = await applyMobileQrConfig(buildConfig());

    const batterie = useSensorStore.getState().sensors.find((sensor) => sensor.id === 'batterie');
    expect(result.catalogueActivated).toBe(1);
    expect(batterie?.simulationConfig?.enabled).toBe(true);
    expect(batterie?.enabled).toBe(true);
  });

  it('deduplicates fictif creation by parametreId on re-import', async () => {
    await applyMobileQrConfig(buildConfig());
    const countAfterFirst = useSensorStore.getState().sensors.filter((s) => s.isCustom).length;

    await applyMobileQrConfig(buildConfig());
    const countAfterSecond = useSensorStore.getState().sensors.filter((s) => s.isCustom).length;

    expect(countAfterSecond).toBe(countAfterFirst);
  });

  it('supports link-only QR without mappings', async () => {
    const result = await applyMobileQrConfig(VALID_LINK);

    expect(result.success).toBe(true);
    expect(result.parsed.kind).toBe('link-only');
    expect(result.catalogueMapped).toBe(0);
    expect(useAppStore.getState().sendingLink).toBe(VALID_LINK);
  });

  it('returns error for invalid QR content', async () => {
    const result = await applyMobileQrConfig('invalid-content');

    expect(result.success).toBe(false);
    expect(result.error).toBe('QR non reconnu');
    expect(mockedTestConnectivity).not.toHaveBeenCalled();
  });

  it('applies optional transmissionIntervalSeconds from payload', async () => {
    await applyMobileQrConfig(
      buildConfig({
        transmissionIntervalSeconds: 60,
      }),
    );

    expect(useAppStore.getState().transmissionIntervalSeconds).toBe(60);
  });

  it('uses CHAINE valeursPossibles for fictif simulation', async () => {
    await applyMobileQrConfig(
      buildConfig({
        capteursCatalogue: [],
        capteursFictifs: [
          {
            parametreId: 'c3d4e5f6-a7b8-9012-cdef-123456789012',
            parametreNom: 'Etat moteur',
            type: 'CHAINE',
            activer: true,
            valeursPossibles: ['En_regle', 'En_panne', 'Surchauffe'],
          },
        ],
      }),
    );

    const custom = useSensorStore.getState().sensors.find((sensor) => sensor.isCustom);
    expect(custom?.simulationConfig?.possibleValues).toEqual([
      'En_regle',
      'En_panne',
      'Surchauffe',
    ]);
  });

  it('maps UUID without activating when activer is false', async () => {
    const result = await applyMobileQrConfig(
      buildConfig({
        capteursCatalogue: [
          {
            capteurId: 'batterie',
            parametreId: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
            parametreNom: 'batterie',
            type: 'NUMERIQUE',
            activer: false,
          },
        ],
        capteursFictifs: [],
      }),
    );

    expect(result.success).toBe(true);
    expect(result.catalogueMapped).toBe(1);
    expect(result.catalogueActivated).toBe(0);
    expect(useSensorStore.getState().parameterMappings.get('batterie')).toBe(
      'b2c3d4e5-f6a7-8901-bcde-f12345678901',
    );
    expect(useSensorStore.getState().sensors.find((s) => s.id === 'batterie')?.enabled).toBe(
      false,
    );
  });
});
