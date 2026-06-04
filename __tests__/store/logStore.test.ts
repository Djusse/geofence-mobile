import { MAX_LOGS } from '@/constants/config';
import type { LogEntry } from '@/types/log.types';
import { resetLogStore, useLogStore } from '@/store/logStore';

function createMockLog(overrides: Partial<LogEntry> = {}): LogEntry {
  return {
    id: `log_${Math.random().toString(36).slice(2)}`,
    timestamp: new Date(),
    status: 'success',
    httpCode: 200,
    measureCount: 1,
    duration: 100,
    ...overrides,
  };
}

describe('logStore', () => {
  beforeEach(() => {
    resetLogStore();
  });

  it('adds a log entry', () => {
    useLogStore.getState().addLog(createMockLog({ status: 'success' }));
    expect(useLogStore.getState().logs).toHaveLength(1);
  });

  it('does not exceed maxLogs', () => {
    const { addLog } = useLogStore.getState();
    for (let i = 0; i < 150; i += 1) {
      addLog(createMockLog({ status: 'success' }));
    }
    expect(useLogStore.getState().logs).toHaveLength(MAX_LOGS);
  });

  it('discards oldest entries first', () => {
    const { addLog } = useLogStore.getState();
    addLog(createMockLog({ id: 'first', status: 'success' }));
    for (let i = 0; i < 100; i += 1) {
      addLog(createMockLog({ status: 'success' }));
    }
    const ids = useLogStore.getState().logs.map((log) => log.id);
    expect(ids).not.toContain('first');
  });

  it('filters by success', () => {
    const { addLog, filterLogs } = useLogStore.getState();
    addLog(createMockLog({ status: 'success' }));
    addLog(createMockLog({ status: 'error' }));
    expect(filterLogs('success')).toHaveLength(1);
    expect(filterLogs('error')).toHaveLength(1);
    expect(filterLogs('all')).toHaveLength(2);
  });

  it('clears all logs', () => {
    useLogStore.getState().addLog(createMockLog());
    useLogStore.getState().clearLogs();
    expect(useLogStore.getState().logs).toHaveLength(0);
  });

  it('removes a single log by id', () => {
    useLogStore.getState().addLog(createMockLog({ id: 'keep' }));
    useLogStore.getState().addLog(createMockLog({ id: 'remove-me' }));
    useLogStore.getState().removeLog('remove-me');
    const ids = useLogStore.getState().logs.map((log) => log.id);
    expect(ids).toEqual(['keep']);
  });
});
