/**
 * Traduction de l'application : le français sert de clé.
 *
 *   tr('Aucun capteur actif')        → « No active sensor » en anglais
 *   tr('Erreur HTTP {0}', status)    → les {n} sont remplacés par les arguments
 *
 * Chaque clé doit figurer dans `en.ts` (vérifié par `__tests__/i18n.test.ts`).
 * La langue du téléphone est utilisée tant que l'utilisateur n'en a pas choisi une.
 */
import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';

import { EN } from './en';

export type Locale = 'fr' | 'en';

const STORAGE_KEY = 'yowfencer_locale';

function deviceLocale(): Locale {
  return Intl.DateTimeFormat().resolvedOptions().locale.toLowerCase().startsWith('en') ? 'en' : 'fr';
}

let locale: Locale = deviceLocale();
const listeners = new Set<() => void>();

export function getLocale(): Locale {
  return locale;
}

/** Locale au format `Intl`, pour les dates et les nombres. */
export function intlLocale(): string {
  return locale === 'en' ? 'en-GB' : 'fr-FR';
}

function apply(next: Locale): void {
  locale = next;
  listeners.forEach((listener) => listener());
}

export async function setLocale(next: Locale): Promise<void> {
  apply(next);
  try {
    await SecureStore.setItemAsync(STORAGE_KEY, next);
  } catch {
    // La langue reste appliquée pour la session en cours.
  }
}

/** À appeler au démarrage : restaure le choix enregistré. */
export async function restoreLocale(): Promise<void> {
  try {
    const saved = await SecureStore.getItemAsync(STORAGE_KEY);
    if (saved === 'fr' || saved === 'en') apply(saved);
  } catch {
    // Pas de choix enregistré : on garde la langue du téléphone.
  }
}

export function useLocale(): Locale {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getLocale,
    getLocale,
  );
}

export function tr(french: string, ...args: unknown[]): string {
  const text = locale === 'en' ? (EN[french] ?? french) : french;
  if (args.length === 0) return text;
  return text.replace(/\{(\d+)\}/g, (_, index: string) => String(args[Number(index)] ?? ''));
}

/** Marque un texte à traduire plus tard (constante de module), sans le traduire. */
export const msg = (french: string): string => french;
