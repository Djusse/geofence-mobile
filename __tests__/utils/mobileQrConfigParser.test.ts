import { API_BASE_URL } from '@/constants/config';
import {
  buildDeviceKindRejectionMessage,
  isMobileQrConsumerDispositif,
  MOBILE_QR_SCHEMA,
  MOBILE_QR_VERSION,
  normalizeMobileQrDeviceKind,
  parseScannedQrContent,
  tryExtractLienEnvoiFromRaw,
} from '@/utils/mobileQrConfigParser';

const VALID_LINK =
  'https://api.example.com/v1/mesures/550e8400-e29b-41d4-a716-446655440000?apiKey=dev_test';

const VALID_CONFIG = {
  v: MOBILE_QR_VERSION,
  schema: MOBILE_QR_SCHEMA,
  generatedAt: '2026-07-04T09:00:00.000Z',
  objet: {
    id: '550e8400-e29b-41d4-a716-446655440000',
    nom: 'Mon Téléphone',
  },
  lienEnvoi: VALID_LINK,
  capteursCatalogue: [
    {
      capteurId: 'gps_position',
      parametreId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
      parametreNom: 'position',
      type: 'GEOSPATIAL',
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
};

describe('mobileQrConfigParser', () => {
  it('parses a B2B configurationMobile payload (instanciation API)', () => {
    const raw = JSON.stringify({
      v: MOBILE_QR_VERSION,
      schema: MOBILE_QR_SCHEMA,
      generatedAt: '2026-07-05T12:00:00.000Z',
      objet: {
        id: '550e8400-e29b-41d4-a716-446655440000',
        nom: 'Camion 42',
      },
      lienEnvoi: VALID_LINK,
      capteursCatalogue: [
        {
          capteurId: 'gps_position',
          parametreId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          parametreNom: 'Position',
          type: 'GEOSPATIAL',
          activer: true,
        },
      ],
      capteursFictifs: [
        {
          parametreId: 'c3d4e5f6-a7b8-9012-cdef-123456789012',
          parametreNom: 'État moteur',
          type: 'CHAINE',
          activer: true,
          valeursPossibles: ['ON', 'OFF'],
        },
      ],
    });

    const parsed = parseScannedQrContent(raw);
    expect(parsed.kind).toBe('config');
    if (parsed.kind === 'config') {
      expect(parsed.payload.capteursCatalogue[0]?.capteurId).toBe('gps_position');
      expect(parsed.payload.capteursFictifs[0]?.valeursPossibles).toEqual(['ON', 'OFF']);
    }
  });

  it('parses a valid geofence-mobile-config payload', () => {
    const raw = JSON.stringify(VALID_CONFIG);
    const parsed = parseScannedQrContent(raw);

    expect(parsed.kind).toBe('config');
    if (parsed.kind === 'config') {
      expect(parsed.payload.lienEnvoi).toBe(VALID_LINK);
      expect(parsed.payload.capteursCatalogue).toHaveLength(1);
      expect(parsed.payload.capteursFictifs).toHaveLength(1);
    }
  });

  it('falls back to link-only for canonical URLs', () => {
    const parsed = parseScannedQrContent(VALID_LINK);
    expect(parsed.kind).toBe('link-only');
    if (parsed.kind === 'link-only') {
      expect(parsed.lienEnvoi).toBe(VALID_LINK);
    }
  });

  it('decodes the compact encoding used by the offline QR fallback (L8.6)', () => {
    // Forme exacte produite par `compactMobileQrConfigPayload` côté web :
    // mêmes données, clés courtes, `generatedAt` omis.
    const compact = {
      v: MOBILE_QR_VERSION,
      c: 1,
      o: '550e8400-e29b-41d4-a716-446655440000',
      nm: 'Mon Téléphone',
      l: VALID_LINK,
      i: 120,
      d: { t: 'mobile_app', g: 'qr_code' },
      k: [
        {
          k: 'gps_position',
          p: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          n: 'position',
          t: 'GEOSPATIAL',
        },
      ],
      f: [
        {
          p: 'c3d4e5f6-a7b8-9012-cdef-123456789012',
          n: 'humidite',
          t: 'NUMERIQUE',
          u: '%',
          v: ['sec', 'humide'],
        },
      ],
    };

    const parsed = parseScannedQrContent(JSON.stringify(compact));

    expect(parsed.kind).toBe('config');
    if (parsed.kind !== 'config') {
      throw new Error('expected config variant');
    }
    // L'intervalle imposé survit à la compaction : c'est la garantie L6.
    expect(parsed.payload.transmissionIntervalSeconds).toBe(120);
    expect(parsed.payload.objet.id).toBe(compact.o);
    expect(parsed.payload.objet.nom).toBe('Mon Téléphone');
    expect(parsed.payload.lienEnvoi).toBe(VALID_LINK);
    expect(parsed.payload.dispositif?.typeAppareil).toBe('mobile_app');
    expect(parsed.payload.capteursCatalogue).toHaveLength(1);
    expect(parsed.payload.capteursCatalogue[0]?.capteurId).toBe('gps_position');
    expect(parsed.payload.capteursCatalogue[0]?.activer).toBe(true);
    expect(parsed.payload.capteursFictifs[0]?.unite).toBe('%');
    expect(parsed.payload.capteursFictifs[0]?.valeursPossibles).toEqual([
      'sec',
      'humide',
    ]);
  });

  it('restores an inactive compact entry from the `a: 0` marker (L8.6)', () => {
    const compact = {
      v: MOBILE_QR_VERSION,
      c: 1,
      o: '550e8400-e29b-41d4-a716-446655440000',
      l: VALID_LINK,
      i: 60,
      k: [
        {
          k: 'batterie',
          p: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          n: 'batterie',
          t: 'NUMERIQUE',
          a: 0,
        },
      ],
    };

    const parsed = parseScannedQrContent(JSON.stringify(compact));

    expect(parsed.kind).toBe('config');
    if (parsed.kind !== 'config') {
      throw new Error('expected config variant');
    }
    expect(parsed.payload.capteursCatalogue[0]?.activer).toBe(false);
  });

  it('still rejects a compact payload whose sending link is not canonical (L8.6)', () => {
    const compact = {
      v: MOBILE_QR_VERSION,
      c: 1,
      o: '550e8400-e29b-41d4-a716-446655440000',
      l: 'https://evil.example.com/not-a-measurement-endpoint',
      i: 60,
    };

    const parsed = parseScannedQrContent(JSON.stringify(compact));

    // La compaction ne contourne aucune validation : c'est le même chemin.
    expect(parsed.kind).toBe('invalid');
  });

  it('rejects unknown content', () => {
    const parsed = parseScannedQrContent('not-a-valid-qr');
    expect(parsed.kind).toBe('invalid');
    if (parsed.kind === 'invalid') {
      expect(parsed.reason).toBe('QR non reconnu');
    }
  });

  it('rejects JSON with wrong schema', () => {
    const parsed = parseScannedQrContent(
      JSON.stringify({ ...VALID_CONFIG, schema: 'other-schema' }),
    );
    expect(parsed.kind).toBe('invalid');
  });

  it('rejects config when lienEnvoi is not canonical', () => {
    const parsed = parseScannedQrContent(
      JSON.stringify({
        ...VALID_CONFIG,
        lienEnvoi: 'https://api.example.com/v1/mesures?objetId=550e8400-e29b-41d4-a716-446655440000',
      }),
    );
    expect(parsed.kind).toBe('invalid');
  });

  it('accepts config when objet.nom is omitted', () => {
    const { nom: _nom, ...objetSansNom } = VALID_CONFIG.objet;
    const parsed = parseScannedQrContent(
      JSON.stringify({ ...VALID_CONFIG, objet: objetSansNom }),
    );

    expect(parsed.kind).toBe('config');
    if (parsed.kind === 'config') {
      expect(parsed.payload.objet.nom).toBe(VALID_CONFIG.objet.id);
    }
  });

  it('extracts lienEnvoi from partial JSON paste', () => {
    const raw = JSON.stringify({
      ...VALID_CONFIG,
      objet: { id: VALID_CONFIG.objet.id },
    });
    expect(tryExtractLienEnvoiFromRaw(raw)).toBe(VALID_LINK);
  });

  describe('device kind (L4.3 / décision A8)', () => {
    it('parses a QR targeting the mobile app', () => {
      const parsed = parseScannedQrContent(
        JSON.stringify({
          ...VALID_CONFIG,
          dispositif: { typeAppareil: 'mobile_app', appairage: 'qr_code' },
        }),
      );

      expect(parsed.kind).toBe('config');
      if (parsed.kind === 'config') {
        expect(parsed.payload.dispositif?.typeAppareil).toBe('mobile_app');
        expect(parsed.payload.dispositif?.appairage).toBe('qr_code');
      }
    });

    it('rejects a QR targeting a hardware sensor with an explicit device kind', () => {
      const parsed = parseScannedQrContent(
        JSON.stringify({
          ...VALID_CONFIG,
          dispositif: { typeAppareil: 'hardware_sensor', appairage: 'hardware_provisioning' },
        }),
      );

      expect(parsed.kind).toBe('invalid');
      if (parsed.kind === 'invalid') {
        expect(parsed.rejectedDeviceKind).toBe('hardware_sensor');
        expect(parsed.reason).toContain('autre type d\'appareil');
      }
    });

    it('still accepts a QR without a dispositif block (backwards compatibility)', () => {
      const parsed = parseScannedQrContent(JSON.stringify(VALID_CONFIG));

      expect(parsed.kind).toBe('config');
      if (parsed.kind === 'config') {
        expect(parsed.payload.dispositif).toBeUndefined();
      }
    });

    it('normalizes aliases and defaults an absent dispositif to accepted', () => {
      expect(normalizeMobileQrDeviceKind('MOBILE APP')).toBe('mobile_app');
      expect(normalizeMobileQrDeviceKind('smartphone')).toBe('mobile_app');
      expect(normalizeMobileQrDeviceKind('Capteur Matériel')).toBe('hardware_sensor');
      expect(normalizeMobileQrDeviceKind('hardware-provisioning')).toBe('hardware_sensor');
      expect(normalizeMobileQrDeviceKind('inconnu')).toBeUndefined();
      expect(isMobileQrConsumerDispositif(undefined)).toBe(true);
      expect(isMobileQrConsumerDispositif({ typeAppareil: 'mobile_app' })).toBe(true);
      expect(isMobileQrConsumerDispositif({ typeAppareil: 'hardware_sensor' })).toBe(false);
    });

    it('builds a readable rejection message only for a rejected device kind', () => {
      const message = buildDeviceKindRejectionMessage('hardware_sensor');
      expect(message).toContain('boîtier / capteur matériel');
      expect(message).toContain('application mobile');

      expect(buildDeviceKindRejectionMessage('custom_boitier')).toContain('custom_boitier');
      expect(buildDeviceKindRejectionMessage(undefined)).toBeNull();
    });

    it('parses a token QR as config-url instead of a sending link (L8.5)', () => {
      const parsed = parseScannedQrContent('https://api.example.com/v1/config-mobile/AbC-123_x');

      expect(parsed.kind).toBe('config-url');
      if (parsed.kind === 'config-url') {
        expect(parsed.token).toBe('AbC-123_x');
        expect(parsed.url).toBe('https://api.example.com/v1/config-mobile/AbC-123_x');
      }
    });

    it('accepts a bare /v1/config-mobile/{token} path and rebases it (L8.5)', () => {
      const parsed = parseScannedQrContent('/v1/config-mobile/tok_42');

      expect(parsed.kind).toBe('config-url');
      if (parsed.kind === 'config-url') {
        expect(parsed.token).toBe('tok_42');
        expect(parsed.url).toBe(`${API_BASE_URL}/v1/config-mobile/tok_42`);
      }
    });

    it('never confuses a token QR with a canonical sending link (L8.5)', () => {
      const parsed = parseScannedQrContent(
        'https://api.example.com/v1/config-mobile/550e8400-e29b-41d4-a716-446655440000',
      );

      // Le jeton ressemble à un UUID mais le chemin n'est pas /v1/mesures :
      // il doit rester un config-url, jamais un link-only.
      expect(parsed.kind).toBe('config-url');
    });

    it('rejects a config-mobile URL with an unsafe token (L8.5)', () => {
      const parsed = parseScannedQrContent('https://api.example.com/v1/config-mobile/abc/def');

      expect(parsed.kind).toBe('invalid');
    });
  });
});
