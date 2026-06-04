import type { TransmissionStatus } from '@/types/common.types';

export function getTransmissionStatus(state: {
  isTransmitting: boolean;
  consecutiveErrors: number;
}): TransmissionStatus {
  if (state.isTransmitting) {
    return state.consecutiveErrors >= 3 ? 'ERREUR' : 'ACTIF';
  }
  if (state.consecutiveErrors > 0) {
    return 'ERREUR';
  }
  return 'INACTIF';
}
