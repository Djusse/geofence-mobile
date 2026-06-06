import { create } from 'zustand';

import { CONSECUTIVE_ERROR_THRESHOLD } from '@/constants/config';
import { storageService } from '@/services/storage/storageService';
import type { NetworkStatus } from '@/types/common.types';

const DEFAULT_NETWORK_STATUS: NetworkStatus = {
  connected: false,
  type: 'AUCUNE',
  label: 'Hors ligne',
};

interface AppStoreState {
  sendingLink: string | null;
  isConfigured: boolean;
  isTransmitting: boolean;
  /** Dernière session : l'utilisateur avait la transmission active (persisté). */
  wasTransmitting: boolean;
  autoRestart: boolean;
  notificationsEnabled: boolean;
  lastSuccessAt: Date | null;
  lastErrorAt: Date | null;
  totalSent: number;
  totalErrors: number;
  consecutiveErrors: number;
  networkStatus: NetworkStatus;
  setSendingLink: (link: string) => Promise<void>;
  setConfigured: (isConfigured: boolean) => Promise<void>;
  startTransmission: () => void;
  stopTransmission: () => void;
  recordSuccess: () => void;
  recordError: (message?: string) => void;
  setNetworkStatus: (status: NetworkStatus) => void;
  setAutoRestart: (enabled: boolean) => Promise<void>;
  setNotificationsEnabled: (enabled: boolean) => Promise<void>;
  hydrateFromStorage: () => Promise<void>;
  resetApp: () => void;
}

const INITIAL_STATE: Omit<
  AppStoreState,
  | 'setSendingLink'
  | 'setConfigured'
  | 'startTransmission'
  | 'stopTransmission'
  | 'recordSuccess'
  | 'recordError'
  | 'setNetworkStatus'
  | 'setAutoRestart'
  | 'setNotificationsEnabled'
  | 'hydrateFromStorage'
  | 'resetApp'
> = {
  sendingLink: null,
  isConfigured: false,
  isTransmitting: false,
  wasTransmitting: false,
  autoRestart: false,
  notificationsEnabled: true,
  lastSuccessAt: null,
  lastErrorAt: null,
  totalSent: 0,
  totalErrors: 0,
  consecutiveErrors: 0,
  networkStatus: DEFAULT_NETWORK_STATUS,
};

async function persistPreferences(state: {
  isConfigured: boolean;
  autoRestart: boolean;
  notificationsEnabled: boolean;
  wasTransmitting: boolean;
}): Promise<void> {
  await storageService.saveAppPreferences({
    isConfigured: state.isConfigured,
    autoRestart: state.autoRestart,
    notificationsEnabled: state.notificationsEnabled,
    wasTransmitting: state.wasTransmitting,
  });
}

export const useAppStore = create<AppStoreState>((set, get) => ({
  ...INITIAL_STATE,

  setSendingLink: async (link) => {
    set({ sendingLink: link });
    await storageService.saveSendingLink(link);
  },

  setConfigured: async (isConfigured) => {
    set({ isConfigured });
    const { autoRestart, notificationsEnabled, wasTransmitting } = get();
    await persistPreferences({ isConfigured, autoRestart, notificationsEnabled, wasTransmitting });
  },

  startTransmission: () => {
    set({ isTransmitting: true, wasTransmitting: true });
    const { isConfigured, autoRestart, notificationsEnabled } = get();
    void persistPreferences({
      isConfigured,
      autoRestart,
      notificationsEnabled,
      wasTransmitting: true,
    });
  },

  stopTransmission: () => {
    set({ isTransmitting: false, wasTransmitting: false });
    const { isConfigured, autoRestart, notificationsEnabled } = get();
    void persistPreferences({
      isConfigured,
      autoRestart,
      notificationsEnabled,
      wasTransmitting: false,
    });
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
            message ?? '3 échecs consécutifs détectés. Vérifiez votre connexion.',
            new Date(),
          ),
      );
    }
  },

  setNetworkStatus: (networkStatus) => set({ networkStatus }),

  setAutoRestart: async (autoRestart) => {
    set({ autoRestart });
    const { isConfigured, notificationsEnabled, wasTransmitting } = get();
    await persistPreferences({ isConfigured, autoRestart, notificationsEnabled, wasTransmitting });
  },

  setNotificationsEnabled: async (notificationsEnabled) => {
    set({ notificationsEnabled });
    const { isConfigured, autoRestart, wasTransmitting } = get();
    await persistPreferences({ isConfigured, autoRestart, notificationsEnabled, wasTransmitting });
  },

  hydrateFromStorage: async () => {
    const [link, preferences] = await Promise.all([
      storageService.getSendingLink(),
      storageService.getAppPreferences(),
    ]);

    set({
      sendingLink: link,
      isConfigured: preferences?.isConfigured ?? Boolean(link),
      autoRestart: preferences?.autoRestart ?? false,
      notificationsEnabled: preferences?.notificationsEnabled ?? true,
      wasTransmitting: preferences?.wasTransmitting ?? false,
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
