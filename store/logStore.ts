import { create } from 'zustand';

import { MAX_LOGS } from '@/constants/config';
import type { LogEntry, LogFilter } from '@/types/log.types';

interface LogStoreState {
  logs: LogEntry[];
  maxLogs: number;
  addLog: (entry: LogEntry) => void;
  removeLog: (id: string) => void;
  clearLogs: () => void;
  filterLogs: (filter: LogFilter) => LogEntry[];
}

export const useLogStore = create<LogStoreState>((set, get) => ({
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

  removeLog: (id) => {
    set((state) => ({
      logs: state.logs.filter((log) => log.id !== id),
    }));
  },

  filterLogs: (filter) => {
    const { logs } = get();
    if (filter === 'success') {
      return logs.filter((log) => log.status === 'success');
    }
    if (filter === 'error') {
      return logs.filter((log) => log.status === 'error');
    }
    return logs;
  },
}));

export function resetLogStore(): void {
  useLogStore.setState({ logs: [], maxLogs: MAX_LOGS });
}
