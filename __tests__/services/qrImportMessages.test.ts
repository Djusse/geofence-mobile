import { buildQrImportSummaryMessage } from '@/services/config/qrImportMessages';
import { MOBILE_QR_SCHEMA, MOBILE_QR_VERSION } from '@/utils/mobileQrConfigParser';

describe('qrImportMessages', () => {
  it('builds a summary for catalogue and fictif imports', () => {
    const message = buildQrImportSummaryMessage({
      success: true,
      parsed: {
        kind: 'config',
        raw: '{}',
        payload: {
          v: MOBILE_QR_VERSION,
          schema: MOBILE_QR_SCHEMA,
          objet: { id: 'obj', nom: 'Obj' },
          lienEnvoi: 'https://example.com/v1/mesures/obj?apiKey=k',
          capteursCatalogue: [],
          capteursFictifs: [],
        },
      },
      catalogueMapped: 2,
      catalogueActivated: 1,
      fictifsCreated: 1,
      fictifsActivated: 1,
      skippedUnknownCatalogueIds: [],
      permissionBlockedSensorIds: [],
    });

    expect(message).toBe('Configuration importée : 2 capteurs catalogue, 1 capteur fictif');
  });
});
