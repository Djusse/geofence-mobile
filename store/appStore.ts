import { tr } from '@/i18n';
import { create } from 'zustand';

import {
  CONSECUTIVE_ERROR_THRESHOLD,
  DEFAULT_TRANSMISSION_INTERVAL_SECONDS,
} from '@/constants/config';
import { storageService } from '@/services/storage/storageService';
import type { NetworkStatus } from '@/types/common.types';

const DEFAULT_NETWORK_STATUS: NetworkStatus = {
  connected: false,
  type: 'AUCUNE',
  get label() { return tr("Hors ligne"); },
};

interface AppStoreState {
  sendingLink: string | null;
  /** Nom de l'objet suivi, donné par le QR. */
  objectName: string | null;
  isConfigured: boolean;
  isTransmitting: boolean;
  /** Dernière session : l'utilisateur avait la transmission active (persisté). */
  wasTransmitting: boolean;
  autoRestart: boolean;
  notificationsEnabled: boolean;
  /** Intervalle fixe entre deux envois groupés (tous paramètres actifs). */
  transmissionIntervalSeconds: number;
  /**
   * L6 — l'intervalle provient du QR de configuration du dispositif : il est
   * imposé par la plateforme et n'est plus modifiable dans l'application.
   */
  transmissionIntervalLockedByQr: boolean;
  lastSuccessAt: Date | null;
  lastErrorAt: Date | null;
  totalSent: number;
  totalErrors: number;
  consecutiveErrors: number;
  networkStatus: NetworkStatus;
  setSendingLink: (link: string) => Promise<void>;
  setObjectName: (name: string) => Promise<void>;
  setConfigured: (isConfigured: boolean) => Promise<void>;
  startTransmission: () => void;
  stopTransmission: () => void;
  recordSuccess: () => void;
  recordError: (message?: string) => void;
  setNetworkStatus: (status: NetworkStatus) => void;
  setAutoRestart: (enabled: boolean) => Promise<void>;
  setNotificationsEnabled: (enabled: boolean) => Promise<void>;
  setTransmissionIntervalSeconds: (seconds: number) => Promise<void>;
  /** Applique l'intervalle imposé par un QR et verrouille le réglage. */
  applyTransmissionIntervalFromQr: (seconds: number) => Promise<void>;
  hydrateFromStorage: () => Promise<void>;
  resetApp: () => void;
}

const INITIAL_STATE: Omit<
  AppStoreState,
  | 'setSendingLink'
  | 'setObjectName'
  | 'setConfigured'
  | 'startTransmission'
  | 'stopTransmission'
  | 'recordSuccess'
  | 'recordError'
  | 'setNetworkStatus'
  | 'setAutoRestart'
  | 'setNotificationsEnabled'
  | 'setTransmissionIntervalSeconds'
  | 'applyTransmissionIntervalFromQr'
  | 'hydrateFromStorage'
  | 'resetApp'
> = {
  sendingLink: null,
  objectName: null,
  isConfigured: false,
  isTransmitting: false,
  wasTransmitting: false,
  autoRestart: false,
  notificationsEnabled: true,
  transmissionIntervalSeconds: DEFAULT_TRANSMISSION_INTERVAL_SECONDS,
  transmissionIntervalLockedByQr: false,
  lastSuccessAt: null,
  lastErrorAt: null,
  totalSent: 0,
  totalErrors: 0,
  consecutiveErrors: 0,
  networkStatus: DEFAULT_NETWORK_STATUS,
};

async function persistPreferences(state: {
  objectName: string | null;
  isConfigured: boolean;
  autoRestart: boolean;
  notificationsEnabled: boolean;
  wasTransmitting: boolean;
  transmissionIntervalSeconds: number;
  transmissionIntervalLockedByQr: boolean;
}): Promise<void> {
  await storageService.saveAppPreferences({
    objectName: state.objectName,
    isConfigured: state.isConfigured,
    autoRestart: state.autoRestart,
    notificationsEnabled: state.notificationsEnabled,
    wasTransmitting: state.wasTransmitting,
    transmissionIntervalSeconds: state.transmissionIntervalSeconds,
    transmissionIntervalLockedByQr: state.transmissionIntervalLockedByQr,
  });
}

function snapshotPreferences(state: AppStoreState) {
  return {
    objectName: state.objectName,
    isConfigured: state.isConfigured,
    autoRestart: state.autoRestart,
    notificationsEnabled: state.notificationsEnabled,
    wasTransmitting: state.wasTransmitting,
    transmissionIntervalSeconds: state.transmissionIntervalSeconds,
    transmissionIntervalLockedByQr: state.transmissionIntervalLockedByQr,
  };
}

export const useAppStore = create<AppStoreState>((set, get) => ({
  ...INITIAL_STATE,

  setSendingLink: async (link) => {
    set({ sendingLink: link });
    await storageService.saveSendingLink(link);
  },

  setObjectName: async (objectName) => {
    set({ objectName });
    await persistPreferences(snapshotPreferences(get()));
  },

  setConfigured: async (isConfigured) => {
    set({ isConfigured });
    await persistPreferences(snapshotPreferences(get()));
  },

  startTransmission: () => {
    set({ isTransmitting: true, wasTransmitting: true });
    void persistPreferences(snapshotPreferences(get()));
  },

  stopTransmission: () => {
    set({ isTransmitting: false, wasTransmitting: false });
    void persistPreferences(snapshotPreferences(get()));
  },

  recordSuccess: () =>
    set((state) => ({
      lastSuccessAt: new Date(),
      totalSent: state.totalSent + 1,
      consecutiveErrors: 0,
    })),

  recordError: (message?: string) => {
    const previous = get();
    const consecutiveErrors = previous.consecutiveErrors + 1;

    set({
      lastErrorAt: new Date(),
      totalErrors: previous.totalErrors + 1,
      consecutiveErrors,
    });

    if (
      consecutiveErrors === CONSECUTIVE_ERROR_THRESHOLD &&
      previous.notificationsEnabled
    ) {
      void import('@/services/notifications/notificationService').then(
        ({ sendErrorNotification }) =>
          sendErrorNotification(
            message ?? tr("3 échecs consécutifs détectés. Vérifiez votre connexion."),
            new Date(),
          ),
      );
    }
  },

  setNetworkStatus: (networkStatus) => set({ networkStatus }),

  setAutoRestart: async (autoRestart) => {
    set({ autoRestart });
    await persistPreferences(snapshotPreferences(get()));
  },

  setNotificationsEnabled: async (notificationsEnabled) => {
    set({ notificationsEnabled });
    await persistPreferences(snapshotPreferences(get()));
  },

  setTransmissionIntervalSeconds: async (transmissionIntervalSeconds) => {
    // L6 : un intervalle imposé par le QR ne peut plus être changé localement.
    if (get().transmissionIntervalLockedByQr) {
      return;
    }
    set({ transmissionIntervalSeconds });
    await persistPreferences(snapshotPreferences(get()));
  },

  applyTransmissionIntervalFromQr: async (transmissionIntervalSeconds) => {
    set({ transmissionIntervalSeconds, transmissionIntervalLockedByQr: true });
    await persistPreferences(snapshotPreferences(get()));
  },

  hydrateFromStorage: async () => {
    const [link, preferences] = await Promise.all([
      storageService.getSendingLink(),
      storageService.getAppPreferences(),
    ]);

    set({
      sendingLink: link,
      objectName: preferences?.objectName ?? null,
      isConfigured: preferences?.isConfigured ?? Boolean(link),
      autoRestart: preferences?.autoRestart ?? false,
      notificationsEnabled: preferences?.notificationsEnabled ?? true,
      wasTransmitting: preferences?.wasTransmitting ?? false,
      transmissionIntervalSeconds:
        preferences?.transmissionIntervalSeconds ?? DEFAULT_TRANSMISSION_INTERVAL_SECONDS,
      transmissionIntervalLockedByQr: preferences?.transmissionIntervalLockedByQr ?? false,
    });
  },

  resetApp: () => set({ ...INITIAL_STATE, networkStatus: get().networkStatus }),
}));

export function resetAppStore(): void {
  useAppStore.setState({
    ...INITIAL_STATE,
    networkStatus: useAppStore.getState().networkStatus,
  });
}

export { DEFAULT_NETWORK_STATUS };
