export interface FrequencyOption {
  label: string;
  value: number;
  usage: string;
}

export const DEFAULT_FREQUENCIES: FrequencyOption[] = [
  { label: '5 secondes', value: 5, usage: 'Temps réel critique' },
  { label: '10 secondes', value: 10, usage: 'Suivi fréquent' },
  { label: '30 secondes', value: 30, usage: 'Suivi standard' },
  { label: '1 minute', value: 60, usage: 'Suivi normal' },
  { label: '5 minutes', value: 300, usage: 'Suivi économique' },
  { label: '15 minutes', value: 900, usage: 'Suivi rare' },
  { label: '30 minutes', value: 1800, usage: 'Surveillance légère' },
];

/** Options pour l'intervalle d'envoi global de l'appareil (Réglages). */
export const DEVICE_TRANSMISSION_FREQUENCIES = DEFAULT_FREQUENCIES.filter((option) =>
  [5, 10, 30, 60, 300, 900].includes(option.value),
);

export function getFrequencyLabel(seconds: number): string {
  return DEFAULT_FREQUENCIES.find((option) => option.value === seconds)?.label ?? `${seconds}s`;
}
