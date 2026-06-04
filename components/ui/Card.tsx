import { StyleSheet, View, type ViewProps } from 'react-native';

import { borderRadius, colors, shadows, spacing } from '@/constants/theme';

interface CardProps extends ViewProps {
  elevated?: boolean;
  padding?: keyof typeof spacing;
}

export function Card({
  children,
  style,
  elevated = true,
  padding = 'md',
  ...rest
}: CardProps) {
  return (
    <View
      style={[
        styles.card,
        elevated && shadows.md,
        { padding: spacing[padding] },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
});

export default Card;
