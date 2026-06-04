import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import { useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { DEFAULT_FREQUENCIES, type FrequencyOption } from '@/constants/frequencies';
import { borderRadius, colors, spacing, typography } from '@/constants/theme';

interface FrequencyPickerProps {
  value: number;
  onChange: (seconds: number) => void;
  options?: FrequencyOption[];
}

function getOption(seconds: number, options: FrequencyOption[]): FrequencyOption | undefined {
  return options.find((option) => option.value === seconds);
}

function getLabel(seconds: number, options: FrequencyOption[]): string {
  return getOption(seconds, options)?.label ?? `${seconds}s`;
}

export function FrequencyPicker({
  value,
  onChange,
  options = DEFAULT_FREQUENCIES,
}: FrequencyPickerProps) {
  const [modalVisible, setModalVisible] = useState(false);

  const selectedUsage = getOption(value, options)?.usage;

  if (Platform.OS === 'ios') {
    return (
      <View>
        <View style={styles.iosContainer}>
          <Picker
            selectedValue={value}
            onValueChange={(itemValue: number) => onChange(Number(itemValue))}
            style={styles.picker}
            itemStyle={styles.pickerItem}
          >
            {options.map((option) => (
              <Picker.Item key={option.value} label={option.label} value={option.value} />
            ))}
          </Picker>
        </View>
        {selectedUsage ? <Text style={styles.usageHint}>{selectedUsage}</Text> : null}
      </View>
    );
  }

  return (
    <>
      <View>
        <Pressable
          style={styles.androidTrigger}
          onPress={() => setModalVisible(true)}
          accessibilityRole="button"
        >
          <Text style={styles.androidTriggerText}>{getLabel(value, options)}</Text>
          <Ionicons name="chevron-down" size={16} color={colors.inkMuted} />
        </Pressable>
        {selectedUsage ? <Text style={styles.usageHint}>{selectedUsage}</Text> : null}
      </View>

      <Modal visible={modalVisible} transparent animationType="fade" onRequestClose={() => setModalVisible(false)}>
        <Pressable style={styles.overlay} onPress={() => setModalVisible(false)}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Fréquence d'envoi</Text>
            <ScrollView>
              {options.map((option) => (
                <Pressable
                  key={option.value}
                  style={[styles.optionRow, option.value === value && styles.optionRowSelected]}
                  onPress={() => {
                    onChange(option.value);
                    setModalVisible(false);
                  }}
                >
                  <Text style={styles.optionLabel}>{option.label}</Text>
                  <Text style={styles.optionUsage}>{option.usage}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  iosContainer: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    backgroundColor: colors.white,
    overflow: 'hidden',
  },
  picker: {
    height: 150,
  },
  pickerItem: {
    fontSize: typography.fontSize.base,
  },
  androidTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    backgroundColor: colors.white,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 48,
  },
  androidTriggerText: {
    fontSize: typography.fontSize.base,
    color: colors.ink,
  },
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalContent: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    maxHeight: '70%',
  },
  modalTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.ink,
    marginBottom: spacing.sm,
  },
  optionRow: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  optionRowSelected: {
    backgroundColor: colors.primaryUltraLight,
  },
  optionLabel: {
    fontSize: typography.fontSize.base,
    color: colors.ink,
    fontWeight: typography.fontWeight.medium,
  },
  optionUsage: {
    fontSize: typography.fontSize.xs,
    color: colors.inkMuted,
    marginTop: 2,
  },
  usageHint: {
    marginTop: spacing.xs,
    fontSize: typography.fontSize.xs,
    color: colors.inkMuted,
    fontStyle: 'italic',
  },
});

export default FrequencyPicker;
