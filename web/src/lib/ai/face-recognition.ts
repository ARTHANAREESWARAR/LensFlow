/**
 * Real client-side 128-D neural face recognition using `@vladmandic/face-api`.
 * Runs 100% in the browser/phone (free, zero server cost, privacy-first):
 * - Guest selfies NEVER leave the user's device.
 * - Normalizes EXIF orientation & downscales huge 12 MP phone selfies onto an
 *   upright Canvas (<= 800px).
 * - Automatically falls back from WebGL -> CPU backend to avoid silent
 *   float16/Adreno/Mali GPU bugs on Android phones where WebGL returns 0 faces.
 * - Logos / landscapes / non-face images return 0 descriptors and are NEVER matched.
 */

let modelsLoaded = false;
let loadPromise: Promise<void> | null = null;
let faceApiModule: typeof import("@vladmandic/face-api") | null = null;
let forcedCpuBackend = false;

async function getFaceApi() {
  if (!faceApiModule) {
    faceApiModule = await import("@vladmandic/face-api");
  }
  return faceApiModule;
}

export async function switchToCpuBackend(): Promise<void> {
  const faceapi = await getFaceApi();
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tf = (faceapi as any).tf;
    if (tf && typeof tf.setBackend === "function") {
      await tf.setBackend("cpu");
      if (typeof tf.ready === "function") await tf.ready();
      forcedCpuBackend = true;
    }
  } catch (err) {
    console.warn("Could not switch face-api to CPU backend:", err);
  }
}

function getCurrentBackendName(faceapi: typeof import("@vladmandic/face-api")): string {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tf = (faceapi as any).tf;
    return String(tf?.getBackend?.() ?? "unknown");
  } catch {
    return "unknown";
  }
}

export async function loadFaceModels(): Promise<void> {
  if (modelsLoaded) return;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    const faceapi = await getFaceApi();
    // On mobile Android/iOS browsers, CPU backend avoids WebGL half-float
    // bugs that silently return 0 face detections on Mali/Adreno GPUs.
    const isMobile =
      typeof navigator !== "undefined" &&
      /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    if (isMobile) {
      await switchToCpuBackend();
    }

    const modelUrl = "/models";
    await Promise.all([
      faceapi.nets.ssdMobilenetv1.loadFromUri(modelUrl),
      faceapi.nets.tinyFaceDetector.loadFromUri(modelUrl),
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

function renderToNormalizedCanvas(
  source: HTMLImageElement | ImageBitmap,
  maxDim = 800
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

function addPaddingCanvas(src: HTMLCanvasElement, padRatio = 0.22): HTMLCanvasElement {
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

async function fileToUprightCanvas(file: File, maxDim = 800): Promise<HTMLCanvasElement> {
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
      // Fallback to HTMLImageElement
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

function hasValidDescriptor(desc: Float32Array): boolean {
  if (!desc || desc.length !== 128) return false;
  for (let i = 0; i < desc.length; i++) {
    if (!Number.isFinite(desc[i])) return false;
  }
  return true;
}

async function detectWithSsd(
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

  detections.sort(
    (a, b) =>
      b.detection.box.width * b.detection.box.height -
      a.detection.box.width * a.detection.box.height
  );
  return detections.map((d) => d.descriptor).filter(hasValidDescriptor);
}

async function detectWithTiny(
  canvas: HTMLCanvasElement,
  scoreThreshold: number,
  inputSize = 416
): Promise<Float32Array[]> {
  const faceapi = await getFaceApi();
  const detections = await faceapi
    .detectAllFaces(
      canvas,
      new faceapi.TinyFaceDetectorOptions({ inputSize, scoreThreshold })
    )
    .withFaceLandmarks()
    .withFaceDescriptors();

  detections.sort(
    (a, b) =>
      b.detection.box.width * b.detection.box.height -
      a.detection.box.width * a.detection.box.height
  );
  return detections.map((d) => d.descriptor).filter(hasValidDescriptor);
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
  const canvas = renderToNormalizedCanvas(img, 800);
  return detectWithSsd(canvas, 0.48);
}

export interface SelfieExtractionResult {
  descriptors: Float32Array[];
  debugInfo: string;
}

/**
 * Extracts 128-D face descriptor(s) from a guest selfie file with:
 * - Upright EXIF normalization
 * - Mobile CPU backend (avoids Android WebGL NaN/silent-zero bugs)
 * - Progressive SSD MobileNet v1 -> Padded SSD -> TinyFaceDetector fallback
 */
export async function extractFaceDescriptorsFromFileWithDebug(
  file: File
): Promise<SelfieExtractionResult> {
  await loadFaceModels();
  const faceapi = await getFaceApi();
  const canvas = await fileToUprightCanvas(file, 800);
  const backendStart = getCurrentBackendName(faceapi);
  const infoParts = [
    `type=${file.type || "unknown"}`,
    `size=${Math.round(file.size / 1024)}KB`,
    `canvas=${canvas.width}x${canvas.height}`,
    `backend=${backendStart}`,
  ];

  // Attempt 1: SSD MobileNet v1 (0.35)
  let descriptors = await detectWithSsd(canvas, 0.35);
  if (descriptors.length > 0) {
    return { descriptors, debugInfo: `${infoParts.join(", ")}, hit=ssd@0.35` };
  }

  // Attempt 2: Padded close-up SSD (0.25)
  const padded = addPaddingCanvas(canvas, 0.22);
  descriptors = await detectWithSsd(padded, 0.25);
  if (descriptors.length > 0) {
    return { descriptors, debugInfo: `${infoParts.join(", ")}, hit=ssd_padded@0.25` };
  }

  // Attempt 3: TinyFaceDetector (great on front-facing close-up selfies)
  descriptors = await detectWithTiny(canvas, 0.25, 416);
  if (descriptors.length > 0) {
    return { descriptors, debugInfo: `${infoParts.join(", ")}, hit=tiny@0.25` };
  }

  // Attempt 4: Padded TinyFaceDetector
  descriptors = await detectWithTiny(padded, 0.2, 320);
  if (descriptors.length > 0) {
    return { descriptors, debugInfo: `${infoParts.join(", ")}, hit=tiny_padded@0.2` };
  }

  // Attempt 5: Force CPU backend if not already on CPU and retry
  if (!forcedCpuBackend && backendStart !== "cpu") {
    await switchToCpuBackend();
    infoParts.push("retry=cpu");
    descriptors = await detectWithSsd(padded, 0.25);
    if (descriptors.length > 0) {
      return { descriptors, debugInfo: `${infoParts.join(", ")}, hit=cpu_ssd` };
    }
    descriptors = await detectWithTiny(canvas, 0.2, 416);
    if (descriptors.length > 0) {
      return { descriptors, debugInfo: `${infoParts.join(", ")}, hit=cpu_tiny` };
    }
  }

  return {
    descriptors: [],
    debugInfo: `${infoParts.join(", ")}, hit=none`,
  };
}

export async function extractFaceDescriptorsFromFile(
  file: File
): Promise<Float32Array[]> {
  const { descriptors } = await extractFaceDescriptorsFromFileWithDebug(file);
  return descriptors;
}

export function euclideanDistance(a: Float32Array, b: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}

export function distanceToConfidencePercent(distance: number): number {
  if (distance > 0.62) return 0;
  const pct = Math.round(100 - (distance / 0.62) * 55);
  return Math.max(0, Math.min(100, pct));
}

export interface PhotoFaceMatch {
  mediaAssetId: string;
  faceCount: number;
  bestDistance: number | null;
  confidencePercent: number;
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
