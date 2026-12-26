import { tr } from '@/i18n';
import { useEffect, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { borderRadius, colors, spacing, typography } from '@/constants/theme';

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
  variant?: 'default' | 'danger';
  requireWordConfirmation?: boolean;
  confirmationWord?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmText,
  cancelText,
  variant = 'default',
  requireWordConfirmation = false,
  confirmationWord = '',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const [typedWord, setTypedWord] = useState('');

  useEffect(() => {
    if (!visible) {
      setTypedWord('');
    }
  }, [visible]);

  const canConfirm =
    !requireWordConfirmation || typedWord === confirmationWord;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={styles.dialog}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          {requireWordConfirmation ? (
            <View style={styles.wordSection}>
              <Text style={styles.wordHint}>
                {tr("Pour confirmer, tapez le mot :")}{' '}
                <Text style={styles.wordValue}>{confirmationWord}</Text>
              </Text>
              <Input
                testID="word-input"
                value={typedWord}
                onChangeText={setTypedWord}
                autoCapitalize="characters"
                autoCorrect={false}
                placeholder={tr("Mot de confirmation")}
              />
            </View>
          ) : null}

          <View style={styles.actions}>
            <Button
              title={cancelText}
              variant="secondary"
              onPress={onCancel}
              style={styles.actionButton}
            />
            <Button
              testID="confirm-button"
              title={confirmText}
              variant={variant === 'danger' ? 'danger' : 'primary'}
              disabled={!canConfirm}
              onPress={onConfirm}
              style={styles.actionButton}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  dialog: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.ink,
    marginBottom: spacing.sm,
  },
  message: {
    fontSize: typography.fontSize.base,
    color: colors.inkMuted,
    lineHeight: typography.fontSize.base * typography.lineHeight.normal,
    marginBottom: spacing.md,
  },
  wordSection: {
    marginBottom: spacing.md,
  },
  wordHint: {
    fontSize: typography.fontSize.sm,
    color: colors.inkSecondary,
    marginBottom: spacing.sm,
  },
  wordValue: {
    fontFamily: typography.fontFamily.mono,
    fontWeight: typography.fontWeight.bold,
    color: colors.ink,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
  },
});

export default ConfirmDialog;
