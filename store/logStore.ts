import { create } from 'zustand';

import { MAX_LOGS } from '@/constants/config';
import type { LogEntry } from '@/types/log.types';

interface LogStoreState {
  logs: LogEntry[];
  maxLogs: number;
  addLog: (entry: LogEntry) => void;
  clearLogs: () => void;
}

export const useLogStore = create<LogStoreState>((set) => ({
  logs: [],
  maxLogs: MAX_LOGS,

  addLog: (entry) => {
    set((state) => {
      const nextLogs = [...state.logs, entry];
      if (nextLogs.length <= state.maxLogs) {
        return { logs: nextLogs };
      }
      return { logs: nextLogs.slice(nextLogs.length - state.maxLogs) };
    });
  },

  clearLogs: () => set({ logs: [] }),
}));

export function resetLogStore(): void {
  useLogStore.setState({ logs: [], maxLogs: MAX_LOGS });
}
