import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
  type UploadTask,
} from "firebase/storage";
import { getFirebaseServices } from "@/lib/firebase/client";
import { generateId } from "@/lib/utils";

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "image/tiff",
] as const;

export const MAX_IMAGE_BYTES = 50 * 1024 * 1024; // 50 MiB
const MAX_INLINE_DATA_URL_CHARS = 760_000; // safely below Firestore 1 MiB doc limit

export type StorageProviderMode = "firestore_inline" | "firebase" | "local";

export function getActiveStorageProvider(): StorageProviderMode {
  const raw = process.env.NEXT_PUBLIC_STORAGE_PROVIDER;
  if (raw === "local") return "local";
  if (raw === "firebase") return "firebase";
  return "firestore_inline";
}

export function validateImageFile(file: File): string | null {
  if (
    !ALLOWED_IMAGE_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
    )
  ) {
    return `Unsupported file format (${file.type || "unknown"}). Use JPG, PNG, WebP, HEIC, or TIFF.`;
  }
  if (file.size <= 0) {
    return "File appears to be empty.";
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return "File exceeds the 50 MB per-photo limit.";
  }
  return null;
}

export function buildMediaStoragePath(
  studioId: string,
  eventId: string,
  collectionId: string,
  fileName: string
): string {
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
  return `studios/${studioId}/events/${eventId}/${collectionId}/${generateId()}-${safeName}`;
}

export interface ResumableUploadHandle {
  task?: UploadTask;
  storagePath: string;
  cancel: () => void;
  promise: Promise<{ storagePath: string; downloadUrl: string }>;
}

/**
 * Compresses an uploaded image in-browser into a crisp JPEG data URL that
 * fits comfortably inside a single Cloud Firestore document (<= 760 KB base64).
 * Zero external billing/signup required for live cloud MVP deployments.
 */
async function compressImageToDataUrl(
  file: File,
  onProgress?: (percent: number) => void
): Promise<string> {
  if (typeof document === "undefined") {
    throw new Error("Image compression requires a browser environment.");
  }

  onProgress?.(15);
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(new Error("Could not decode image file. Try JPG, PNG, or WebP."));
      el.src = objectUrl;
    });

    onProgress?.(40);
    const naturalW = img.naturalWidth || 1200;
    const naturalH = img.naturalHeight || 900;

    // Progressive resize + quality loop until data URL fits safely under Firestore cap
    const attempts = [
      { maxDim: 1280, quality: 0.78 },
      { maxDim: 1080, quality: 0.72 },
      { maxDim: 900, quality: 0.65 },
      { maxDim: 720, quality: 0.58 },
      { maxDim: 560, quality: 0.5 },
    ];

    for (const { maxDim, quality } of attempts) {
      const scale = Math.min(1, maxDim / Math.max(naturalW, naturalH));
      const w = Math.max(16, Math.round(naturalW * scale));
      const h = Math.max(16, Math.round(naturalH * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas context unavailable.");
      ctx.drawImage(img, 0, 0, w, h);

      const dataUrl = canvas.toDataURL("image/jpeg", quality);
      if (dataUrl.length <= MAX_INLINE_DATA_URL_CHARS) {
        onProgress?.(85);
        return dataUrl;
      }
    }

    throw new Error(
      "Image is too complex to fit inside free Firestore storage. Try a smaller photo or enable Firebase Storage/Cloudinary."
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function startFirestoreInlineUpload(params: {
  studioId: string;
  eventId: string;
  collectionId: string;
  file: File;
  onProgress?: (percent: number) => void;
}): ResumableUploadHandle {
  const storagePath = buildMediaStoragePath(
    params.studioId,
    params.eventId,
    params.collectionId,
    params.file.name
  );
  let cancelled = false;

  const promise = compressImageToDataUrl(params.file, params.onProgress).then(
    (downloadUrl) => {
      if (cancelled) throw new Error("Upload cancelled.");
      params.onProgress?.(100);
      return { storagePath, downloadUrl };
    }
  );

  return {
    storagePath,
    cancel: () => {
      cancelled = true;
    },
    promise,
  };
}

export function startResumableMediaUpload(params: {
  studioId: string;
  eventId: string;
  collectionId: string;
  file: File;
  onProgress?: (percent: number) => void;
}): ResumableUploadHandle {
  const mode = getActiveStorageProvider();
  if (mode === "firestore_inline") {
    return startFirestoreInlineUpload(params);
  }

  const { storage } = getFirebaseServices();
  const storagePath = buildMediaStoragePath(
    params.studioId,
    params.eventId,
    params.collectionId,
    params.file.name
  );
  const storageRef = ref(storage, storagePath);
  const task = uploadBytesResumable(storageRef, params.file, {
    contentType: params.file.type,
    customMetadata: {
      studio_id: params.studioId,
      event_id: params.eventId,
      collection_id: params.collectionId,
      original_name: params.file.name,
    },
  });

  const promise = new Promise<{ storagePath: string; downloadUrl: string }>(
    (resolve, reject) => {
      task.on(
        "state_changed",
        (snapshot) => {
          if (snapshot.totalBytes > 0) {
            const pct = Math.round(
              (snapshot.bytesTransferred / snapshot.totalBytes) * 100
            );
            params.onProgress?.(pct);
          }
        },
        (error) => {
          if (error.code === "storage/unknown") {
            reject(
              new Error(
                "Firebase Storage isn't initialized yet. Click 'Get Started' in Firebase Console or set NEXT_PUBLIC_STORAGE_PROVIDER=firestore_inline."
              )
            );
          } else {
            reject(error);
          }
        },
        async () => {
          try {
            const downloadUrl = await getDownloadURL(task.snapshot.ref);
            resolve({ storagePath, downloadUrl });
          } catch (err) {
            reject(err);
          }
        }
      );
    }
  );

  return {
    task,
    storagePath,
    cancel: () => task.cancel(),
    promise,
  };
}

export async function deleteStoredMedia(storagePath: string): Promise<void> {
  if (getActiveStorageProvider() === "firestore_inline") {
    // Inline image data lives directly inside the media_assets doc deleted by repo
    return;
  }
  const { storage } = getFirebaseServices();
  await deleteObject(ref(storage, storagePath));
}
