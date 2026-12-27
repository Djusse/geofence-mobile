import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Input } from '@/components/ui/Input';
import { spacing } from '@/constants/theme';
import { tr } from '@/i18n';
import type { SensorConfig, SimulationConfig } from '@/types/sensor.types';
import { DEFAULT_GEOSPATIAL_BOUNDS } from '@/utils/customSensors';
import {
  hasErrors,
  validateGeospatialBounds,
  validateNumericRange,
  validateStringValues,
} from '@/utils/validators';

interface SimulationEditorProps {
  sensor: SensorConfig;
  onChange: (config: SimulationConfig) => void;
}

const toNumber = (text: string) => (text.trim() === '' ? NaN : Number(text.replace(',', '.')));

/** Valeurs entre lesquelles l'application tire la mesure simulée. Enregistre dès que la saisie est valide. */
export function SimulationEditor({ sensor, onChange }: SimulationEditorProps) {
  const saved: SimulationConfig = sensor.simulationConfig ?? { enabled: true };
  const [text, setText] = useState({
    min: String(saved.min ?? 0),
    max: String(saved.max ?? 100),
    latMin: String(saved.latMin ?? DEFAULT_GEOSPATIAL_BOUNDS.latMin),
    latMax: String(saved.latMax ?? DEFAULT_GEOSPATIAL_BOUNDS.latMax),
    lngMin: String(saved.lngMin ?? DEFAULT_GEOSPATIAL_BOUNDS.lngMin),
    lngMax: String(saved.lngMax ?? DEFAULT_GEOSPATIAL_BOUNDS.lngMax),
    values: (saved.possibleValues ?? []).join(', '),
  });
  type Field = keyof typeof text;

  const read = (next: typeof text) => {
    if (sensor.type === 'NUMERIQUE') {
      const patch = { min: toNumber(next.min), max: toNumber(next.max) };
      return { patch, errors: validateNumericRange(patch.min, patch.max) as Record<string, string | undefined> };
    }
    if (sensor.type === 'GEOSPATIAL') {
      const patch = {
        latMin: toNumber(next.latMin),
        latMax: toNumber(next.latMax),
        lngMin: toNumber(next.lngMin),
        lngMax: toNumber(next.lngMax),
      };
      return { patch, errors: validateGeospatialBounds(patch) as Record<string, string | undefined> };
    }
    const possibleValues = next.values.split(',').map((value) => value.trim()).filter(Boolean);
    return {
      patch: { possibleValues },
      errors: { values: validateStringValues(possibleValues) ?? undefined } as Record<string, string | undefined>,
    };
  };

  const { errors } = read(text);

  const update = (field: Field, value: string) => {
    const next = { ...text, [field]: value };
    setText(next);
    const result = read(next);
    if (!hasErrors(result.errors)) {
      onChange({ ...saved, enabled: true, ...result.patch });
    }
  };

  const field = (name: Field, label: string) => (
    <View key={name} style={styles.cell}>
      <Input
        label={label}
        value={text[name]}
        onChangeText={(value) => update(name, value)}
        keyboardType={name === 'values' ? 'default' : 'numbers-and-punctuation'}
        autoCapitalize="none"
        autoCorrect={false}
        error={errors[name]}
      />
    </View>
  );

  if (sensor.type === 'CHAINE') {
    return field('values', tr("Valeurs possibles, séparées par des virgules"));
  }
  if (sensor.type === 'NUMERIQUE') {
    return <View style={styles.row}>{[field('min', tr("Minimum")), field('max', tr("Maximum"))]}</View>;
  }
  return (
    <View style={styles.rows}>
      <View style={styles.row}>
        {[field('latMin', tr("Latitude min.")), field('latMax', tr("Latitude max."))]}
      </View>
      <View style={styles.row}>
        {[field('lngMin', tr("Longitude min.")), field('lngMax', tr("Longitude max."))]}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  rows: {
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  cell: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
  },
});
