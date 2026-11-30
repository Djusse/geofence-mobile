/**
 * Normalisation du lien d'envoi : le mobile dépose toujours sur `API_BASE_URL`
 * (instance en ligne), même quand le QR/collage provient d'un autre environnement.
 */
jest.mock('@/constants/config', () => ({
  ...jest.requireActual('@/constants/config'),
  API_BASE_URL: 'http://13.49.68.169',
  TRUSTED_HTTP_HOSTS: new Set(['13.49.68.169']),
  FORCE_INGEST_HOST: true,
  ALLOW_LOCAL_DEV_SENDING_LINK: true,
}));

import {
  CANONICAL_LINK_HINT,
  DEFAULT_INGEST_PREFIX,
  INGEST_ORIGIN,
  normalizeSendingLinkInput,
  parseSendingLink,
  withDefaultIngestHost,
} from '@/utils/sendingLinkParser';

const OBJECT_ID = '550e8400-e29b-41d4-a716-446655440000';
const API_KEY = 'dev_testkey1234567890';
const PATH = `/v1/mesures/${OBJECT_ID}?apiKey=${API_KEY}`;

describe('sendingLinkParser — origine de référence', () => {
  it('expose l\'origine et le préfixe de l\'instance en ligne', () => {
    expect(INGEST_ORIGIN).toBe('http://13.49.68.169');
    expect(DEFAULT_INGEST_PREFIX).toBe('http://13.49.68.169/v1/mesures/');
    expect(CANONICAL_LINK_HINT.startsWith('http://13.49.68.169/v1/mesures/')).toBe(true);
  });

  describe('normalizeSendingLinkInput', () => {
    it('préfixe un chemin partiel collé sans origine', () => {
      expect(normalizeSendingLinkInput(PATH)).toBe(`http://13.49.68.169${PATH}`);
      expect(normalizeSendingLinkInput(PATH.slice(1))).toBe(`http://13.49.68.169${PATH}`);
    });

    it('préfixe la fin du lien saisie seule ({uuid}?apiKey=...)', () => {
      // Exactement ce que l'utilisateur colle après le préfixe prérempli.
      const tail = `${OBJECT_ID}?apiKey=${API_KEY}`;
      expect(normalizeSendingLinkInput(tail)).toBe(`http://13.49.68.169${PATH}`);
      expect(normalizeSendingLinkInput(`/${tail}`)).toBe(`http://13.49.68.169${PATH}`);
    });

    it('ne préfixe pas un identifiant seul, sans clé API', () => {
      // Incomplet : doit rester invalide plutôt que d'être accepté en silence.
      expect(normalizeSendingLinkInput(OBJECT_ID)).toBe(OBJECT_ID);
      expect(normalizeSendingLinkInput(`${OBJECT_ID}?foo=bar`)).toBe(`${OBJECT_ID}?foo=bar`);
    });

    it('laisse intact un lien déjà sur l\'instance de référence', () => {
      const link = `http://13.49.68.169${PATH}`;
      expect(normalizeSendingLinkInput(link)).toBe(link);
    });

    it('réécrit une origine LAN ou localhost issue d\'un QR', () => {
      const lanLink = `http://192.168.1.20:8080${PATH}`;
      const localLink = `http://localhost:8080${PATH}`;
      expect(normalizeSendingLinkInput(lanLink)).toBe(`http://13.49.68.169${PATH}`);
      expect(normalizeSendingLinkInput(localLink)).toBe(`http://13.49.68.169${PATH}`);
    });

    it('conserve la clé API lors de la réécriture (casse apikey incluse)', () => {
      const link = `http://192.168.1.20:8080/v1/mesures/${OBJECT_ID}?apikey=${API_KEY}`;
      const normalized = normalizeSendingLinkInput(link);
      expect(normalized).toBe(`http://13.49.68.169/v1/mesures/${OBJECT_ID}?apikey=${API_KEY}`);
    });

    it('ne touche pas aux liens https:// (production réelle)', () => {
      const httpsLink = `https://api.geofence.io${PATH}`;
      expect(normalizeSendingLinkInput(httpsLink)).toBe(httpsLink);
    });

    it('ne détourne pas une origine http:// auto-hébergée configurée', () => {
      // Le backend expose désormais son ingestionUrl réelle via
      // GEOFENCE_INGESTION_BASE_URL : on ne doit pas la réécrire vers
      // l'instance de référence.
      const selfHosted = `http://geofence.mondomaine.example:9000${PATH}`;
      expect(withDefaultIngestHost(selfHosted)).toBe(selfHosted);
      expect(normalizeSendingLinkInput(selfHosted)).toBe(selfHosted);
    });

    it('préserve une origine https:// auto-hébergée', () => {
      const selfHosted = `https://geofence.mondomaine.example:9000${PATH}`;
      expect(normalizeSendingLinkInput(selfHosted)).toBe(selfHosted);
      expect(parseSendingLink(selfHosted)?.ingestUrl).toBe(selfHosted);
    });

    it('ne touche pas aux URL hors périmètre mesures', () => {
      expect(normalizeSendingLinkInput('http://localhost:3000/dashboard')).toBe(
        'http://localhost:3000/dashboard',
      );
    });

    it('gère les entrées vides et espacées', () => {
      expect(normalizeSendingLinkInput('')).toBe('');
      expect(normalizeSendingLinkInput('   ')).toBe('');
      expect(normalizeSendingLinkInput(`  ${PATH}  `)).toBe(`http://13.49.68.169${PATH}`);
    });
  });

  describe('withDefaultIngestHost', () => {
    it('laisse passer une chaîne non analysable', () => {
      expect(withDefaultIngestHost('not-a-url')).toBe('not-a-url');
    });
  });

  describe('parseSendingLink', () => {
    it('produit un ping sur l\'instance de référence après réécriture', () => {
      const parsed = parseSendingLink(`http://192.168.1.20:8080${PATH}`);

      expect(parsed).not.toBeNull();
      expect(parsed?.ingestUrl).toBe(`http://13.49.68.169${PATH}`);
      expect(parsed?.pingUrl).toBe(
        `http://13.49.68.169/v1/mesures/${OBJECT_ID}/ping?apiKey=${API_KEY}`,
      );
    });
  });
});
