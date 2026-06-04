import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Logo } from '@/components/ui/Logo';
import { borderRadius, colors, spacing, typography } from '@/constants/theme';
import { haptics } from '@/utils/haptics';

const APP_NAME = 'Geofence';
const APP_TAGLINE =
  'Transformez votre smartphone en capteur IoT et envoyez vos mesures à la plateforme Geofence.';

interface OnboardingIntroProps {
  onContinue: () => void;
}

export function OnboardingIntro({ onContinue }: OnboardingIntroProps) {
  const handleContinue = () => {
    haptics.light();
    onContinue();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Animated.View entering={FadeIn.duration(600)} style={styles.hero}>
          <LinearGradient
            colors={[colors.gradientStart, colors.gradientMid, colors.gradientEnd]}
            style={styles.logoGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Logo size={88} color={colors.white} />
          </LinearGradient>

          <Animated.Text entering={FadeInDown.delay(200).duration(500)} style={styles.appName}>
            {APP_NAME}
          </Animated.Text>

          <Animated.Text entering={FadeInDown.delay(350).duration(500)} style={styles.tagline}>
            {APP_TAGLINE}
          </Animated.Text>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(500).duration(500)} style={styles.footer}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Continuer vers la configuration"
            onPress={handleContinue}
            style={({ pressed }) => [styles.ctaPressable, pressed && styles.ctaPressed]}
          >
            <LinearGradient
              colors={[colors.gradientStart, colors.gradientMid, colors.gradientEnd]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.ctaGradient}
            >
              <Text style={styles.ctaLabel}>Continuer</Text>
              <SymbolView
                name={{ ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' }}
                size={20}
                tintColor={colors.white}
              />
            </LinearGradient>
          </Pressable>

          <Text style={styles.hint}>Configuration en quelques étapes</Text>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    justifyContent: 'space-between',
  },
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing['2xl'],
  },
  logoGradient: {
    width: 152,
    height: 152,
    borderRadius: borderRadius.xl + 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 10,
  },
  appName: {
    fontSize: typography.fontSize['4xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.ink,
    letterSpacing: -0.5,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  tagline: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.medium,
    color: colors.inkMuted,
    textAlign: 'center',
    lineHeight: typography.fontSize.lg * typography.lineHeight.relaxed,
    maxWidth: 320,
    paddingHorizontal: spacing.sm,
  },
  footer: {
    gap: spacing.md,
    alignItems: 'stretch',
  },
  ctaPressable: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  ctaPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.98 }],
  },
  ctaGradient: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  ctaLabel: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    color: colors.white,
  },
  hint: {
    fontSize: typography.fontSize.sm,
    color: colors.inkDisabled,
    textAlign: 'center',
  },
});

export default OnboardingIntro;
