const HTTPS_PROTOCOL = 'https:';

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function validateSendingLink(url: unknown): boolean {
  if (!isNonEmptyString(url)) {
    return false;
  }

  const trimmed = url.trim();

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== HTTPS_PROTOCOL) {
      return false;
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return false;
    }
    return parsed.pathname.length > 1 || parsed.search.length > 0;
  } catch {
    return false;
  }
}

export function validateParameterId(id: unknown): boolean {
  if (!isNonEmptyString(id)) {
    return false;
  }
  const trimmed = id.trim();
  if (trimmed.length === 0) {
    return false;
  }
  return !/\s/.test(trimmed);
}
