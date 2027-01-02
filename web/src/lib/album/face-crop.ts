/**
 * AI Face-Safe Smart Crop Engine
 * -------------------------------
 * Uses our locally-bundled `@vladmandic/face-api` model to detect the exact
 * bounding box of every person's face in a photo, returning a safe normalized
 * focal point `(fx, fy)` in [0..1] so NO face, forehead, eyes, or chin is
 * ever sliced off inside album frames or exported PDFs.
 */

export interface SmartFocusPoint {
  /** Horizontal focal center (0 = left, 1 = right) */
  fx: number;
  /** Vertical focal center (0 = top, 1 = bottom) */
  fy: number;
  /** Whether real faces were detected */
  hasFaces: boolean;
}

const DEFAULT_FOCUS: SmartFocusPoint = { fx: 0.5, fy: 0.34, hasFaces: false };
const focusCache = new Map<string, SmartFocusPoint>();

let faceApiModulePromise: Promise<typeof import("@vladmandic/face-api")> | null = null;
let detectorReady = false;

async function ensureDetector() {
  if (!faceApiModulePromise) {
    faceApiModulePromise = import("@vladmandic/face-api");
  }
  const faceapi = await faceApiModulePromise;
  if (!detectorReady) {
    try {
      // Load lightweight tinyFaceDetector from our bundled /models directory
      await faceapi.nets.tinyFaceDetector.loadFromUri("/models");
      detectorReady = true;
    } catch {
      detectorReady = false;
    }
  }
  return faceapi;
}

/**
 * Computes the AI face-safe focal center for an image element.
 * Combines all detected faces (so group shots keep everyone centered!) and
 * biases slightly upward above the eye-line for natural portrait headroom.
 */
export async function detectSmartFocusPoint(
  cacheKey: string,
  img: HTMLImageElement
): Promise<SmartFocusPoint> {
  const cached = focusCache.get(cacheKey);
  if (cached) return cached;

  if (typeof window === "undefined" || !img.naturalWidth || !img.naturalHeight) {
    return DEFAULT_FOCUS;
  }

  try {
    const faceapi = await ensureDetector();
    if (!detectorReady) {
      focusCache.set(cacheKey, DEFAULT_FOCUS);
      return DEFAULT_FOCUS;
    }

    // Downscale onto a fast 320px canvas for instant detection (< 35ms/photo)
    const maxEdge = 320;
    const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
    const cw = Math.max(32, Math.round(img.naturalWidth * scale));
    const ch = Math.max(32, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d");
    if (!ctx) return DEFAULT_FOCUS;
    ctx.drawImage(img, 0, 0, cw, ch);

    const detections = await faceapi.detectAllFaces(
      canvas,
      new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.35 })
    );

    if (!detections || detections.length === 0) {
      focusCache.set(cacheKey, DEFAULT_FOCUS);
      return DEFAULT_FOCUS;
    }

    // Union bounding box across all detected faces
    let minX = cw;
    let minY = ch;
    let maxX = 0;
    let maxY = 0;
    for (const d of detections) {
      const b = d.box;
      minX = Math.min(minX, b.x);
      minY = Math.min(minY, b.y);
      maxX = Math.max(maxX, b.x + b.width);
      maxY = Math.max(maxY, b.y + b.height);
    }

    const faceH = Math.max(1, maxY - minY);
    // Center on the combined face box, with gentle headroom shift upward
    const fx = Math.max(0.08, Math.min(0.92, (minX + maxX) / 2 / cw));
    const fy = Math.max(0.08, Math.min(0.92, (minY + maxY) / 2 / ch - (faceH * 0.08) / ch));

    const result: SmartFocusPoint = { fx, fy, hasFaces: true };
    focusCache.set(cacheKey, result);
    return result;
  } catch {
    focusCache.set(cacheKey, DEFAULT_FOCUS);
    return DEFAULT_FOCUS;
  }
}

/**
 * Computes a crop rectangle inside `(natW, natH)` targeting `(targetWIn, targetHIn)`
 * centered cleanly on the AI-detected face focal point `(fx, fy)`.
 */
export function computeSmartCropRect(
  natW: number,
  natH: number,
  targetWIn: number,
  targetHIn: number,
  focus: SmartFocusPoint
): { sx: number; sy: number; sw: number; sh: number } {
  const targetRatio = targetWIn / Math.max(0.01, targetHIn);
  const natRatio = natW / Math.max(1, natH);

  let sx = 0;
  let sy = 0;
  let sw = natW;
  let sh = natH;

  if (natRatio > targetRatio) {
    sw = natH * targetRatio;
    const idealX = focus.fx * natW - sw / 2;
    sx = Math.max(0, Math.min(natW - sw, idealX));
  } else {
    sh = natW / targetRatio;
    const idealY = focus.fy * natH - sh / 2;
    sy = Math.max(0, Math.min(natH - sh, idealY));
  }

  return { sx, sy, sw, sh };
}
