import { create } from 'zustand';

export type ToastVariant = 'success' | 'error' | 'info';

interface ToastState {
  message: string | null;
  variant: ToastVariant;
  showToast: (message: string, variant?: ToastVariant) => void;
  hideToast: () => void;
}

let hideTimeout: ReturnType<typeof setTimeout> | null = null;

export const useToastStore = create<ToastState>((set) => ({
  message: null,
  variant: 'info',

  showToast: (message, variant = 'info') => {
    if (hideTimeout) {
      clearTimeout(hideTimeout);
    }
    set({ message, variant });
    hideTimeout = setTimeout(() => {
      set({ message: null });
      hideTimeout = null;
    }, 3200);
  },

  hideToast: () => {
    if (hideTimeout) {
      clearTimeout(hideTimeout);
      hideTimeout = null;
    }
    set({ message: null });
  },
}));

export function showToast(message: string, variant: ToastVariant = 'info'): void {
  useToastStore.getState().showToast(message, variant);
}
