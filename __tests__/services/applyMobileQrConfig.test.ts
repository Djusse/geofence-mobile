import { applyMobileQrConfig } from '@/services/config/applyMobileQrConfig';
import { fetchMobileConfig } from '@/services/config/fetchMobileConfig';
import { testConnectivity } from '@/services/api/geofence';
import { resetSensorStore, useSensorStore } from '@/store/sensorStore';
import { useAppStore } from '@/store/appStore';
import { MOBILE_QR_SCHEMA, MOBILE_QR_VERSION } from '@/utils/mobileQrConfigParser';

jest.mock('@/services/api/geofence', () => ({
  testConnectivity: jest.fn(),
}));

jest.mock('@/services/config/fetchMobileConfig', () => ({
  fetchMobileConfig: jest.fn(),
}));

jest.mock('@/services/permissions/sensorPermissionRequests', () => ({
  requestPermissionForSensor: jest.fn().mockResolvedValue(true),
  hasSensorPermissionGranted: jest.fn().mockResolvedValue(true),
}));

const mockedTestConnectivity = testConnectivity as jest.MockedFunction<typeof testConnectivity>;
const mockedFetchMobileConfig = fetchMobileConfig as jest.MockedFunction<typeof fetchMobileConfig>;

const TOKEN_QR_URL = 'https://api.example.com/v1/config-mobile/jet_abc123';

/** Payload tel que le serveur le reconstruit pour un QR « jeton » (L8.2). */
function buildResolvedPayload(overrides: Record<string, unknown> = {}) {
  return JSON.parse(buildConfig({ transmissionIntervalSeconds: 120, ...overrides }));
}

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
    useAppStore.setState({
      sendingLink: null,
      isConfigured: false,
      transmissionIntervalLockedByQr: false,
    });
    mockedTestConnectivity.mockReset();
    mockedTestConnectivity.mockResolvedValue({
      success: true,
      httpCode: 200,
      duration: 12,
    });
    mockedFetchMobileConfig.mockReset();
  });

  it('maps catalogue sensors, creates fictifs, sets link and tests connectivity', async () => {
    const result = await applyMobileQrConfig(buildConfig());

    expect(result.success).toBe(true);
    expect(useSensorStore.getState().sensors.find((sensor) => sensor.id === 'batterie')?.label).toBe('batterie');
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

  it('replaces the previous object when another QR is scanned', async () => {
    await applyMobileQrConfig(buildConfig());
    useSensorStore.getState().updateValue('batterie', 80);

    await applyMobileQrConfig(
      buildConfig({
        objet: { id: '650e8400-e29b-41d4-a716-446655440000', nom: 'Autre objet' },
        capteursCatalogue: [
          {
            capteurId: 'reseau_type',
            parametreId: 'd4e5f6a7-b8c9-4012-8def-123456789012',
            parametreNom: 'reseau',
            type: 'CHAINE',
            activer: true,
          },
        ],
        capteursFictifs: [],
      }),
    );

    const { sensors, parameterMappings, activeSensorIds, values } = useSensorStore.getState();
    expect(useAppStore.getState().objectName).toBe('Autre objet');
    expect([...parameterMappings.keys()]).toEqual(['reseau_type']);
    expect(activeSensorIds).toEqual(['reseau_type']);
    expect(sensors.some((sensor) => sensor.isCustom)).toBe(false);
    expect(values.has('batterie')).toBe(false);
  });

  it('keeps the simulated range when the same QR is scanned again', async () => {
    await applyMobileQrConfig(buildConfig());
    const custom = useSensorStore.getState().sensors.find((sensor) => sensor.isCustom);
    useSensorStore.getState().setSimulationConfig(custom!.id, { enabled: true, min: 20, max: 30 });

    await applyMobileQrConfig(buildConfig());

    const customs = useSensorStore.getState().sensors.filter((sensor) => sensor.isCustom);
    expect(customs).toHaveLength(1);
    expect(customs[0].simulationConfig).toMatchObject({ min: 20, max: 30 });
  });

  it('simulates around the alert limits, and follows them when they change', async () => {
    const withLimits = (limites?: { min?: number; max?: number }) =>
      buildConfig({
        capteursCatalogue: [],
        capteursFictifs: [
          { parametreId: '7c9e6679-7425-40de-944b-e07fc1f90ae7', parametreNom: 'Pression', type: 'NUMERIQUE', activer: true, limites },
        ],
      });
    const simulation = () =>
      useSensorStore.getState().sensors.find((sensor) => sensor.isCustom)!.simulationConfig;

    await applyMobileQrConfig(withLimits({ min: 200, max: 800 }));
    expect(simulation()).toMatchObject({ enabled: true, min: 140, max: 860 });

    useSensorStore.getState().setSimulationConfig(
      useSensorStore.getState().sensors.find((sensor) => sensor.isCustom)!.id,
      { ...simulation()!, min: 300, max: 400 },
    );
    await applyMobileQrConfig(withLimits({ min: 200, max: 800 }));
    expect(simulation()).toMatchObject({ min: 300, max: 400 });

    await applyMobileQrConfig(withLimits({ min: 2, max: 8 }));
    expect(simulation()).toMatchObject({ min: 1.4, max: 8.6 });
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

  it('applies a QR as emitted by MobileQrConfigBuilder (dispositif mobile_app)', async () => {
    // Charge utile calquée sur MobileQrConfigBuilder.build : le bloc `dispositif`
    // y est désormais toujours présent, avec appairage qr_code.
    const result = await applyMobileQrConfig(
      buildConfig({
        dispositif: { typeAppareil: 'mobile_app', appairage: 'qr_code' },
      }),
    );

    expect(result.success).toBe(true);
    expect(result.parsed.kind).toBe('config');
    expect(result.catalogueMapped).toBe(1);
    expect(result.fictifsCreated).toBe(1);
    expect(mockedTestConnectivity).toHaveBeenCalledTimes(1);
  });

  it('rejects a hardware_sensor QR without touching sensors or the sending link (L4.3)', async () => {
    const before = useSensorStore.getState().sensors.map((sensor) => sensor.id);
    const result = await applyMobileQrConfig(
      buildConfig({
        dispositif: { typeAppareil: 'hardware_sensor', appairage: 'hardware_provisioning' },
      }),
    );

    expect(result.success).toBe(false);
    expect(result.parsed.kind).toBe('invalid');
    if (result.parsed.kind === 'invalid') {
      expect(result.parsed.rejectedDeviceKind).toBe('hardware_sensor');
    }
    // Aucun effet de bord : ni capteur configuré, ni lien d'envoi écrasé.
    expect(useSensorStore.getState().sensors.map((sensor) => sensor.id)).toEqual(before);
    expect(result.catalogueMapped).toBe(0);
    expect(result.fictifsCreated).toBe(0);
    expect(useAppStore.getState().sendingLink).toBeNull();
    expect(mockedTestConnectivity).not.toHaveBeenCalled();
  });

  it('applies the QR-imposed transmissionIntervalSeconds and locks it (L6)', async () => {
    await applyMobileQrConfig(
      buildConfig({
        transmissionIntervalSeconds: 60,
      }),
    );

    expect(useAppStore.getState().transmissionIntervalSeconds).toBe(60);
    expect(useAppStore.getState().transmissionIntervalLockedByQr).toBe(true);
  });

  it('ignores a local interval change once the QR imposed it (L6)', async () => {
    await applyMobileQrConfig(
      buildConfig({
        transmissionIntervalSeconds: 60,
      }),
    );

    await useAppStore.getState().setTransmissionIntervalSeconds(900);

    expect(useAppStore.getState().transmissionIntervalSeconds).toBe(60);
    expect(useAppStore.getState().transmissionIntervalLockedByQr).toBe(true);
  });

  it('lets a later QR override an already locked interval (L6)', async () => {
    await applyMobileQrConfig(buildConfig({ transmissionIntervalSeconds: 60 }));
    await applyMobileQrConfig(buildConfig({ transmissionIntervalSeconds: 300 }));

    expect(useAppStore.getState().transmissionIntervalSeconds).toBe(300);
    expect(useAppStore.getState().transmissionIntervalLockedByQr).toBe(true);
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

  describe('token QR (L8.5)', () => {
    /** Rend le résultat `config` : la variante `config-url` a été résolue en ligne. */
    function mockResolved(overrides: Record<string, unknown> = {}) {
      mockedFetchMobileConfig.mockResolvedValue({
        success: true,
        payload: buildResolvedPayload(overrides),
        expireLe: '2026-12-31T23:59:59Z',
      });
    }

    it('resolves the token URL and applies the payload through the inline path', async () => {
      mockResolved();

      const result = await applyMobileQrConfig(TOKEN_QR_URL);

      expect(mockedFetchMobileConfig).toHaveBeenCalledWith(TOKEN_QR_URL);
      expect(result.success).toBe(true);
      // Le résultat est normalisé en `config` : les écrans n'ont qu'un seul cas à traiter.
      expect(result.parsed.kind).toBe('config');
      expect(result.catalogueMapped).toBe(1);
      expect(result.fictifsCreated).toBe(1);
      expect(useAppStore.getState().sendingLink).toBe(VALID_LINK);
      expect(mockedTestConnectivity).toHaveBeenCalledWith(VALID_LINK);
    });

    it('locks the interval resolved from the token like an inline QR (L6 + L8.5)', async () => {
      mockResolved({ transmissionIntervalSeconds: 120 });

      await applyMobileQrConfig(TOKEN_QR_URL);

      expect(useAppStore.getState().transmissionIntervalSeconds).toBe(120);
      expect(useAppStore.getState().transmissionIntervalLockedByQr).toBe(true);

      // Le verrou reste effectif après une tentative de changement local.
      await useAppStore.getState().setTransmissionIntervalSeconds(900);
      expect(useAppStore.getState().transmissionIntervalSeconds).toBe(120);
    });

    it('surfaces an expired or revoked token without touching the stores', async () => {
      mockedFetchMobileConfig.mockResolvedValue({
        success: false,
        error: 'Ce QR code a expiré ou a été révoqué. Générez un nouveau QR code depuis la page Appareil de la plateforme.',
        httpStatus: 410,
      });

      const result = await applyMobileQrConfig(TOKEN_QR_URL);

      expect(result.success).toBe(false);
      expect(result.error).toContain('expiré ou a été révoqué');
      // Aucune écriture partielle : le lien en place ne doit pas être écrasé.
      expect(useAppStore.getState().sendingLink).toBeNull();
      expect(useSensorStore.getState().parameterMappings.size).toBe(0);
      expect(mockedTestConnectivity).not.toHaveBeenCalled();
    });

    it('rejects a token minted for a hardware sensor', async () => {
      mockedFetchMobileConfig.mockResolvedValue({
        success: false,
        error: 'QR non applicable : ce code est destiné à un hardware_sensor.',
        rejectedDeviceKind: 'hardware_sensor',
      });

      const result = await applyMobileQrConfig(TOKEN_QR_URL);

      expect(result.success).toBe(false);
      // Requalifié en `invalid` pour que les écrans affichent le message A8.
      expect(result.parsed.kind).toBe('invalid');
      if (result.parsed.kind === 'invalid') {
        expect(result.parsed.rejectedDeviceKind).toBe('hardware_sensor');
      }
      expect(useAppStore.getState().sendingLink).toBeNull();
    });

    it('never treats the token URL as a sending link', async () => {
      mockResolved();

      const result = await applyMobileQrConfig(TOKEN_QR_URL);

      expect(result.parsed.kind).not.toBe('link-only');
      // Le lien appliqué vient du payload résolu, jamais du QR lui-même.
      expect(useAppStore.getState().sendingLink).not.toContain('/config-mobile/');
    });
  });
});
