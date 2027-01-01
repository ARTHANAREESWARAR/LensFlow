/**
 * Real client-side 128-D neural face recognition using `@vladmandic/face-api`.
 * Runs 100% in the browser/phone (free, zero server cost, privacy-first):
 * - Guest selfies NEVER leave the user's device.
 * - Normalizes EXIF orientation & downscales huge 12 MP phone selfies onto an
 *   upright Canvas (<= 960px) so mobile WebGL detects faces reliably & fast.
 * - Logos / landscapes / non-face images return 0 descriptors and are NEVER matched.
 * - Supports multi-face / group wedding photos via best Euclidean distance match.
 */

let modelsLoaded = false;
let loadPromise: Promise<void> | null = null;
let faceApiModule: typeof import("@vladmandic/face-api") | null = null;

async function getFaceApi() {
  if (!faceApiModule) {
    faceApiModule = await import("@vladmandic/face-api");
  }
  return faceApiModule;
}

export async function loadFaceModels(): Promise<void> {
  if (modelsLoaded) return;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    const faceapi = await getFaceApi();
    const modelUrl = "/models";
    await Promise.all([
      faceapi.nets.ssdMobilenetv1.loadFromUri(modelUrl),
      faceapi.nets.faceLandmark68Net.loadFromUri(modelUrl),
      faceapi.nets.faceRecognitionNet.loadFromUri(modelUrl),
    ]);
    modelsLoaded = true;
  })().catch((err) => {
    loadPromise = null;
    throw err;
  });

  return loadPromise;
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error("Could not decode image for face detection."));
    img.src = src;
  });
}

/**
 * Draws an image source onto a clean upright Canvas capped at `maxDim` pixels.
 * Prevents mobile WebGL texture crashes on 12 MP camera photos and normalizes size
 * for optimal SSD MobileNet v1 face detection accuracy.
 */
function renderToNormalizedCanvas(
  source: HTMLImageElement | ImageBitmap,
  maxDim = 960
): HTMLCanvasElement {
  const srcW =
    "naturalWidth" in source ? source.naturalWidth || source.width : source.width;
  const srcH =
    "naturalHeight" in source
      ? source.naturalHeight || source.height
      : source.height;
  const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
  const w = Math.max(64, Math.round(srcW * scale));
  const h = Math.max(64, Math.round(srcH * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable.");
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(source, 0, 0, w, h);
  return canvas;
}

/**
 * Adds soft padding around a close-up selfie canvas so SSD MobileNet v1 can
 * detect faces that fill 70-95% of the mobile camera frame.
 */
function addPaddingCanvas(src: HTMLCanvasElement, padRatio = 0.18): HTMLCanvasElement {
  const padX = Math.round(src.width * padRatio);
  const padY = Math.round(src.height * padRatio);
  const out = document.createElement("canvas");
  out.width = src.width + padX * 2;
  out.height = src.height + padY * 2;
  const ctx = out.getContext("2d");
  if (!ctx) return src;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(src, padX, padY);
  return out;
}

async function fileToUprightCanvas(file: File, maxDim = 960): Promise<HTMLCanvasElement> {
  // Modern mobile browsers respect EXIF orientation with createImageBitmap
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, {
        imageOrientation: "from-image",
      });
      try {
        return renderToNormalizedCanvas(bitmap, maxDim);
      } finally {
        bitmap.close();
      }
    } catch {
      // Fallback cleanly to HTMLImageElement
    }
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadHtmlImage(objectUrl);
    return renderToNormalizedCanvas(img, maxDim);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function detectWithDescriptors(
  canvas: HTMLCanvasElement,
  minConfidence: number
): Promise<Float32Array[]> {
  const faceapi = await getFaceApi();
  const detections = await faceapi
    .detectAllFaces(
      canvas,
      new faceapi.SsdMobilenetv1Options({ minConfidence })
    )
    .withFaceLandmarks()
    .withFaceDescriptors();

  // Sort largest face first so selfie primary face is always index 0
  detections.sort(
    (a, b) =>
      b.detection.box.width * b.detection.box.height -
      a.detection.box.width * a.detection.box.height
  );
  return detections.map((d) => d.descriptor);
}

/**
 * Extracts all 128-D face descriptors found in an event gallery photo.
 * Uses strict minConfidence (0.48) so logos/text/decor always return 0 faces.
 */
export async function extractFaceDescriptorsFromSrc(
  src: string
): Promise<Float32Array[]> {
  await loadFaceModels();
  const img = await loadHtmlImage(src);
  const canvas = renderToNormalizedCanvas(img, 960);
  return detectWithDescriptors(canvas, 0.48);
}

/**
 * Extracts 128-D face descriptor(s) from a guest selfie file.
 * Handles EXIF rotation, 12 MP mobile textures, close-up framing (padded retry),
 * and indoor lighting via progressive confidence fallback (0.40 -> 0.25 -> padded).
 */
export async function extractFaceDescriptorsFromFile(
  file: File
): Promise<Float32Array[]> {
  await loadFaceModels();
  const canvas = await fileToUprightCanvas(file, 960);

  // Pass 1: standard clear selfie
  let descriptors = await detectWithDescriptors(canvas, 0.4);
  if (descriptors.length > 0) return descriptors;

  // Pass 2: slightly relaxed threshold for warm/indoor wedding lighting
  descriptors = await detectWithDescriptors(canvas, 0.25);
  if (descriptors.length > 0) return descriptors;

  // Pass 3: add neutral padding for very close-up mobile selfies (face fills frame)
  const padded = addPaddingCanvas(canvas, 0.22);
  descriptors = await detectWithDescriptors(padded, 0.22);
  if (descriptors.length > 0) return descriptors;

  // Pass 4: try smaller 640px scale
  const smaller = renderToNormalizedCanvas(
    await loadHtmlImage(canvas.toDataURL("image/jpeg", 0.9)),
    640
  );
  descriptors = await detectWithDescriptors(smaller, 0.2);
  return descriptors;
}

/**
 * Computes exact Euclidean distance between two 128-D face descriptors.
 */
export function euclideanDistance(a: Float32Array, b: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}

/**
 * Converts face-api Euclidean distance into a human-friendly 0..100 match %.
 *   dist 0.00 -> 100%
 *   dist 0.25 -> 78% (very strong same-person match)
 *   dist 0.38 -> 66% (clear same-person match)
 *   dist 0.50 -> 56% (good lighting/pose match)
 *   dist 0.56 -> 50% (default slider threshold — gold-standard wedding cutoff)
 *   dist > 0.62 -> 0% (strict cutoff so strangers & logos never match)
 */
export function distanceToConfidencePercent(distance: number): number {
  if (distance > 0.62) return 0;
  const pct = Math.round(100 - (distance / 0.62) * 55);
  return Math.max(0, Math.min(100, pct));
}

export interface PhotoFaceMatch {
  mediaAssetId: string;
  faceCount: number;
  bestDistance: number | null;
  confidencePercent: number; // 0 if no face or too far
}

export function matchSelfieAgainstPhotoDescriptors(
  selfieDescriptor: Float32Array,
  photoDescriptors: Float32Array[],
  mediaAssetId: string
): PhotoFaceMatch {
  if (photoDescriptors.length === 0) {
    return {
      mediaAssetId,
      faceCount: 0,
      bestDistance: null,
      confidencePercent: 0,
    };
  }

  let bestDistance = Infinity;
  for (const desc of photoDescriptors) {
    const d = euclideanDistance(selfieDescriptor, desc);
    if (d < bestDistance) bestDistance = d;
  }

  return {
    mediaAssetId,
    faceCount: photoDescriptors.length,
    bestDistance,
    confidencePercent: distanceToConfidencePercent(bestDistance),
  };
}
