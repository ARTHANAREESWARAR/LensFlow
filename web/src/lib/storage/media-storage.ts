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

export function getActiveStorageProvider(): "local" | "firebase" {
  return process.env.NEXT_PUBLIC_STORAGE_PROVIDER === "local"
    ? "local"
    : "firebase";
}

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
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

function startLocalMediaUpload(params: {
  studioId: string;
  eventId: string;
  collectionId: string;
  file: File;
  onProgress?: (percent: number) => void;
}): ResumableUploadHandle {
  const xhr = new XMLHttpRequest();
  const form = new FormData();
  form.append("studio_id", params.studioId);
  form.append("event_id", params.eventId);
  form.append("collection_id", params.collectionId);
  form.append("file", params.file);

  const placeholderPath = buildMediaStoragePath(
    params.studioId,
    params.eventId,
    params.collectionId,
    params.file.name
  );

  const promise = new Promise<{ storagePath: string; downloadUrl: string }>(
    (resolve, reject) => {
      xhr.open("POST", "/api/media/local");
      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && evt.total > 0) {
          params.onProgress?.(Math.round((evt.loaded / evt.total) * 100));
        }
      };
      xhr.onload = () => {
        try {
          const data = JSON.parse(xhr.responseText) as {
            storagePath?: string;
            downloadUrl?: string;
            error?: string;
          };
          if (xhr.status >= 200 && xhr.status < 300 && data.storagePath && data.downloadUrl) {
            const absoluteUrl = data.downloadUrl.startsWith("http")
              ? data.downloadUrl
              : `${window.location.origin}${data.downloadUrl}`;
            resolve({
              storagePath: data.storagePath,
              downloadUrl: absoluteUrl,
            });
          } else {
            reject(new Error(data.error || "Local upload failed."));
          }
        } catch {
          reject(new Error("Unexpected response from local storage server."));
        }
      };
      xhr.onerror = () => reject(new Error("Network error during local upload."));
      xhr.onabort = () => reject(new Error("Upload cancelled."));
      xhr.send(form);
    }
  );

  return {
    storagePath: placeholderPath,
    cancel: () => xhr.abort(),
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
  if (getActiveStorageProvider() === "local") {
    return startLocalMediaUpload(params);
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
                "Firebase Storage isn't initialized yet. Click 'Get Started' in Firebase Console or set NEXT_PUBLIC_STORAGE_PROVIDER=local."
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
  if (getActiveStorageProvider() === "local") {
    const res = await fetch(
      `/api/media/local?path=${encodeURIComponent(storagePath)}`,
      { method: "DELETE" }
    );
    if (!res.ok) {
      throw new Error("Failed to delete local media file.");
    }
    return;
  }

  const { storage } = getFirebaseServices();
  await deleteObject(ref(storage, storagePath));
}
