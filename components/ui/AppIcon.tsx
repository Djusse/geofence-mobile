import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { colors } from '@/constants/theme';
import type { SensorCategory } from '@/types/sensor.types';
import type { TransmissionStatus } from '@/types/common.types';

export type IoniconName = keyof typeof Ionicons.glyphMap;

export const SENSOR_ICON_MAP: Record<string, IoniconName> = {
  location: 'location-outline',
  speedometer: 'speedometer-outline',
  'trending-up': 'trending-up-outline',
  compass: 'compass-outline',
  pulse: 'pulse',
  'battery-charging': 'battery-charging-outline',
  'battery-half': 'battery-half-outline',
  wifi: 'wifi-outline',
  cloud: 'cloud-outline',
  walk: 'walk-outline',
};

export const CATEGORY_ICON_MAP: Record<SensorCategory, IoniconName> = {
  custom: 'flask-outline',
  location: 'location-outline',
  motion: 'analytics-outline',
  system: 'battery-charging-outline',
};

export const STATUS_ICON_MAP: Record<TransmissionStatus, IoniconName> = {
  ACTIF: 'radio-button-on',
  ERREUR: 'warning-outline',
  PAUSE: 'pause-circle-outline',
  INACTIF: 'ellipse-outline',
};

export const DEFAULT_SENSOR_ICON: IoniconName = 'hardware-chip-outline';

interface AppIconProps {
  name: IoniconName;
  size?: number;
  color?: string;
  style?: ViewStyle;
}

export function AppIcon({ name, size = 20, color = colors.inkSecondary, style }: AppIconProps) {
  return (
    <View style={[styles.container, style]}>
      <Ionicons name={name} size={size} color={color} />
    </View>
  );
}

export function SensorIcon({
  icon,
  size = 20,
  color = colors.primary,
  style,
}: {
  icon: string;
  size?: number;
  color?: string;
  style?: ViewStyle;
}) {
  return (
    <AppIcon
      name={SENSOR_ICON_MAP[icon] ?? DEFAULT_SENSOR_ICON}
      size={size}
      color={color}
      style={style}
    />
  );
}

export function CategoryIcon({
  category,
  size = 18,
  color = colors.inkMuted,
  style,
}: {
  category: SensorCategory;
  size?: number;
  color?: string;
  style?: ViewStyle;
}) {
  return <AppIcon name={CATEGORY_ICON_MAP[category]} size={size} color={color} style={style} />;
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default AppIcon;
