import { buildQrImportRecap, type QrImportRecapSnapshot } from '@/services/config/qrImportRecap';
import type { ApplyMobileQrConfigResult } from '@/services/config/applyMobileQrConfig';
import { MOBILE_QR_SCHEMA, MOBILE_QR_VERSION } from '@/utils/mobileQrConfigParser';

const OBJET_ID = '550e8400-e29b-41d4-a716-446655440000';
const LINK = `https://api.example.com/v1/mesures/${OBJET_ID}?apiKey=dev_test`;

function buildResult(overrides: Partial<ApplyMobileQrConfigResult> = {}): ApplyMobileQrConfigResult {
  return {
    success: true,
    parsed: {
      kind: 'config',
      raw: '{}',
      payload: {
        v: MOBILE_QR_VERSION,
        schema: MOBILE_QR_SCHEMA,
        objet: { id: OBJET_ID, nom: 'Camion 12' },
        lienEnvoi: LINK,
        capteursCatalogue: [
          {
            capteurId: 'gps_position',
            parametreId: 'param-gps',
            parametreNom: 'Position GPS',
            type: 'GEOSPATIAL',
            activer: true,
          },
          {
            capteurId: 'batterie',
            parametreId: 'param-batterie',
            parametreNom: 'Niveau batterie',
            type: 'NUMERIQUE',
            activer: true,
          },
          {
            capteurId: 'capteur_inconnu',
            parametreId: 'param-inconnu',
            parametreNom: 'Inconnu',
            type: 'NUMERIQUE',
            activer: true,
          },
        ],
        capteursFictifs: [
          {
            parametreId: 'param-humidite',
            parametreNom: 'Humidité',
            type: 'NUMERIQUE',
            unite: '%',
            activer: true,
          },
        ],
      },
    },
    catalogueMapped: 2,
    catalogueActivated: 2,
    fictifsCreated: 1,
    fictifsActivated: 1,
    skippedUnknownCatalogueIds: ['capteur_inconnu'],
    permissionBlockedSensorIds: [],
    ...overrides,
  };
}

function buildSnapshot(
  batterySimulationEnabled: boolean,
): QrImportRecapSnapshot {
  return {
    sensors: [
      {
        id: 'gps_position',
        enabled: true,
        isCustom: false,
        simulationConfig: undefined,
      },
      {
        id: 'batterie',
        enabled: true,
        isCustom: false,
        simulationConfig: batterySimulationEnabled ? { enabled: true } : { enabled: false },
      },
      {
        id: 'custom_1',
        enabled: false,
        isCustom: true,
        simulationConfig: { enabled: true },
      },
    ],
    parameterMappings: new Map([
      ['gps_position', 'param-gps'],
      ['batterie', 'param-batterie'],
      ['custom_1', 'param-humidite'],
    ]),
  };
}

describe('buildQrImportRecap', () => {
  it('separates phone-measured sensors from simulated quantities', () => {
    const recap = buildQrImportRecap(buildResult(), buildSnapshot(false));

    expect(recap).not.toBeNull();
    expect(recap?.objetNom).toBe('Camion 12');
    expect(recap?.physical.map((item) => item.parametreId)).toEqual(['param-gps', 'param-batterie']);
    expect(recap?.simulated.map((item) => item.parametreId)).toEqual(['param-humidite']);
    expect(recap?.simulated[0]?.reason).toBe('fictif');
    expect(recap?.simulated[0]?.active).toBe(false);
    // Le capteur inconnu du catalogue n'apparaît dans aucun des deux blocs.
    expect(recap?.skippedUnknownCatalogueIds).toEqual(['capteur_inconnu']);
  });

  it('moves a catalogue sensor to the simulated block when it fell back to emulation', () => {
    const recap = buildQrImportRecap(buildResult(), buildSnapshot(true));

    expect(recap?.physical.map((item) => item.parametreId)).toEqual(['param-gps']);
    expect(recap?.simulated.map((item) => item.parametreId)).toEqual([
      'param-batterie',
      'param-humidite',
    ]);
    expect(recap?.simulated[0]?.reason).toBe('capteur-indisponible');
  });

  it('returns null for a link-only QR', () => {
    const recap = buildQrImportRecap(
      buildResult({
        parsed: { kind: 'link-only', lienEnvoi: LINK, raw: LINK },
      }),
      buildSnapshot(false),
    );

    expect(recap).toBeNull();
  });
});
