import { tr } from '@/i18n';

export interface FrequencyOption {
  label: string;
  value: number;
  usage: string;
}

export const DEFAULT_FREQUENCIES: FrequencyOption[] = [
  { get label() { return tr("5 secondes"); }, value: 5, get usage() { return tr("Temps réel critique"); } },
  { get label() { return tr("10 secondes"); }, value: 10, get usage() { return tr("Suivi fréquent"); } },
  { get label() { return tr("30 secondes"); }, value: 30, get usage() { return tr("Suivi standard"); } },
  { get label() { return tr("1 minute"); }, value: 60, get usage() { return tr("Suivi normal"); } },
  { get label() { return tr("5 minutes"); }, value: 300, get usage() { return tr("Suivi économique"); } },
  { get label() { return tr("15 minutes"); }, value: 900, get usage() { return tr("Suivi rare"); } },
  { get label() { return tr("30 minutes"); }, value: 1800, get usage() { return tr("Surveillance légère"); } },
];

/** Options pour l'intervalle d'envoi global de l'appareil (Réglages). */
export const DEVICE_TRANSMISSION_FREQUENCIES = DEFAULT_FREQUENCIES.filter((option) =>
  [5, 10, 30, 60, 300, 900].includes(option.value),
);

/**
 * Retourne les options à afficher dans le picker en s'assurant que la valeur
 * courante est toujours présente, même si elle a été imposée par QR et ne
 * figure pas dans la liste standard.
 */
export function getPickerOptions(
  baseOptions: FrequencyOption[],
  currentValue: number,
): FrequencyOption[] {
  const alreadyPresent = baseOptions.some((o) => o.value === currentValue);
  if (alreadyPresent) return baseOptions;
  return [
    ...baseOptions,
    { label: `${currentValue} s`, value: currentValue, usage: tr("Imposé par le dispositif") },
  ].sort((a, b) => a.value - b.value);
}

export function getFrequencyLabel(seconds: number): string {
  return DEFAULT_FREQUENCIES.find((option) => option.value === seconds)?.label ?? `${seconds}s`;
}
