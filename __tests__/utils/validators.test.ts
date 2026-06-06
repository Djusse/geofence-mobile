import {
  hasErrors,
  toFiniteNumber,
  validateGeospatialBounds,
  validateNumericRange,
  validateParameterId,
  validateParameterUuid,
  validateSendingLink,
  validateStringValues,
} from '@/utils/validators';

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

  describe('validateParameterUuid', () => {
    it('accepts valid UUIDs', () => {
      expect(validateParameterUuid('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
    });

    it('rejects legacy mock IDs and invalid values', () => {
      expect(validateParameterUuid('sim_batterie')).toBe(false);
      expect(validateParameterUuid('param_temp')).toBe(false);
      expect(validateParameterUuid('')).toBe(false);
      expect(validateParameterUuid(null)).toBe(false);
    });
  });

  describe('toFiniteNumber', () => {
    it('parses numbers and numeric strings', () => {
      expect(toFiniteNumber(42)).toBe(42);
      expect(toFiniteNumber('3.5')).toBe(3.5);
      expect(toFiniteNumber('3,5')).toBe(3.5);
      expect(toFiniteNumber('-12')).toBe(-12);
    });

    it('returns null for invalid values', () => {
      expect(toFiniteNumber('')).toBeNull();
      expect(toFiniteNumber('  ')).toBeNull();
      expect(toFiniteNumber('abc')).toBeNull();
      expect(toFiniteNumber(NaN)).toBeNull();
      expect(toFiniteNumber(Infinity)).toBeNull();
      expect(toFiniteNumber(null)).toBeNull();
    });
  });

  describe('validateNumericRange', () => {
    it('accepts min strictly below max', () => {
      expect(validateNumericRange(0, 100)).toEqual({});
      expect(validateNumericRange('-5', '5')).toEqual({});
    });

    it('rejects min greater than or equal to max', () => {
      expect(validateNumericRange(100, 0).max).toBeDefined();
      expect(validateNumericRange(10, 10).max).toBeDefined();
    });

    it('flags non-numeric values', () => {
      expect(validateNumericRange('abc', 100).min).toBeDefined();
      expect(validateNumericRange(0, '').max).toBeDefined();
    });
  });

  describe('validateGeospatialBounds', () => {
    it('accepts valid bounds with min below max', () => {
      expect(
        validateGeospatialBounds({ latMin: 3.86, latMax: 3.87, lngMin: 11.51, lngMax: 11.52 }),
      ).toEqual({});
    });

    it('rejects inverted latitude bounds', () => {
      const errors = validateGeospatialBounds({
        latMin: 5,
        latMax: 1,
        lngMin: 11.51,
        lngMax: 11.52,
      });
      expect(errors.latMax).toBeDefined();
    });

    it('rejects out-of-range coordinates', () => {
      const errors = validateGeospatialBounds({
        latMin: -100,
        latMax: 100,
        lngMin: -200,
        lngMax: 200,
      });
      expect(errors.latMin).toBeDefined();
      expect(errors.latMax).toBeDefined();
      expect(errors.lngMin).toBeDefined();
      expect(errors.lngMax).toBeDefined();
    });
  });

  describe('validateStringValues', () => {
    it('accepts at least one non-empty value', () => {
      expect(validateStringValues(['actif', 'inactif'])).toBeNull();
    });

    it('rejects empty lists', () => {
      expect(validateStringValues([])).not.toBeNull();
      expect(validateStringValues(['  ', ''])).not.toBeNull();
      expect(validateStringValues(undefined)).not.toBeNull();
    });
  });

  describe('hasErrors', () => {
    it('detects presence of error messages', () => {
      expect(hasErrors({})).toBe(false);
      expect(hasErrors({ a: undefined })).toBe(false);
      expect(hasErrors({ a: 'oops' })).toBe(true);
    });
  });
});
