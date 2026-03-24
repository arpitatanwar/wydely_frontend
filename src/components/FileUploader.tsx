/// <reference lib="dom" />
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Platform,
  ActivityIndicator,
  Linking,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { apiService } from '../services/api';
import { getValidAuthData } from '../utils/authStorage';

export type MediaType = 'image' | 'video' | 'document';

/** Pending file kept in memory until submit. Web: File; Native: asset from picker. */
export type PendingFile = File | { uri: string; name: string; mimeType: string; size: number };

const MEDIA_TYPE_LABELS: Record<MediaType, string> = {
  image: 'Image',
  video: 'Video',
  document: 'Document',
};

const SUPPORTED_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'video/mp4',
] as const;

const getPickerType = (mediaType: MediaType): string | string[] => {
  if (mediaType === 'image') return ['image/png', 'image/jpeg', 'image/jpg'];
  if (mediaType === 'video') return ['video/mp4'];
  if (mediaType === 'document') return ['application/pdf'];
  return [...SUPPORTED_TYPES];
};

const isBlobUrl = (url: string) => typeof url === 'string' && url.startsWith('blob:');

interface FileUploaderProps {
  mediaType: MediaType;
  value: string;
  onChange: (url: string) => void;
  onError?: (message: string) => void;
  /** Called before clearing when user clicks Remove. Use to call delete API. Skip for blob URLs (never uploaded). */
  onRemove?: (url: string) => void | Promise<void>;
  businessId?: string;
  disabled?: boolean;
  /** When true, keep file in memory and show preview via blob URL. Upload only when parent calls uploadPendingFile. */
  deferUpload?: boolean;
  /** Called when user picks/clears file in defer mode. Parent stores for upload on submit. */
  onPendingFileChange?: (file: PendingFile | null) => void;
}

/**
 * Uploads file via POST /api/upload (multipart form data).
 * Backend returns publicUrl.
 */
export const FileUploader: React.FC<FileUploaderProps> = ({
  mediaType,
  value,
  onChange,
  onError,
  onRemove,
  businessId,
  disabled = false,
  deferUpload = false,
  onPendingFileChange,
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const blobUrlRef = useRef<string | null>(null);

  // When value is cleared externally (e.g. template type change), revoke blob URL and clear pending
  useEffect(() => {
    if (!value?.trim() && blobUrlRef.current) {
      try {
        URL.revokeObjectURL(blobUrlRef.current);
      } catch (_) {
        /* ignore */
      }
      blobUrlRef.current = null;
      onPendingFileChange?.(null);
    }
  }, [value, onPendingFileChange]);

  const pickFile = async () => {
    if (disabled || isUploading) return;

    setError(null);
    try {
      if (Platform.OS === 'web') {
        const file = await pickFileWeb();
        if (!file) return;

        if (deferUpload) {
          // Keep in memory: create blob URL for preview, store File for later upload
          const prevBlob = blobUrlRef.current;
          if (prevBlob) {
            try {
              URL.revokeObjectURL(prevBlob);
            } catch (_) {
              /* ignore */
            }
          }
          const blobUrl = URL.createObjectURL(file);
          blobUrlRef.current = blobUrl;
          onChange(blobUrl);
          onPendingFileChange?.(file);
          return;
        }

        await uploadFile(
          file,
          file.name,
          file.type || 'application/octet-stream',
          String(file.size)
        );
      } else {
        const result = await DocumentPicker.getDocumentAsync({
          type: getPickerType(mediaType),
          copyToCacheDirectory: true,
        });
        if (result.canceled) return;
        const asset = result.assets[0];
        const assetData = {
          uri: asset.uri,
          name: asset.name || 'file',
          mimeType: asset.mimeType || 'application/octet-stream',
          size: asset.size || 0,
        };

        if (deferUpload) {
          // Keep in memory: use asset.uri for preview (file://), store asset for later upload
          onChange(asset.uri);
          onPendingFileChange?.(assetData);
          return;
        }

        await uploadFile(
          assetData,
          asset.name || 'file',
          asset.mimeType || 'application/octet-stream',
          String(asset.size || 0)
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to pick file';
      setError(msg);
      onError?.(msg);
    }
  };

  const pickFileWeb = (): Promise<File | null> => {
    if (Platform.OS !== 'web') return Promise.resolve(null);
    const doc = typeof document !== 'undefined' ? document : null;
    const win = typeof window !== 'undefined' ? window : null;
    if (!doc || !win) return Promise.resolve(null);

    return new Promise((resolve) => {
      const input = doc.createElement('input');
      input.type = 'file';
      input.accept = Array.isArray(getPickerType(mediaType))
        ? (getPickerType(mediaType) as string[]).join(',')
        : (getPickerType(mediaType) as string);
      input.style.display = 'none';
      doc.body.appendChild(input);

      let resolved = false;
      const cleanup = () => {
        try {
          if (input.parentNode) doc.body.removeChild(input);
        } catch (_) {
          /* ignore */
        }
      };

      const done = (file: File | null) => {
        if (resolved) return;
        resolved = true;
        win.removeEventListener('focus', onFocus);
        cleanup();
        resolve(file);
      };

      const onFocus = () => {
        setTimeout(() => {
          if (!resolved) done(null);
        }, 300);
      };

      input.onchange = () => {
        done(input.files?.[0] ?? null);
      };

      win.addEventListener('focus', onFocus);
      input.click();
    });
  };

  const uploadFile = async (
    fileOrAsset: File | { uri: string; name: string; mimeType: string; size: number },
    fileName: string,
    contentType: string,
    sizeBytes: string
  ) => {
    setIsUploading(true);
    setUploadProgress(20);
    setError(null);

    try {
      const authData = await getValidAuthData();
      if (!authData) {
        throw new Error('Please sign in to upload files');
      }

      const tenantId = authData.wydelyBusinessId;
      const bizId = businessId || authData.wydelyBusinessId;

      const formData = new FormData();
      if (fileOrAsset instanceof File) {
        formData.append('file', fileOrAsset);
      } else {
        formData.append('file', {
          uri: fileOrAsset.uri,
          name: fileOrAsset.name,
          type: fileOrAsset.mimeType,
        } as unknown as Blob);
      }
      formData.append('fileName', fileName);
      formData.append('contentType', contentType);
      formData.append('sizeBytes', sizeBytes);
      formData.append('tenantId', tenantId);
      formData.append('businessId', bizId);
      formData.append('wydelyBusinessId', authData.wydelyBusinessId);
      formData.append('userEmail', authData.email);

      setUploadProgress(50);

      const response = await apiService.uploadFile(formData);

      if (!response.success || !response.data?.publicUrl) {
        throw new Error(
          typeof response.error === 'object' && response.error?.displayError
            ? response.error.displayError
            : 'Upload failed'
        );
      }

      setUploadProgress(100);
      onChange(response.data.publicUrl);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed';
      setError(msg);
      onError?.(msg);
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const clearFile = async () => {
    if (!disabled && !isUploading) {
      const url = value?.trim();
      // Only call onRemove for real URLs (not blob:) - blob URLs were never uploaded
      if (url && onRemove && !isBlobUrl(url)) {
        try {
          await onRemove(url);
        } catch (err) {
          onError?.(err instanceof Error ? err.message : 'Failed to remove');
          return;
        }
      }
      if (url && isBlobUrl(url)) {
        try {
          URL.revokeObjectURL(url);
        } catch (_) {
          /* ignore */
        }
        blobUrlRef.current = null;
      }
      onPendingFileChange?.(null);
      onChange('');
      setError(null);
    }
  };

  const isImage = mediaType === 'image';
  const isVideo = mediaType === 'video';
  const isDocument = mediaType === 'document';
  const canPreview = !!value;

  return (
    <View style={styles.container}>
      <View style={[styles.uploadZone, disabled && styles.uploadZoneDisabled]}>
        {canPreview ? (
          <View style={styles.previewContainer}>
            {isImage && (
              <Image source={{ uri: value }} style={styles.previewImage} resizeMode="contain" />
            )}
            {isVideo && (
              Platform.OS === 'web' ? (
                <video
                  src={value}
                  controls
                  playsInline
                  muted={false}
                  style={{ width: '100%', height: 180, objectFit: 'contain', backgroundColor: '#000' }}
                />
              ) : (
                <View style={styles.mediaPlaceholder}>
                  <Text style={styles.mediaPlaceholderText}>▶ Video uploaded</Text>
                  <TouchableOpacity
                    style={styles.openButton}
                    onPress={() => Linking.openURL(value)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.openButtonText}>Open</Text>
                  </TouchableOpacity>
                </View>
              )
            )}
            {isDocument && (
              <View style={styles.mediaPlaceholder}>
                <Text style={styles.mediaPlaceholderIcon}>📄</Text>
                <Text style={styles.mediaPlaceholderText}>Document uploaded</Text>
                <TouchableOpacity
                  style={styles.openButton}
                  onPress={() => Linking.openURL(value)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.openButtonText}>Open</Text>
                </TouchableOpacity>
              </View>
            )}
            {!disabled && !isUploading && (
              <TouchableOpacity style={styles.clearButton} onPress={clearFile} activeOpacity={0.7}>
                <Text style={styles.clearButtonText}>Remove</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <TouchableOpacity
            style={styles.uploadButton}
            onPress={pickFile}
            disabled={disabled || isUploading}
            activeOpacity={0.7}
          >
            {isUploading ? (
              <View style={styles.uploadingState}>
                <ActivityIndicator size="small" color="#155A03" />
                <Text style={styles.uploadingText}>Uploading... {uploadProgress}%</Text>
              </View>
            ) : (
              <View style={styles.uploadContent}>
                <View style={styles.uploadIconContainer}>
                  <Text style={styles.uploadIcon}>↑</Text>
                </View>
                <Text style={styles.uploadTitle}>Upload {MEDIA_TYPE_LABELS[mediaType]}</Text>
                <Text style={styles.uploadSubtext}>Click to browse or drag and drop</Text>
                <Text style={styles.uploadHint}>
                  {mediaType === 'image' && 'PNG, JPG, JPEG'}
                  {mediaType === 'video' && 'MP4'}
                  {mediaType === 'document' && 'PDF'}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        )}
      </View>

      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: 8,
  },
  uploadZone: {
    minHeight: 180,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#D0D5DD',
    backgroundColor: '#FAFBFC',
    overflow: 'hidden',
    ...Platform.select({
      web: {
        cursor: 'pointer',
      },
    }),
  },
  uploadZoneDisabled: {
    opacity: 0.6,
  },
  uploadButton: {
    flex: 1,
    minHeight: 176,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  uploadContent: {
    alignItems: 'center',
    gap: 8,
  },
  uploadIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(21, 90, 3, 0.08)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadIcon: {
    fontSize: 24,
    color: '#155A03',
    fontWeight: '600',
  },
  uploadTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#344054',
    fontFamily: '"Albert Sans"',
  },
  uploadSubtext: {
    fontSize: 14,
    color: '#98A2B3',
    fontFamily: '"Albert Sans"',
  },
  uploadHint: {
    fontSize: 12,
    color: '#B3B8C2',
    fontFamily: '"Albert Sans"',
  },
  uploadingState: {
    alignItems: 'center',
    gap: 12,
  },
  uploadingText: {
    fontSize: 14,
    color: '#155A03',
    fontFamily: '"Albert Sans"',
    fontWeight: '500',
  },
  previewContainer: {
    width: '100%',
    height: 180,
    position: 'relative',
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  mediaPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'rgba(21, 90, 3, 0.06)',
    gap: 8,
  },
  mediaPlaceholderIcon: {
    fontSize: 32,
  },
  mediaPlaceholderText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#155A03',
    fontFamily: '"Albert Sans"',
  },
  openButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#155A03',
    borderRadius: 8,
    marginTop: 4,
  },
  openButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    fontFamily: '"Albert Sans"',
  },
  clearButton: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 8,
  },
  clearButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
    fontFamily: '"Albert Sans"',
  },
  errorText: {
    fontSize: 13,
    color: '#D92D20',
    fontFamily: '"Albert Sans"',
  },
});
