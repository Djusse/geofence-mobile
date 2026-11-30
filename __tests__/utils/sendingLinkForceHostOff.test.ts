/**
 * `EXPO_PUBLIC_FORCE_INGEST_HOST=false` : le lien fourni est respecté tel quel.
 * Utile pour tester un APK contre un serveur LAN sans reconstruire le bundle.
 */
jest.mock('@/constants/config', () => ({
  ...jest.requireActual('@/constants/config'),
  API_BASE_URL: 'http://13.49.68.169',
  TRUSTED_HTTP_HOSTS: new Set(['13.49.68.169']),
  FORCE_INGEST_HOST: false,
  ALLOW_LOCAL_DEV_SENDING_LINK: true,
}));

import {
  normalizeSendingLinkInput,
  parseSendingLink,
  withDefaultIngestHost,
} from '@/utils/sendingLinkParser';

const OBJECT_ID = '550e8400-e29b-41d4-a716-446655440000';
const API_KEY = 'dev_testkey1234567890';
const PATH = `/v1/mesures/${OBJECT_ID}?apiKey=${API_KEY}`;

describe('sendingLinkParser — FORCE_INGEST_HOST désactivé', () => {
  it('conserve l\'origine LAN du lien', () => {
    const lanLink = `http://192.168.1.20:8080${PATH}`;
    expect(withDefaultIngestHost(lanLink)).toBe(lanLink);
    expect(normalizeSendingLinkInput(lanLink)).toBe(lanLink);
    expect(parseSendingLink(lanLink)?.ingestUrl).toBe(lanLink);
  });

  it('conserve l\'origine localhost du lien', () => {
    const localLink = `http://localhost:8080${PATH}`;
    expect(normalizeSendingLinkInput(localLink)).toBe(localLink);
  });

  it('préfixe toujours un chemin partiel avec l\'instance de référence', () => {
    expect(normalizeSendingLinkInput(PATH)).toBe(`http://13.49.68.169${PATH}`);
  });
});
