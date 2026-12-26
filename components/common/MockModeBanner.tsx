import { tr } from '@/i18n';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { MOCK_CONNECTIVITY_TEST } from '@/constants/config';
import { borderRadius, colors, spacing, typography } from '@/constants/theme';

export function MockModeBanner() {
  if (!MOCK_CONNECTIVITY_TEST) {
    return null;
  }

  return (
    <View style={styles.banner} accessibilityRole="text">
      <Ionicons name="flask-outline" size={16} color={colors.warning} />
      <Text style={styles.text}>
        {tr("Mode PoC — connexion et envois simulés (backend non connecté)")}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.warningLight,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.warning,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.md,
  },
  text: {
    flex: 1,
    fontSize: typography.fontSize.xs,
    color: colors.inkSecondary,
    lineHeight: typography.fontSize.xs * typography.lineHeight.normal,
  },
});

export default MockModeBanner;
