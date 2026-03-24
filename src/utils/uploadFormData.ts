import { getValidAuthData } from './authStorage';

export type UploadFileOrAsset =
  | File
  | { uri: string; name: string; mimeType: string; size: number };

/**
 * Build FormData for upload from a File (web) or asset (native).
 * Used for deferred upload when file is kept in memory until submit.
 */
export async function buildUploadFormData(
  fileOrAsset: UploadFileOrAsset,
  businessId?: string
): Promise<FormData | null> {
  const authData = await getValidAuthData();
  if (!authData) return null;

  const tenantId = authData.wydelyBusinessId;
  const bizId = businessId || authData.wydelyBusinessId;

  const formData = new FormData();
  if (fileOrAsset instanceof File) {
    formData.append('file', fileOrAsset);
    formData.append('fileName', fileOrAsset.name);
    formData.append('contentType', fileOrAsset.type || 'application/octet-stream');
    formData.append('sizeBytes', String(fileOrAsset.size));
  } else {
    formData.append('file', {
      uri: fileOrAsset.uri,
      name: fileOrAsset.name,
      type: fileOrAsset.mimeType,
    } as unknown as Blob);
    formData.append('fileName', fileOrAsset.name);
    formData.append('contentType', fileOrAsset.mimeType || 'application/octet-stream');
    formData.append('sizeBytes', String(fileOrAsset.size));
  }
  formData.append('tenantId', tenantId);
  formData.append('businessId', bizId);
  formData.append('wydelyBusinessId', authData.wydelyBusinessId);
  formData.append('userEmail', authData.email);

  return formData;
}
