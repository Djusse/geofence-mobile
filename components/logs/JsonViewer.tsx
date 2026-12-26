import { tr } from '@/i18n';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { borderRadius, colors, spacing, typography } from '@/constants/theme';
import { showToast } from '@/store/toastStore';
import { tokenizeJson, type JsonTokenType } from '@/utils/jsonHighlight';

interface JsonViewerProps {
  data: unknown;
}

function getTokenColor(type: JsonTokenType): string {
  switch (type) {
    case 'key':
      return colors.primaryDark;
    case 'string':
      return colors.success;
    case 'number':
      return colors.warning;
    case 'boolean':
      return colors.pause;
    case 'null':
      return colors.inkDisabled;
    default:
      return colors.inkMuted;
  }
}

export function JsonViewer({ data }: JsonViewerProps) {
  const json = JSON.stringify(data, null, 2);
  const tokens = tokenizeJson(json);

  const handleCopy = async () => {
    await Clipboard.setStringAsync(json);
    showToast(tr("Payload copié dans le presse-papiers"), 'success');
  };

  return (
    <View style={styles.container}>
      <View style={styles.toolbar}>
        <Text style={styles.title}>{tr("Payload JSON")}</Text>
        <Pressable
          onPress={() => void handleCopy()}
          style={styles.copyButton}
          accessibilityRole="button"
          accessibilityLabel={tr("Copier le payload JSON")}
        >
          <Ionicons name="copy-outline" size={16} color={colors.primary} />
          <Text style={styles.copyLabel}>{tr("Copier")}</Text>
        </Pressable>
      </View>
      <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false}>
        <ScrollView nestedScrollEnabled style={styles.scrollVertical}>
          <Text style={styles.jsonLine} accessibilityLabel={tr("Payload JSON")}>
            {tokens.map((token, index) => (
              <Text key={`${index}-${token.value.slice(0, 8)}`} style={{ color: getTokenColor(token.type) }}>
                {token.value}
              </Text>
            ))}
          </Text>
        </ScrollView>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  title: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
    color: colors.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 44,
    paddingHorizontal: spacing.sm,
    justifyContent: 'center',
  },
  copyLabel: {
    fontSize: typography.fontSize.xs,
    color: colors.primary,
    fontWeight: typography.fontWeight.semibold,
  },
  scrollVertical: {
    maxHeight: 220,
  },
  jsonLine: {
    fontSize: typography.fontSize.xs,
    fontFamily: typography.fontFamily.mono,
    lineHeight: typography.fontSize.xs * typography.lineHeight.relaxed,
    color: colors.inkSecondary,
  },
});

export default JsonViewer;
