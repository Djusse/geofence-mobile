import { tr } from '@/i18n';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useEffect, useState } from 'react';
import { Modal, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { borderRadius, colors, spacing, typography } from '@/constants/theme';

interface QrLinkScannerModalProps {
  visible: boolean;
  onClose: () => void;
  onScan: (data: string) => void;
}

export function QrLinkScannerModal({ visible, onClose, onScan }: QrLinkScannerModalProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);

  useEffect(() => {
    if (!visible) {
      setScanned(false);
      return;
    }
    if (!permission?.granted) {
      void requestPermission();
    }
  }, [visible, permission?.granted, requestPermission]);

  if (Platform.OS === 'web' || !visible) {
    return null;
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <Text style={styles.title}>{tr("Scanner le QR code")}</Text>
          <Text style={styles.subtitle}>
            {tr("Pointez la caméra vers le QR code affiché sur la page Appareil Yowfencer.")}
          </Text>
        </View>

        {permission?.granted ? (
          <CameraView
            style={styles.camera}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={
              scanned
                ? undefined
                : ({ data }) => {
                    setScanned(true);
                    onScan(data.trim());
                    onClose();
                  }
            }
          />
        ) : (
          <View style={styles.permissionBox}>
            <Text style={styles.permissionText}>
              {tr("L'accès à la caméra est nécessaire pour scanner le lien d'envoi.")}
            </Text>
            <Button title={tr("Autoriser la caméra")} onPress={() => void requestPermission()} />
          </View>
        )}

        <View style={styles.footer}>
          <Button title={tr("Fermer")} variant="secondary" onPress={onClose} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  header: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  title: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    color: colors.ink,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: typography.fontSize.sm,
    color: colors.inkMuted,
    textAlign: 'center',
    lineHeight: typography.fontSize.sm * typography.lineHeight.normal,
  },
  camera: {
    flex: 1,
    marginHorizontal: spacing.lg,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  permissionBox: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  permissionText: {
    fontSize: typography.fontSize.base,
    color: colors.inkSecondary,
    textAlign: 'center',
  },
  footer: {
    padding: spacing.lg,
  },
});

export default QrLinkScannerModal;
