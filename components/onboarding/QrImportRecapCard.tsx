import { tr } from '@/i18n';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { SimulatedBadge } from '@/components/common/SimulatedBadge';
import { AppIcon } from '@/components/ui/AppIcon';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { SENSOR_TYPE_LABELS } from '@/constants/sensors';
import { borderRadius, colors, spacing, typography } from '@/constants/theme';
import {
  countRecapParameters,
  type QrImportRecap,
  type QrImportRecapItem,
} from '@/services/config/qrImportRecap';

interface QrImportRecapCardProps {
  recap: QrImportRecap;
}

function RecapRow({ item, simulated }: { item: QrImportRecapItem; simulated: boolean }) {
  return (
    <View style={styles.row}>
      <AppIcon
        name={simulated ? 'flask-outline' : 'hardware-chip-outline'}
        size={16}
        color={simulated ? colors.error : colors.primary}
      />
      <View style={styles.rowText}>
        <Text style={styles.rowName} numberOfLines={1}>
          {item.parametreNom}
        </Text>
        <Text style={styles.rowMeta}>
          {SENSOR_TYPE_LABELS[item.type]}
          {item.reason === 'capteur-indisponible' ? tr(" — capteur indisponible") : ''}
        </Text>
      </View>
      <Badge
        label={item.active ? tr('Actif') : tr('Inactif')}
        variant={item.active ? 'success' : 'neutral'}
      />
    </View>
  );
}

/**
 * Récapitulatif visuel affiché juste après le scan d'un QR de configuration (L4.2).
 *
 * Deux blocs nettement distincts : les capteurs du téléphone (bleu nuit) et les
 * grandeurs simulées (rouge + badge « Simulé »), pour que l'utilisateur voie
 * immédiatement quelles mesures proviennent réellement de son appareil.
 */
export function QrImportRecapCard({ recap }: QrImportRecapCardProps) {
  const total = countRecapParameters(recap);

  return (
    <Card padding="md" style={styles.card} accessibilityRole="summary">
      <View style={styles.header}>
        <AppIcon name="list-outline" size={18} color={colors.primary} />
        <Text style={styles.title}>{tr("Récapitulatif de l'import")}</Text>
      </View>
      <Text style={styles.subtitle}>
        {recap.objetNom} — {total > 1 ? tr('{0} paramètres', total) : tr('{0} paramètre', total)}
      </Text>

      {recap.physical.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {tr("MESURÉS PAR LE TÉLÉPHONE (")}{recap.physical.length})
          </Text>
          {recap.physical.map((item) => (
            <RecapRow key={item.parametreId} item={item} simulated={false} />
          ))}
        </View>
      ) : null}

      {recap.simulated.length > 0 ? (
        <View style={[styles.section, styles.sectionSimulated]}>
          <View style={styles.sectionHead}>
            <Text style={[styles.sectionTitle, styles.sectionTitleSimulated]}>
              {tr("GRANDEURS SIMULÉES (")}{recap.simulated.length})
            </Text>
            <SimulatedBadge />
          </View>
          {recap.simulated.map((item) => (
            <RecapRow key={item.parametreId} item={item} simulated />
          ))}
          <Text style={styles.simulatedNote}>
            {tr("Ces valeurs sont générées par l'application, pas par un capteur physique du téléphone.")}
          </Text>
        </View>
      ) : null}

      {recap.skippedUnknownCatalogueIds.length > 0 ? (
        <View style={styles.warningRow}>
          <Ionicons name="warning-outline" size={16} color={colors.warning} />
          <Text style={styles.warningText}>
            {recap.skippedUnknownCatalogueIds.length > 1
              ? tr('Capteurs du catalogue ignorés : {0}', recap.skippedUnknownCatalogueIds.join(', '))
              : tr('Capteur du catalogue ignoré : {0}', recap.skippedUnknownCatalogueIds.join(', '))}
          </Text>
        </View>
      ) : null}

      {recap.permissionBlockedSensorIds.length > 0 ? (
        <View style={styles.warningRow}>
          <Ionicons name="lock-closed-outline" size={16} color={colors.warning} />
          <Text style={styles.warningText}>
            {tr("Permission manquante : ")}{recap.permissionBlockedSensorIds.join(', ')}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.ink,
  },
  subtitle: {
    fontSize: typography.fontSize.xs,
    color: colors.inkMuted,
  },
  section: {
    marginTop: spacing.sm,
    gap: spacing.xs,
  },
  sectionSimulated: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.errorLight,
    backgroundColor: colors.errorLight,
    padding: spacing.sm,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.inkMuted,
    letterSpacing: 0.6,
  },
  sectionTitleSimulated: {
    color: colors.error,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  rowText: {
    flex: 1,
  },
  rowName: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.medium,
    color: colors.ink,
  },
  rowMeta: {
    fontSize: typography.fontSize.xs,
    color: colors.inkMuted,
  },
  simulatedNote: {
    marginTop: spacing.xs,
    fontSize: typography.fontSize.xs,
    fontStyle: 'italic',
    color: colors.error,
  },
  warningRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  warningText: {
    flex: 1,
    fontSize: typography.fontSize.xs,
    color: colors.warning,
  },
});

export default QrImportRecapCard;
