/**
 * Real client-side 128-D neural face recognition using `@vladmandic/face-api`.
 * Runs 100% in the browser/phone (free, zero server cost, privacy-first):
 * - Guest selfies NEVER leave the user's device.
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
    img.onerror = () => reject(new Error("Could not decode image for face detection."));
    img.src = src;
  });
}

/**
 * Extracts all 128-D face descriptors found in an image URL or File.
 * Uses SSD MobileNet v1 (minConfidence: 0.55) to avoid false positives on logos/text.
 */
export async function extractFaceDescriptorsFromSrc(
  src: string
): Promise<Float32Array[]> {
  await loadFaceModels();
  const faceapi = await getFaceApi();
  const img = await loadHtmlImage(src);

  const detections = await faceapi
    .detectAllFaces(
      img,
      new faceapi.SsdMobilenetv1Options({ minConfidence: 0.55 })
    )
    .withFaceLandmarks()
    .withFaceDescriptors();

  return detections.map((d) => d.descriptor);
}

export async function extractFaceDescriptorsFromFile(
  file: File
): Promise<Float32Array[]> {
  const objectUrl = URL.createObjectURL(file);
  try {
    return await extractFaceDescriptorsFromSrc(objectUrl);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Computes exact Euclidean distance between two 128-D face descriptors.
 * Lower distance = closer face match:
 *   0.00 - 0.38 : Very strong match (same person, clear angle)
 *   0.38 - 0.52 : Good match (same person, different lighting/pose)
 *   0.52 - 0.60 : Possible match
 *   > 0.60      : Different person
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
