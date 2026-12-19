import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { StagedRepairPhoto } from '../../types/technician';
import { TicketImage } from '../../types/ticket';
import { imageService } from '../../services/media/imageService';
import { colors } from '../../constants/colors';
import { borderRadius, spacing } from '../../constants/theme';
import { fieldLayout } from '../../constants/fieldTheme';

export interface RepairPhotoStageSectionProps {
  stage: 'BEFORE_REPAIR' | 'AFTER_REPAIR';
  savedImages: TicketImage[];
  stagedPhotos: StagedRepairPhoto[];
  onAddPhotos: (photos: StagedRepairPhoto[]) => void;
  onRemoveStagedPhoto: (photoId: string) => void;
  onReplaceStagedPhoto: (photoId: string, replacementUri: string) => void;
  disabled?: boolean;
}

const formatMediaError = (err: unknown, fallback: string): string => {
  const message = err instanceof Error ? err.message : fallback;
  if (message.toLowerCase().includes('permission')) {
    return `${message}. Please allow photo/camera permissions in your device settings.`;
  }
  return message;
};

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
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);

  const isBefore = stage === 'BEFORE_REPAIR';
  const stageTitle = isBefore ? 'Before-Repair Photos' : 'After-Repair Photos';
  const totalCount = savedImages.length + stagedPhotos.length;

  const handleCapturePhoto = async () => {
    if (isBusy || disabled) return;
    setErrorMsg(null);
    setIsBusy(true);
    try {
      const captured = await imageService.takePhotoWithCamera();
      if (captured) {
        const validation = imageService.validateImage(captured);
        if (!validation.isValid) {
          setErrorMsg(validation.error || 'Selected image is not valid.');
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
      setErrorMsg(formatMediaError(err, 'Unable to capture photo'));
    } finally {
      setIsBusy(false);
    }
  };

  const handlePickGallery = async () => {
    if (isBusy || disabled) return;
    setErrorMsg(null);
    setIsBusy(true);
    try {
      const picked = await imageService.pickImagesFromGallery({
        allowsMultipleSelection: true,
        maxSelection: 4,
      });
      if (picked.length > 0) {
        const valid: StagedRepairPhoto[] = [];
        let firstValidationError: string | undefined;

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
          } else if (!firstValidationError) {
            firstValidationError = validation.error;
          }
        });

        if (valid.length > 0) {
          onAddPhotos(valid);
        }
        if (firstValidationError) {
          setErrorMsg(firstValidationError);
        }
      }
    } catch (err) {
      setErrorMsg(formatMediaError(err, 'Unable to select image from gallery'));
    } finally {
      setIsBusy(false);
    }
  };

  const handleReplaceWithCamera = async () => {
    const targetId = replaceTargetId;
    setReplaceTargetId(null);
    if (!targetId || isBusy || disabled) return;
    setErrorMsg(null);
    setIsBusy(true);
    try {
      const captured = await imageService.takePhotoWithCamera();
      if (captured) {
        const validation = imageService.validateImage(captured);
        if (!validation.isValid) {
          setErrorMsg(validation.error || 'Selected image is not valid.');
          return;
        }
        onReplaceStagedPhoto(targetId, captured.uri);
      }
    } catch (err) {
      setErrorMsg(formatMediaError(err, 'Unable to capture replacement photo'));
    } finally {
      setIsBusy(false);
    }
  };

  const handleReplaceWithGallery = async () => {
    const targetId = replaceTargetId;
    setReplaceTargetId(null);
    if (!targetId || isBusy || disabled) return;
    setErrorMsg(null);
    setIsBusy(true);
    try {
      const picked = await imageService.pickImagesFromGallery({
        allowsMultipleSelection: false,
        maxSelection: 1,
      });
      if (picked[0]) {
        const validation = imageService.validateImage(picked[0]);
        if (!validation.isValid) {
          setErrorMsg(validation.error || 'Selected image is not valid.');
          return;
        }
        onReplaceStagedPhoto(targetId, picked[0].uri);
      }
    } catch (err) {
      setErrorMsg(formatMediaError(err, 'Unable to select replacement photo'));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.stageTitle}>{stageTitle}</Text>
        <Text style={styles.countText}>
          {totalCount} {totalCount === 1 ? 'photo' : 'photos'}
        </Text>
      </View>

      {!disabled ? (
        <View style={styles.actionButtonsRow}>
          <TouchableOpacity
            style={styles.captureBtn}
            onPress={handleCapturePhoto}
            disabled={isBusy}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel={`Take ${stageTitle} with camera`}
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
            accessibilityLabel={`Choose ${stageTitle} from gallery`}
          >
            <Ionicons name="images-outline" size={16} color={colors.navy[800]} />
            <Text style={styles.captureBtnText}>Gallery</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {errorMsg ? (
        <View style={styles.errorBox} accessibilityRole="alert">
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      ) : null}

      {totalCount > 0 ? (
        <View style={styles.photosGrid}>
          {savedImages.map((img) => (
            <TouchableOpacity
              key={img.id}
              style={styles.photoCard}
              onPress={() => setPreviewUri(img.url)}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={`Preview saved ${stageTitle} image`}
            >
              <View style={styles.thumbPlaceholder}>
                <Ionicons name="image-outline" size={22} color={colors.text.muted} />
              </View>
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
                style={styles.thumbTouch}
                onPress={() => setPreviewUri(photo.uri)}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={`Preview staged ${stageTitle} image`}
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
                    onPress={() => setReplaceTargetId(photo.id)}
                    accessibilityRole="button"
                    accessibilityLabel="Replace photo"
                  >
                    <Ionicons
                      name="refresh-outline"
                      size={12}
                      color={colors.navy[800]}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.controlCircle, styles.removeCircle]}
                    onPress={() => onRemoveStagedPhoto(photo.id)}
                    accessibilityRole="button"
                    accessibilityLabel="Remove photo"
                  >
                    <Ionicons name="close" size={12} color={colors.white} />
                  </TouchableOpacity>
                </View>
              ) : null}

              <View style={styles.stagedBadge}>
                <Text style={styles.stagedBadgeText}>New</Text>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.emptySlot}>
          <Text style={styles.emptySlotText}>
            No {isBefore ? 'before-repair' : 'after-repair'} photos added yet.
          </Text>
        </View>
      )}

      {/* Fullscreen Preview Modal */}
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
            accessibilityRole="button"
            accessibilityLabel="Close image preview"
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

      {/* Replace Photo Source Modal (cross-platform iOS, Android, Web) */}
      <Modal
        visible={Boolean(replaceTargetId)}
        transparent
        animationType="fade"
        onRequestClose={() => setReplaceTargetId(null)}
      >
        <View style={styles.replaceOverlay}>
          <View style={styles.replaceSheet}>
            <Text style={styles.replaceTitle}>Replace Photo</Text>
            <Text style={styles.replaceSubtitle}>
              Choose a new photo source
            </Text>

            <TouchableOpacity
              style={styles.replaceOptionBtn}
              onPress={handleReplaceWithCamera}
              accessibilityRole="button"
            >
              <Ionicons name="camera-outline" size={18} color={colors.navy[800]} />
              <Text style={styles.replaceOptionText}>Take New Photo</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.replaceOptionBtn}
              onPress={handleReplaceWithGallery}
              accessibilityRole="button"
            >
              <Ionicons name="images-outline" size={18} color={colors.navy[800]} />
              <Text style={styles.replaceOptionText}>Choose from Gallery</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.replaceCancelBtn}
              onPress={() => setReplaceTargetId(null)}
              accessibilityRole="button"
            >
              <Text style={styles.replaceCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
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
  stageTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.navy[800],
  },
  countText: {
    fontSize: 12,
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
    height: 40,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border.strong,
    borderRadius: borderRadius.medium,
  },
  captureBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.navy[800],
  },
  errorBox: {
    backgroundColor: colors.feedback.errorBg,
    borderWidth: 1,
    borderColor: colors.feedback.errorBorder,
    borderRadius: borderRadius.small + 2,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    marginBottom: spacing.xs + 2,
  },
  errorText: {
    fontSize: 12,
    color: '#B42318',
    fontWeight: '500',
    lineHeight: 17,
  },
  photosGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
  photoCard: {
    width: 84,
    height: 84,
    borderRadius: borderRadius.medium,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.surfaceSubtle,
    position: 'relative',
  },
  thumbPlaceholder: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceSubtle,
  },
  thumbTouch: {
    width: '100%',
    height: '100%',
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
    width: 24,
    height: 24,
    borderRadius: 12,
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
    backgroundColor: 'rgba(0, 23, 53, 0.82)',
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
    paddingVertical: spacing.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border.strong,
    borderRadius: borderRadius.small + 2,
    backgroundColor: colors.surface,
  },
  emptySlotText: {
    fontSize: 12,
    color: colors.text.secondary,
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
  replaceOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  replaceSheet: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: colors.surface,
    borderRadius: fieldLayout.cardRadius,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  replaceTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.navy[800],
  },
  replaceSubtitle: {
    fontSize: 12.5,
    color: colors.text.secondary,
    marginTop: 2,
    marginBottom: spacing.md,
  },
  replaceOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 44,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.medium,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.surfaceSubtle,
    marginBottom: spacing.xs + 2,
  },
  replaceOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.navy[800],
  },
  replaceCancelBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 40,
    marginTop: spacing.xxs,
  },
  replaceCancelText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.text.secondary,
  },
});
