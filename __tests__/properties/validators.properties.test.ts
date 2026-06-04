import fc from 'fast-check';

import { validateParameterId, validateSendingLink } from '@/utils/validators';

function alphaToken(minLength = 1, maxLength = 12): fc.Arbitrary<string> {
  return fc
    .array(fc.constantFrom('a', 'b', 'c', 'd', '1', '_', '-'), { minLength, maxLength })
    .map((chars) => chars.join(''));
}

describe('Property: URL Validation Correctness', () => {
  it('rejects non-HTTPS strings', () => {
    fc.assert(
      fc.property(
        fc.string().filter((value) => !value.trim().startsWith('https://')),
        (value) => !validateSendingLink(value),
      ),
    );
  });

  it('accepts well-formed HTTPS URLs with path or query', () => {
    fc.assert(
      fc.property(
        fc.record({
          host: fc.domain({ minLength: 3 }),
          segment: alphaToken(1, 8),
        }),
        ({ host, segment }) => {
          const url = `https://${host}/${segment}?q=${segment}`;
          return validateSendingLink(url);
        },
      ),
    );
  });
});

describe('Property: Parameter ID Validation', () => {
  it('rejects ids containing internal whitespace', () => {
    fc.assert(
      fc.property(alphaToken(1, 6), alphaToken(1, 6), (left, right) => {
        const id = `${left} ${right}`;
        return !validateParameterId(id);
      }),
    );
  });

  it('accepts non-empty ids without whitespace', () => {
    fc.assert(
      fc.property(alphaToken(1, 20), (value) => validateParameterId(value)),
    );
  });
});
