import { resetAppStore, useAppStore } from '@/store/appStore';

describe('appStore - consecutive error counter', () => {
  beforeEach(() => {
    resetAppStore();
  });

  it('increments consecutive errors on failure', () => {
    useAppStore.getState().recordError();
    expect(useAppStore.getState().consecutiveErrors).toBe(1);
  });

  it('resets consecutive errors on success', () => {
    const { recordError, recordSuccess } = useAppStore.getState();
    recordError();
    recordError();
    recordSuccess();
    expect(useAppStore.getState().consecutiveErrors).toBe(0);
  });

  it('increments total errors independently of consecutive counter', () => {
    const { recordError, recordSuccess } = useAppStore.getState();
    recordError();
    recordError();
    recordSuccess();
    recordError();
    expect(useAppStore.getState().totalErrors).toBe(3);
    expect(useAppStore.getState().consecutiveErrors).toBe(1);
  });

  it('tracks transmission state and wasTransmitting flag', () => {
    useAppStore.getState().startTransmission();
    expect(useAppStore.getState().isTransmitting).toBe(true);
    expect(useAppStore.getState().wasTransmitting).toBe(true);
    useAppStore.getState().stopTransmission();
    expect(useAppStore.getState().isTransmitting).toBe(false);
    expect(useAppStore.getState().wasTransmitting).toBe(false);
  });

  it('increments totalSent on success', () => {
    useAppStore.getState().recordSuccess();
    useAppStore.getState().recordSuccess();
    expect(useAppStore.getState().totalSent).toBe(2);
  });
});
