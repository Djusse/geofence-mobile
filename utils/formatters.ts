import { intlLocale, tr } from '@/i18n';
import { RESET_CONFIRMATION_WORD_LENGTH } from '@/constants/config';
import type { GeoJSONPoint } from '@/types/api.types';
import type { SensorType } from '@/types/sensor.types';

const UPPERCASE_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function formatTimestamp(date: Date): string {
  return date.toISOString();
}

export function formatDuration(ms: number): string {
  if (ms < 1000) {
    return `${Math.round(ms)} ms`;
  }
  return `${(ms / 1000).toFixed(1)} s`;
}

export function formatRelativeTime(date: Date, now: Date = new Date()): string {
  const diffMs = now.getTime() - date.getTime();
  if (diffMs < 0) {
    return tr("À l'instant");
  }

  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 60) {
    return seconds <= 1 ? tr("À l'instant") : tr('Il y a {0} s', seconds);
  }

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return tr('Il y a {0} min', minutes);
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return tr('Il y a {0} h', hours);
  }

  const days = Math.floor(hours / 24);
  return tr('Il y a {0} j', days);
}

export function formatSensorValue(
  value: number | string | GeoJSONPoint,
  type: SensorType,
  unit?: string,
): string {
  switch (type) {
    case 'NUMERIQUE': {
      const numeric = typeof value === 'number' ? value : Number(value);
      if (Number.isNaN(numeric)) {
        return '—';
      }
      const formatted = Number.isInteger(numeric) ? String(numeric) : numeric.toFixed(1);
      return unit ? `${formatted} ${unit}` : formatted;
    }
    case 'GEOSPATIAL': {
      if (typeof value === 'object' && value !== null && value.type === 'Point') {
        const [lng, lat] = value.coordinates;
        return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
      }
      return '—';
    }
    case 'CHAINE':
      return typeof value === 'string' ? value : String(value);
    default:
      return String(value);
  }
}

export function formatLogTimestamp(date: Date): string {
  return date.toLocaleString(intlLocale(), {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function generateRandomWord(length: number = RESET_CONFIRMATION_WORD_LENGTH): string {
  let word = '';
  for (let i = 0; i < length; i += 1) {
    const index = Math.floor(Math.random() * UPPERCASE_LETTERS.length);
    word += UPPERCASE_LETTERS[index];
  }
  return word;
}

export function maskSendingLink(link: string, visibleChars: number = 4): string {
  if (link.length <= visibleChars * 2) {
    return '•'.repeat(link.length);
  }
  return `${link.slice(0, visibleChars)}${'•'.repeat(link.length - visibleChars * 2)}${link.slice(-visibleChars)}`;
}
