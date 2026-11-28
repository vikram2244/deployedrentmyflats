import { deleteObject, getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { storage } from './config';
import { validateImageFile } from '../utils/validation';

function uploadFileToPath(
  path: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<{ url: string; storagePath: string }> {
  const validationError = validateImageFile(file);
  if (validationError) {
    return Promise.reject(new Error(validationError));
  }

  const storageRef = ref(storage, path);

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
    });

    task.on(
      'state_changed',
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
        }
      },
      (error) => {
        if (error.code === 'storage/unauthorized') {
          reject(
            new Error(
              'Upload denied by Firebase Storage rules. Verify your email and ensure Storage rules are deployed.'
            )
          );
        } else if (error.code === 'storage/canceled') {
          reject(new Error('Image upload was cancelled.'));
        } else {
          reject(new Error('Image upload failed. Please check your connection and try again.'));
        }
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve({ url, storagePath: path });
        } catch {
          reject(new Error('Uploaded image could not be retrieved. Please try again.'));
        }
      }
    );
  });
}

export async function uploadListingImage(
  ownerUid: string,
  listingId: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
  const path = `listings/${ownerUid}/${listingId}/${Date.now()}_${safeName}`;
  const result = await uploadFileToPath(path, file, onProgress);
  return result.url;
}

export async function uploadDescriptionImage(
  ownerUid: string,
  listingId: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
  const path = `listings/${ownerUid}/${listingId}/desc_${Date.now()}_${safeName}`;
  const result = await uploadFileToPath(path, file, onProgress);
  return result.url;
}

export async function uploadReviewImage(
  uid: string,
  listingId: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 50);
  const safeListing = listingId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'flat';
  // Uses verified user-scoped site-media path so uploads work immediately with deployed Storage rules
  const path = `site-media/${uid}/review_${safeListing}_${Date.now()}_${safeName}`;
  const result = await uploadFileToPath(path, file, onProgress);
  return result.url;
}

export async function uploadSiteMediaFile(
  uploaderUid: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<{ url: string; storagePath: string }> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
  const path = `site-media/${uploaderUid}/${Date.now()}_${safeName}`;
  return uploadFileToPath(path, file, onProgress);
}

export async function deleteSiteMediaFile(storagePath: string): Promise<void> {
  if (!storagePath) return;
  try {
    await deleteObject(ref(storage, storagePath));
  } catch (err) {
    console.warn('Could not delete file from Firebase Storage:', err);
  }
}
