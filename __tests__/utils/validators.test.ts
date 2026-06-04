import { validateParameterId, validateSendingLink } from '@/utils/validators';

describe('validators', () => {
  describe('validateSendingLink', () => {
    it('accepts valid HTTPS URLs', () => {
      expect(
        validateSendingLink('https://api.geofence.io/measures/obj_123?apiKey=dev_abc'),
      ).toBe(true);
    });

    it('rejects non-HTTPS URLs', () => {
      expect(validateSendingLink('http://api.geofence.io/measures/obj')).toBe(false);
      expect(validateSendingLink('ftp://api.geofence.io')).toBe(false);
    });

    it('rejects empty and null values', () => {
      expect(validateSendingLink('')).toBe(false);
      expect(validateSendingLink(null)).toBe(false);
    });

    it('rejects malformed URLs', () => {
      expect(validateSendingLink('not-a-url')).toBe(false);
      expect(validateSendingLink('https://')).toBe(false);
    });
  });

  describe('validateParameterId', () => {
    it('accepts valid parameter IDs', () => {
      expect(validateParameterId('param_position')).toBe(true);
      expect(validateParameterId('param_abc123')).toBe(true);
    });

    it('rejects empty or whitespace-only IDs', () => {
      expect(validateParameterId('')).toBe(false);
      expect(validateParameterId('   ')).toBe(false);
      expect(validateParameterId('param id')).toBe(false);
    });
  });
});
