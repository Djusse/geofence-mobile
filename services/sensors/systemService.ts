import { tr } from '@/i18n';
import * as Battery from 'expo-battery';
import * as Network from 'expo-network';

import type { NetworkStatus } from '@/types/common.types';

export type BatteryStateLabel = 'EN_CHARGE' | 'DECHARGE' | 'PLEINE' | 'INCONNUE';

export type NetworkTypeLabel =
  | 'WIFI'
  | '4G'
  | '3G'
  | '2G'
  | '5G'
  | 'ETHERNET'
  | 'AUCUNE'
  | 'INCONNUE';

export function mapBatteryState(state: Battery.BatteryState): BatteryStateLabel {
  switch (state) {
    case Battery.BatteryState.CHARGING:
      return 'EN_CHARGE';
    case Battery.BatteryState.FULL:
      return 'PLEINE';
    case Battery.BatteryState.UNPLUGGED:
    case Battery.BatteryState.NOT_CHARGING:
      return 'DECHARGE';
    case Battery.BatteryState.UNKNOWN:
    default:
      return 'INCONNUE';
  }
}

export function mapNetworkType(type?: Network.NetworkStateType): NetworkTypeLabel {
  switch (type) {
    case Network.NetworkStateType.WIFI:
      return 'WIFI';
    case Network.NetworkStateType.CELLULAR:
      return '4G';
    case Network.NetworkStateType.ETHERNET:
      return 'ETHERNET';
    case Network.NetworkStateType.NONE:
      return 'AUCUNE';
    case Network.NetworkStateType.UNKNOWN:
      return 'INCONNUE';
    default:
      return 'INCONNUE';
  }
}

export async function readBatteryLevel(): Promise<number | null> {
  try {
    const level = await Battery.getBatteryLevelAsync();
    if (level < 0) {
      return null;
    }
    return Math.round(level * 100);
  } catch {
    return null;
  }
}

export async function readBatteryState(): Promise<BatteryStateLabel | null> {
  try {
    return mapBatteryState(await Battery.getBatteryStateAsync());
  } catch {
    return null;
  }
}

export async function readNetworkType(): Promise<NetworkTypeLabel | null> {
  try {
    const state = await Network.getNetworkStateAsync();
    if (!state.isConnected) {
      return 'AUCUNE';
    }
    return mapNetworkType(state.type);
  } catch {
    return null;
  }
}

export function mapNetworkStateToStatus(state: Network.NetworkState): NetworkStatus {
  const connected = Boolean(state.isConnected && state.isInternetReachable !== false);
  const type = connected ? mapNetworkType(state.type) : 'AUCUNE';

  return {
    connected,
    type,
    label: connected ? type : tr("Hors ligne"),
  };
}

export async function getCurrentNetworkStatus(): Promise<NetworkStatus> {
  try {
    return mapNetworkStateToStatus(await Network.getNetworkStateAsync());
  } catch {
    return {
      connected: false,
      type: 'AUCUNE',
      label: tr("Hors ligne"),
    };
  }
}

export const systemService = {
  mapBatteryState,
  mapNetworkType,
  mapNetworkStateToStatus,
  getCurrentNetworkStatus,
  readBatteryLevel,
  readBatteryState,
  readNetworkType,
};

export default systemService;
