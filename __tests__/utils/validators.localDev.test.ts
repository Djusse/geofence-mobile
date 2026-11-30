jest.mock('@/constants/config', () => ({
  ...jest.requireActual('@/constants/config'),
  ALLOW_LOCAL_DEV_SENDING_LINK: true,
  // On teste l'acceptation brute des hôtes LAN, pas la réécriture d'origine.
  FORCE_INGEST_HOST: false,
}));

import { isCanonicalSendingLink } from '@/utils/sendingLinkParser';
import { validateSendingLink } from '@/utils/validators';

const OBJECT_ID = '550e8400-e29b-41d4-a716-446655440000';
const API_KEY = 'dev_testkey1234567890';

describe('validators — local dev links', () => {
  const canonicalPath = `/v1/mesures/${OBJECT_ID}?apiKey=${API_KEY}`;

  it.each([
    `http://localhost:8080${canonicalPath}`,
    `http://127.0.0.1:8080${canonicalPath}`,
    `http://10.0.2.2:8080${canonicalPath}`,
  ])('accepts %s when local dev flag is on', (link) => {
    expect(validateSendingLink(link)).toBe(true);
    expect(isCanonicalSendingLink(link)).toBe(true);
  });

  it('rejects http on non-local hosts', () => {
    const link = `http://api.geofence.local${canonicalPath}`;
    expect(validateSendingLink(link)).toBe(false);
  });
});
