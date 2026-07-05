import {
  MOBILE_QR_SCHEMA,
  MOBILE_QR_VERSION,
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
});
