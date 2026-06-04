import { tokenizeJson } from '@/utils/jsonHighlight';

describe('tokenizeJson', () => {
  it('tokenizes keys, strings, numbers and punctuation', () => {
    const json = '{\n  "name": "test",\n  "value": 42,\n  "active": true,\n  "meta": null\n}';
    const tokens = tokenizeJson(json);
    const types = tokens.map((token) => token.type);
    expect(types).toContain('key');
    expect(types).toContain('string');
    expect(types).toContain('number');
    expect(types).toContain('boolean');
    expect(types).toContain('null');
    expect(types).toContain('punctuation');
  });
});
