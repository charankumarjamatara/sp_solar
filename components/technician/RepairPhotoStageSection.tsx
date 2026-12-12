import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { StagedRepairPhoto } from '../../types/technician';
import { TicketImage } from '../../types/ticket';
import { imageService } from '../../services/media/imageService';
import { colors } from '../../constants/colors';
import { borderRadius, spacing } from '../../constants/theme';

export interface RepairPhotoStageSectionProps {
  stage: 'BEFORE_REPAIR' | 'AFTER_REPAIR';
  savedImages: TicketImage[];
  stagedPhotos: StagedRepairPhoto[];
  onAddPhotos: (photos: StagedRepairPhoto[]) => void;
  onRemoveStagedPhoto: (photoId: string) => void;
  onReplaceStagedPhoto: (photoId: string, replacementUri: string) => void;
  disabled?: boolean;
}

export const RepairPhotoStageSection: React.FC<RepairPhotoStageSectionProps> = ({
  stage,
  savedImages,
  stagedPhotos,
  onAddPhotos,
  onRemoveStagedPhoto,
  onReplaceStagedPhoto,
  disabled = false,
}) => {
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [previewUri, setPreviewUri] = useState<string | null>(null);

  const isBefore = stage === 'BEFORE_REPAIR';
  const stageTitle = isBefore ? 'BEFORE REPAIR' : 'AFTER REPAIR';
  const badgeColor = isBefore ? colors.navy[800] : colors.gold[600];

  const handleCapturePhoto = async () => {
    setErrorMsg(null);
    setIsBusy(true);
    try {
      const captured = await imageService.takePhotoWithCamera();
      if (captured) {
        const validation = imageService.validateImage(captured);
        if (!validation.isValid) {
          setErrorMsg(validation.error || 'Invalid photo');
          return;
        }
        onAddPhotos([
          {
            id: `staged_${stage}_${Date.now()}`,
            uri: captured.uri,
            stage,
            caption: isBefore
              ? 'Pre-repair site condition'
              : 'Post-repair verification',
          },
        ]);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to capture photo');
    } finally {
      setIsBusy(false);
    }
  };

  const handlePickGallery = async () => {
    setErrorMsg(null);
    setIsBusy(true);
    try {
      const picked = await imageService.pickImagesFromGallery({
        allowsMultipleSelection: true,
        maxSelection: 4,
      });
      if (picked.length > 0) {
        const valid: StagedRepairPhoto[] = [];
        picked.forEach((img, idx) => {
          const validation = imageService.validateImage(img);
          if (validation.isValid) {
            valid.push({
              id: `staged_${stage}_${Date.now()}_${idx}`,
              uri: img.uri,
              stage,
              caption: isBefore
                ? 'Pre-repair site condition'
                : 'Post-repair verification',
            });
          }
        });
        if (valid.length > 0) {
          onAddPhotos(valid);
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to select image');
    } finally {
      setIsBusy(false);
    }
  };

  const handleReplace = (photoId: string) => {
    Alert.alert('Replace Photo', 'Choose replacement source:', [
      {
        text: 'Take New Photo',
        onPress: async () => {
          try {
            const captured = await imageService.takePhotoWithCamera();
            if (captured) onReplaceStagedPhoto(photoId, captured.uri);
          } catch (err) {
            setErrorMsg(
              err instanceof Error ? err.message : 'Unable to capture photo'
            );
          }
        },
      },
      {
        text: 'Choose from Gallery',
        onPress: async () => {
          try {
            const picked = await imageService.pickImagesFromGallery({
              allowsMultipleSelection: false,
              maxSelection: 1,
            });
            if (picked[0]) onReplaceStagedPhoto(photoId, picked[0].uri);
          } catch (err) {
            setErrorMsg(
              err instanceof Error ? err.message : 'Unable to pick photo'
            );
          }
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const totalCount = savedImages.length + stagedPhotos.length;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={[styles.stageBadge, { backgroundColor: badgeColor }]}>
          <Text style={styles.stageBadgeText}>{stageTitle}</Text>
        </View>
        <Text style={styles.countText}>{totalCount} attached</Text>
      </View>

      {!disabled ? (
        <View style={styles.actionButtonsRow}>
          <TouchableOpacity
            style={styles.captureBtn}
            onPress={handleCapturePhoto}
            disabled={isBusy}
            activeOpacity={0.75}
            accessibilityRole="button"
          >
            <Ionicons name="camera-outline" size={16} color={colors.navy[800]} />
            <Text style={styles.captureBtnText}>Camera</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.captureBtn}
            onPress={handlePickGallery}
            disabled={isBusy}
            activeOpacity={0.75}
            accessibilityRole="button"
          >
            <Ionicons name="images-outline" size={16} color={colors.navy[800]} />
            <Text style={styles.captureBtnText}>Gallery</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

      {totalCount > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.photosRow}
        >
          {savedImages.map((img) => (
            <TouchableOpacity
              key={img.id}
              style={styles.photoCard}
              onPress={() => setPreviewUri(img.url)}
              activeOpacity={0.85}
            >
              <Image
                source={{ uri: img.url }}
                style={styles.thumb}
                contentFit="cover"
              />
              <View style={styles.savedBadge}>
                <Text style={styles.savedBadgeText}>Saved</Text>
              </View>
            </TouchableOpacity>
          ))}

          {stagedPhotos.map((photo) => (
            <View key={photo.id} style={styles.photoCard}>
              <TouchableOpacity
                onPress={() => setPreviewUri(photo.uri)}
                activeOpacity={0.85}
              >
                <Image
                  source={{ uri: photo.uri }}
                  style={styles.thumb}
                  contentFit="cover"
                />
              </TouchableOpacity>

              {!disabled ? (
                <View style={styles.stagedControls}>
                  <TouchableOpacity
                    style={styles.controlCircle}
                    onPress={() => handleReplace(photo.id)}
                    accessibilityLabel="Replace photo"
                  >
                    <Ionicons
                      name="refresh-outline"
                      size={13}
                      color={colors.navy[800]}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.controlCircle, styles.removeCircle]}
                    onPress={() => onRemoveStagedPhoto(photo.id)}
                    accessibilityLabel="Remove photo"
                  >
                    <Ionicons name="close" size={13} color={colors.white} />
                  </TouchableOpacity>
                </View>
              ) : null}

              <View style={styles.stagedBadge}>
                <Text style={styles.stagedBadgeText}>New</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      ) : (
        <View style={styles.emptySlot}>
          <Text style={styles.emptySlotText}>
            No {isBefore ? 'before-repair' : 'after-repair'} photos selected yet.
          </Text>
        </View>
      )}

      <Modal
        visible={Boolean(previewUri)}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewUri(null)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalClose}
            onPress={() => setPreviewUri(null)}
          >
            <Ionicons name="close" size={24} color={colors.white} />
          </TouchableOpacity>
          {previewUri ? (
            <Image
              source={{ uri: previewUri }}
              style={styles.modalImage}
              contentFit="contain"
            />
          ) : null}
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.medium,
    borderWidth: 1,
    borderColor: colors.border.default,
    padding: spacing.sm + 2,
    marginBottom: spacing.sm + 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs + 2,
  },
  stageBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  stageBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.white,
    letterSpacing: 0.5,
  },
  countText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
    marginBottom: spacing.sm,
  },
  captureBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.navy[200],
    borderRadius: borderRadius.small,
    paddingVertical: 9,
  },
  captureBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.navy[800],
  },
  errorText: {
    fontSize: 11.5,
    color: colors.feedback.error,
    marginBottom: spacing.xs,
  },
  photosRow: {
    gap: spacing.xs + 2,
    paddingVertical: 2,
  },
  photoCard: {
    width: 92,
    height: 92,
    borderRadius: borderRadius.medium,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.surface,
    position: 'relative',
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  stagedControls: {
    position: 'absolute',
    top: 4,
    right: 4,
    flexDirection: 'row',
    gap: 4,
  },
  controlCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  removeCircle: {
    backgroundColor: colors.feedback.error,
    borderColor: colors.feedback.error,
  },
  savedBadge: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    backgroundColor: 'rgba(0, 23, 53, 0.78)',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  savedBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: colors.white,
  },
  stagedBadge: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    backgroundColor: colors.gold[500],
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  stagedBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: colors.navy[900],
  },
  emptySlot: {
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border.strong,
    borderRadius: borderRadius.small,
    backgroundColor: colors.surface,
  },
  emptySlotText: {
    fontSize: 11.5,
    color: colors.text.muted,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 17, 38, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
  },
  modalClose: {
    position: 'absolute',
    top: 44,
    right: 20,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  modalImage: {
    width: '100%',
    height: '75%',
  },
});
