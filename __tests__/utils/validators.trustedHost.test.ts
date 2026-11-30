/**
 * Vérifie que l'instance d'ingestion de référence reste joignable en http://
 * même quand le mode « dev local » est désactivé (build de production).
 */
jest.mock('@/constants/config', () => ({
  ...jest.requireActual('@/constants/config'),
  ALLOW_LOCAL_DEV_SENDING_LINK: false,
  API_BASE_URL: 'http://13.49.68.169',
  TRUSTED_HTTP_HOSTS: new Set(['13.49.68.169']),
  FORCE_INGEST_HOST: false,
}));

import { isCanonicalSendingLink } from '@/utils/sendingLinkParser';
import { validateSendingLink } from '@/utils/validators';

const OBJECT_ID = '550e8400-e29b-41d4-a716-446655440000';
const API_KEY = 'dev_testkey1234567890';
const CANONICAL_PATH = `/v1/mesures/${OBJECT_ID}?apiKey=${API_KEY}`;

describe('validators — hôte d\'ingestion de confiance', () => {
  it('accepte l\'instance de référence en http:// sans mode dev', () => {
    const link = `http://13.49.68.169${CANONICAL_PATH}`;
    expect(validateSendingLink(link)).toBe(true);
    expect(isCanonicalSendingLink(link)).toBe(true);
  });

  it('rejette les autres IP publiques en http://', () => {
    expect(validateSendingLink(`http://203.0.113.10${CANONICAL_PATH}`)).toBe(false);
    expect(validateSendingLink(`http://api.geofence.io${CANONICAL_PATH}`)).toBe(false);
  });

  it('rejette http:// vers localhost quand le mode dev est off', () => {
    expect(validateSendingLink(`http://localhost:8080${CANONICAL_PATH}`)).toBe(false);
    expect(validateSendingLink(`http://10.0.2.2:8080${CANONICAL_PATH}`)).toBe(false);
  });

  it('continue d\'accepter https:// partout', () => {
    expect(validateSendingLink(`https://app.geofence.io${CANONICAL_PATH}`)).toBe(true);
  });
});
