import * as Battery from 'expo-battery';
import * as Network from 'expo-network';

import type { NetworkStatus } from '@/types/common.types';

/**
 * États envoyés à la plateforme. Ce sont exactement ceux que le site propose
 * (`MOBILE_APP_SENSORS`, dans device-profiles.ts) : un autre mot serait refusé.
 */
export const BATTERY_STATES = ['EN_CHARGE', 'SUR_BATTERIE', 'PLEINE', 'FAIBLE'] as const;
export type BatteryStateValue = (typeof BATTERY_STATES)[number];

/** Le téléphone ne dit pas s'il est en 3G, 4G ou 5G : on ne l'invente pas. */
export const NETWORK_TYPES = ['WIFI', 'MOBILE'] as const;
export type NetworkTypeValue = (typeof NETWORK_TYPES)[number];

/** Sous ce niveau, un téléphone débranché est signalé « batterie faible ». */
const LOW_BATTERY_LEVEL = 0.2;

/** `null` quand le téléphone ne connaît pas l'état : la mesure n'est alors pas envoyée. */
export function mapBatteryState(state: Battery.BatteryState, level?: number): BatteryStateValue | null {
  switch (state) {
    case Battery.BatteryState.CHARGING:
      return 'EN_CHARGE';
    case Battery.BatteryState.FULL:
      return 'PLEINE';
    case Battery.BatteryState.UNPLUGGED:
    case Battery.BatteryState.NOT_CHARGING:
      return level !== undefined && level >= 0 && level <= LOW_BATTERY_LEVEL ? 'FAIBLE' : 'SUR_BATTERIE';
    default:
      return null;
  }
}

export function mapNetworkType(type?: Network.NetworkStateType): NetworkTypeValue | null {
  switch (type) {
    case Network.NetworkStateType.WIFI:
      return 'WIFI';
    case Network.NetworkStateType.CELLULAR:
      return 'MOBILE';
    default:
      return null;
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

export async function readBatteryState(): Promise<BatteryStateValue | null> {
  try {
    const [state, level] = await Promise.all([Battery.getBatteryStateAsync(), Battery.getBatteryLevelAsync()]);
    return mapBatteryState(state, level);
  } catch {
    return null;
  }
}

export async function readNetworkType(): Promise<NetworkTypeValue | null> {
  try {
    const state = await Network.getNetworkStateAsync();
    return state.isConnected ? mapNetworkType(state.type) : null;
  } catch {
    return null;
  }
}

export function mapNetworkStateToStatus(state: Network.NetworkState): NetworkStatus {
  return { connected: Boolean(state.isConnected && state.isInternetReachable !== false) };
}
