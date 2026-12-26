import { tr } from '@/i18n';
import { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { CUSTOM_SENSOR_FREQUENCY_OPTIONS, SENSOR_TYPE_LABELS } from '@/constants/sensors';
import { borderRadius, colors, spacing, typography } from '@/constants/theme';
import type { CreateCustomSensorInput, SensorType } from '@/types/sensor.types';
import { DEFAULT_GEOSPATIAL_BOUNDS, getDefaultSimulationConfigForType } from '@/utils/customSensors';
import {
  hasErrors,
  validateGeospatialBounds,
  validateNumericRange,
  validateParameterId,
  validateStringValues,
} from '@/utils/validators';

interface FieldErrors {
  name?: string;
  parametreId?: string;
  min?: string;
  max?: string;
  possibleValues?: string;
  latMin?: string;
  latMax?: string;
  lngMin?: string;
  lngMax?: string;
}

interface CreateFictiveSensorModalProps {
  visible: boolean;
  onClose: () => void;
  onCreate: (input: CreateCustomSensorInput) => void;
}

const SENSOR_TYPES: SensorType[] = ['NUMERIQUE', 'GEOSPATIAL', 'CHAINE'];

export function CreateFictiveSensorModal({
  visible,
  onClose,
  onCreate,
}: CreateFictiveSensorModalProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<SensorType>('NUMERIQUE');
  const [parametreId, setParametreId] = useState('');
  const [unit, setUnit] = useState('');
  const [min, setMin] = useState('0');
  const [max, setMax] = useState('100');
  const [possibleValues, setPossibleValues] = useState('valeur_a, valeur_b');
  const [latMin, setLatMin] = useState(String(DEFAULT_GEOSPATIAL_BOUNDS.latMin));
  const [latMax, setLatMax] = useState(String(DEFAULT_GEOSPATIAL_BOUNDS.latMax));
  const [lngMin, setLngMin] = useState(String(DEFAULT_GEOSPATIAL_BOUNDS.lngMin));
  const [lngMax, setLngMax] = useState(String(DEFAULT_GEOSPATIAL_BOUNDS.lngMax));
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const defaults = useMemo(() => getDefaultSimulationConfigForType(type), [type]);

  const resetForm = () => {
    setName('');
    setType('NUMERIQUE');
    setParametreId('');
    setUnit('');
    setMin('0');
    setMax('100');
    setPossibleValues('valeur_a, valeur_b');
    setLatMin(String(DEFAULT_GEOSPATIAL_BOUNDS.latMin));
    setLatMax(String(DEFAULT_GEOSPATIAL_BOUNDS.latMax));
    setLngMin(String(DEFAULT_GEOSPATIAL_BOUNDS.lngMin));
    setLngMax(String(DEFAULT_GEOSPATIAL_BOUNDS.lngMax));
    setFieldErrors({});
  };

  const clearFieldError = (field: keyof FieldErrors) => {
    setFieldErrors((current) => {
      if (!current[field]) {
        return current;
      }
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const validate = (trimmedName: string, trimmedParamId: string): FieldErrors => {
    const errors: FieldErrors = {};

    if (!trimmedName) {
      errors.name = tr("Le nom du capteur est requis.");
    }
    if (!validateParameterId(trimmedParamId)) {
      errors.parametreId = tr("ID paramètre requis (sans espaces).");
    }

    if (type === 'NUMERIQUE') {
      const rangeErrors = validateNumericRange(min, max);
      errors.min = rangeErrors.min;
      errors.max = rangeErrors.max;
    } else if (type === 'CHAINE') {
      const values = possibleValues.split(',').map((value) => value.trim()).filter(Boolean);
      const stringError = validateStringValues(values);
      if (stringError) {
        errors.possibleValues = stringError;
      }
    } else if (type === 'GEOSPATIAL') {
      const geoErrors = validateGeospatialBounds({ latMin, latMax, lngMin, lngMax });
      errors.latMin = geoErrors.latMin;
      errors.latMax = geoErrors.latMax;
      errors.lngMin = geoErrors.lngMin;
      errors.lngMax = geoErrors.lngMax;
    }

    return errors;
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleCreate = () => {
    const trimmedName = name.trim();
    const trimmedParamId = parametreId.trim();

    const errors = validate(trimmedName, trimmedParamId);
    if (hasErrors(errors)) {
      setFieldErrors(errors);
      return;
    }

    const simulationConfig = { ...defaults, enabled: true as const };

    if (type === 'NUMERIQUE') {
      simulationConfig.min = Number(min);
      simulationConfig.max = Number(max);
    } else if (type === 'CHAINE') {
      simulationConfig.possibleValues = possibleValues
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean);
    } else if (type === 'GEOSPATIAL') {
      simulationConfig.latMin = Number(latMin);
      simulationConfig.latMax = Number(latMax);
      simulationConfig.lngMin = Number(lngMin);
      simulationConfig.lngMax = Number(lngMax);
    }

    onCreate({
      name: trimmedName,
      type,
      parametreId: trimmedParamId,
      unit: unit.trim() || undefined,
      frequencySeconds: CUSTOM_SENSOR_FREQUENCY_OPTIONS[2],
      simulationConfig,
    });
    resetForm();
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={styles.overlay}>
        <View style={styles.dialog}>
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={styles.title}>{tr("Nouveau capteur fictif")}</Text>
            <Text style={styles.subtitle}>
              {tr("Génère des données simulées et les envoie à Yowfencer via l'ID paramètre.")}
            </Text>

            <Input
              label={tr("Nom du capteur")}
              value={name}
              onChangeText={(text) => {
                setName(text);
                clearFieldError('name');
              }}
              placeholder={tr("ex. Température simulée")}
              error={fieldErrors.name}
            />
            <Input
              label={tr("ID paramètre Yowfencer")}
              value={parametreId}
              onChangeText={(text) => {
                setParametreId(text);
                clearFieldError('parametreId');
              }}
              placeholder={tr("ex. param_temp_sim")}
              autoCapitalize="none"
              autoCorrect={false}
              error={fieldErrors.parametreId}
            />

            <Text style={styles.sectionLabel}>{tr("Type de donnée")}</Text>
            <View style={styles.typeRow}>
              {SENSOR_TYPES.map((sensorType) => (
                <Pressable
                  key={sensorType}
                  onPress={() => {
                    setType(sensorType);
                    setFieldErrors((current) => ({
                      name: current.name,
                      parametreId: current.parametreId,
                    }));
                  }}
                  style={[styles.typeChip, type === sensorType && styles.typeChipActive]}
                >
                  <Text style={[styles.typeChipText, type === sensorType && styles.typeChipTextActive]}>
                    {SENSOR_TYPE_LABELS[sensorType]}
                  </Text>
                </Pressable>
              ))}
            </View>

            {type === 'NUMERIQUE' ? (
              <>
                <Input label={tr("Unité (optionnel)")} value={unit} onChangeText={setUnit} placeholder="ex. °C" />
                <View style={styles.row}>
                  <View style={styles.half}>
                    <Input
                      label={tr("Min")}
                      value={min}
                      onChangeText={(text) => {
                        setMin(text);
                        clearFieldError('min');
                        clearFieldError('max');
                      }}
                      keyboardType="numeric"
                      error={fieldErrors.min}
                    />
                  </View>
                  <View style={styles.half}>
                    <Input
                      label={tr("Max")}
                      value={max}
                      onChangeText={(text) => {
                        setMax(text);
                        clearFieldError('max');
                      }}
                      keyboardType="numeric"
                      error={fieldErrors.max}
                    />
                  </View>
                </View>
              </>
            ) : null}

            {type === 'CHAINE' ? (
              <Input
                label={tr("Valeurs possibles (virgules)")}
                value={possibleValues}
                onChangeText={(text) => {
                  setPossibleValues(text);
                  clearFieldError('possibleValues');
                }}
                placeholder={tr("actif, inactif, maintenance")}
                autoCapitalize="none"
                autoCorrect={false}
                error={fieldErrors.possibleValues}
              />
            ) : null}

            {type === 'GEOSPATIAL' ? (
              <>
                <View style={styles.row}>
                  <View style={styles.half}>
                    <Input
                      label={tr("Lat min")}
                      value={latMin}
                      onChangeText={(text) => {
                        setLatMin(text);
                        clearFieldError('latMin');
                        clearFieldError('latMax');
                      }}
                      keyboardType="decimal-pad"
                      error={fieldErrors.latMin}
                    />
                  </View>
                  <View style={styles.half}>
                    <Input
                      label={tr("Lat max")}
                      value={latMax}
                      onChangeText={(text) => {
                        setLatMax(text);
                        clearFieldError('latMax');
                      }}
                      keyboardType="decimal-pad"
                      error={fieldErrors.latMax}
                    />
                  </View>
                </View>
                <View style={styles.row}>
                  <View style={styles.half}>
                    <Input
                      label={tr("Lng min")}
                      value={lngMin}
                      onChangeText={(text) => {
                        setLngMin(text);
                        clearFieldError('lngMin');
                        clearFieldError('lngMax');
                      }}
                      keyboardType="decimal-pad"
                      error={fieldErrors.lngMin}
                    />
                  </View>
                  <View style={styles.half}>
                    <Input
                      label={tr("Lng max")}
                      value={lngMax}
                      onChangeText={(text) => {
                        setLngMax(text);
                        clearFieldError('lngMax');
                      }}
                      keyboardType="decimal-pad"
                      error={fieldErrors.lngMax}
                    />
                  </View>
                </View>
              </>
            ) : null}

            {hasErrors(fieldErrors) ? (
              <Text style={styles.error}>{tr("Corrigez les champs en rouge avant de créer le capteur.")}</Text>
            ) : null}

            <View style={styles.actions}>
              <Button title={tr("Annuler")} variant="secondary" onPress={handleClose} style={styles.actionButton} />
              <Button title={tr("Créer")} onPress={handleCreate} style={styles.actionButton} />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  dialog: {
    backgroundColor: colors.white,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '92%',
  },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing['2xl'],
    gap: spacing.sm,
  },
  title: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    color: colors.ink,
  },
  subtitle: {
    fontSize: typography.fontSize.sm,
    color: colors.inkMuted,
    marginBottom: spacing.sm,
  },
  sectionLabel: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.medium,
    color: colors.inkSecondary,
    marginTop: spacing.xs,
  },
  typeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  typeChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
  },
  typeChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryUltraLight,
  },
  typeChipText: {
    fontSize: typography.fontSize.sm,
    color: colors.inkMuted,
    fontWeight: typography.fontWeight.medium,
  },
  typeChipTextActive: {
    color: colors.primary,
    fontWeight: typography.fontWeight.semibold,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  half: {
    flex: 1,
  },
  error: {
    color: colors.error,
    fontSize: typography.fontSize.sm,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  actionButton: {
    flex: 1,
  },
});

export default CreateFictiveSensorModal;
