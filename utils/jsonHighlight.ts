export type JsonTokenType =
  | 'key'
  | 'string'
  | 'number'
  | 'boolean'
  | 'null'
  | 'punctuation';

export interface JsonToken {
  type: JsonTokenType;
  value: string;
}

const TOKEN_PATTERN =
  /"(?:\\.|[^"\\])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|[{[\]},]/g;

export function tokenizeJson(json: string): JsonToken[] {
  const tokens: JsonToken[] = [];
  let match: RegExpExecArray | null;

  while ((match = TOKEN_PATTERN.exec(json)) !== null) {
    const raw = match[0];
    if (raw.endsWith(':')) {
      tokens.push({ type: 'key', value: raw });
      continue;
    }
    if (raw.startsWith('"')) {
      tokens.push({ type: 'string', value: raw });
      continue;
    }
    if (raw === 'true' || raw === 'false') {
      tokens.push({ type: 'boolean', value: raw });
      continue;
    }
    if (raw === 'null') {
      tokens.push({ type: 'null', value: raw });
      continue;
    }
    if (/^-?\d/.test(raw)) {
      tokens.push({ type: 'number', value: raw });
      continue;
    }
    tokens.push({ type: 'punctuation', value: raw });
  }

  return tokens;
}
