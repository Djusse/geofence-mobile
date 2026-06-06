import {
  buildLotIngestUrl,
  CANONICAL_LINK_HINT,
  isCanonicalSendingLink,
  parseSendingLink,
} from '@/utils/sendingLinkParser';

const OBJECT_ID = '550e8400-e29b-41d4-a716-446655440000';
const API_KEY = 'dev_testkey1234567890';

describe('sendingLinkParser', () => {
  it('parses canonical ingestion URL', () => {
    const link = `https://api.geofence.local/v1/mesures/${OBJECT_ID}?apiKey=${API_KEY}`;
    const parsed = parseSendingLink(link);

    expect(parsed).not.toBeNull();
    expect(parsed?.objetId).toBe(OBJECT_ID);
    expect(parsed?.apiKey).toBe(API_KEY);
    expect(parsed?.ingestUrl).toBe(link);
    expect(parsed?.pingUrl).toBe(
      `https://api.geofence.local/v1/mesures/${OBJECT_ID}/ping?apiKey=${API_KEY}`,
    );
    expect(buildLotIngestUrl(parsed!)).toBe(
      `https://api.geofence.local/v1/mesures/${OBJECT_ID}/lot?apiKey=${API_KEY}`,
    );
  });

  it('rejects legacy objetId query format', () => {
    const link = `https://api.geofence.local/v1/mesures?objetId=${OBJECT_ID}&apiKey=${API_KEY}`;
    expect(parseSendingLink(link)).toBeNull();
    expect(isCanonicalSendingLink(link)).toBe(false);
  });

  it('rejects URL without apiKey', () => {
    const link = `https://api.geofence.local/v1/mesures/${OBJECT_ID}`;
    expect(parseSendingLink(link)).toBeNull();
  });

  it('rejects non mesures path', () => {
    const link = `https://api.geofence.local/v1/objects/${OBJECT_ID}?apiKey=${API_KEY}`;
    expect(parseSendingLink(link)).toBeNull();
  });

  it('exposes canonical hint', () => {
    expect(CANONICAL_LINK_HINT).toContain('/v1/mesures/');
    expect(CANONICAL_LINK_HINT).toContain('apiKey=');
  });
});
