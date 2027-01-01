import type {
  AIResult,
  MediaAsset,
  QualityFlag,
  SceneCategory,
} from "@/lib/domain/types";
import { nowIso } from "@/lib/utils";

/**
 * Computes real image-quality metrics directly in the browser using Canvas
 * (sharpness via Laplacian variance, exposure histogram, resolution, aspect
 * ratio, and 64-bit average perceptual hash for duplicate/burst grouping).
 *
 * When a remote FastAPI AI worker (`NEXT_PUBLIC_AI_WORKER_URL`) is deployed,
 * callers can seamlessly switch to OpenCV/PyTorch inference with the same
 * `AIResult` output schema.
 */

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load image for analysis."));
    img.src = url;
  });
}

function computeAverageHash(ctx: CanvasRenderingContext2D): string {
  const size = 8;
  const imgData = ctx.getImageData(0, 0, size, size).data;
  const grays: number[] = [];
  let sum = 0;
  for (let i = 0; i < imgData.length; i += 4) {
    const gray = 0.299 * imgData[i] + 0.587 * imgData[i + 1] + 0.114 * imgData[i + 2];
    grays.push(gray);
    sum += gray;
  }
  const avg = sum / grays.length;
  let bits = "";
  for (const g of grays) {
    bits += g >= avg ? "1" : "0";
  }
  // Convert 64-bit string to 16-char hex
  let hex = "";
  for (let i = 0; i < 64; i += 4) {
    hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
  }
  return hex;
}

export function hammingDistanceHex(a: string, b: string): number {
  if (!a || !b || a.length !== b.length) return 64;
  let dist = 0;
  for (let i = 0; i < a.length; i++) {
    let x = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    while (x > 0) {
      dist += x & 1;
      x >>= 1;
    }
  }
  return dist;
}

function inferScene(
  width: number,
  height: number,
  brightness: number,
  fileName: string,
  collectionName?: string
): SceneCategory {
  const lower = `${fileName} ${collectionName ?? ""}`.toLowerCase();
  if (lower.includes("ceremony") || lower.includes("muhurtham") || lower.includes("wedding")) {
    return "Ceremony";
  }
  if (lower.includes("reception") || lower.includes("stage") || lower.includes("party")) {
    return "Reception";
  }
  if (lower.includes("family")) return "Family";
  if (lower.includes("group")) return "Group";
  if (lower.includes("venue") || lower.includes("decor") || lower.includes("hall")) {
    return "Venue";
  }
  if (height > width * 1.05 || lower.includes("portrait")) {
    return "Portraits";
  }
  if (brightness < 75) return "Reception";
  return "Candid";
}

function generateSmartTags(
  scene: SceneCategory,
  width: number,
  height: number,
  brightness: number,
  flags: QualityFlag[],
  fileName: string
): string[] {
  const tags = new Set<string>();
  tags.add(scene.toLowerCase());
  tags.add(height > width ? "portrait-orientation" : width > height ? "landscape" : "square");
  if (brightness >= 150) tags.add("bright");
  else if (brightness <= 85) tags.add("moody-lighting");
  else tags.add("balanced-light");
  if (width >= 2000 || height >= 2000) tags.add("high-res");
  if (flags.length === 0) tags.add("sharp");
  const cleanTokens = fileName
    .replace(/\.[^.]+$/, "")
    .split(/[^a-zA-Z0-9]+/)
    .map((t) => t.toLowerCase())
    .filter((t) => t.length >= 3 && !/^\d+$/.test(t))
    .slice(0, 3);
  for (const t of cleanTokens) tags.add(t);
  return Array.from(tags).slice(0, 10);
}

export async function analyzeMediaAsset(params: {
  asset: MediaAsset;
  collectionName?: string;
}): Promise<AIResult> {
  const { asset, collectionName } = params;
  const now = nowIso();
  const flags: QualityFlag[] = [];

  let width = asset.width ?? 1600;
  let height = asset.height ?? 1200;
  let sharpnessScore = 78;
  let exposureScore = 82;
  let brightness = 128;
  let pHash: string | undefined;

  const sourceUrl = asset.thumbnail_url || asset.download_url;
  if (sourceUrl && typeof document !== "undefined") {
    try {
      const img = await loadImage(sourceUrl);
      width = img.naturalWidth || width;
      height = img.naturalHeight || height;

      // Analysis canvas (max 256px for fast Laplacian variance)
      const scale = Math.min(1, 256 / Math.max(width, height));
      const cw = Math.max(16, Math.round(width * scale));
      const ch = Math.max(16, Math.round(height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext("2d");

      if (ctx) {
        ctx.drawImage(img, 0, 0, cw, ch);
        const { data } = ctx.getImageData(0, 0, cw, ch);

        // Compute grayscale array & brightness histogram
        const gray = new Float32Array(cw * ch);
        let lumSum = 0;
        let darkPixels = 0;
        let brightPixels = 0;
        for (let i = 0; i < cw * ch; i++) {
          const idx = i * 4;
          const l = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
          gray[i] = l;
          lumSum += l;
          if (l < 30) darkPixels++;
          if (l > 235) brightPixels++;
        }
        brightness = lumSum / (cw * ch);
        const darkRatio = darkPixels / (cw * ch);
        const brightRatio = brightPixels / (cw * ch);

        // Exposure score (100 optimal around ~125 mean luminance)
        const distFromIdeal = Math.abs(brightness - 125) / 125;
        exposureScore = Math.max(
          15,
          Math.min(100, Math.round(100 - distFromIdeal * 70 - (brightRatio + darkRatio) * 35))
        );
        if (brightness < 60 || darkRatio > 0.45) flags.push("low_light");
        if (brightness > 205 || brightRatio > 0.35) flags.push("overexposed");

        // Sharpness via discrete Laplacian variance
        let lapSum = 0;
        let lapSqSum = 0;
        let count = 0;
        for (let y = 1; y < ch - 1; y++) {
          for (let x = 1; x < cw - 1; x++) {
            const c = gray[y * cw + x];
            const lap =
              gray[(y - 1) * cw + x] +
              gray[(y + 1) * cw + x] +
              gray[y * cw + (x - 1)] +
              gray[y * cw + (x + 1)] -
              4 * c;
            lapSum += lap;
            lapSqSum += lap * lap;
            count++;
          }
        }
        const mean = lapSum / Math.max(1, count);
        const variance = lapSqSum / Math.max(1, count) - mean * mean;
        sharpnessScore = Math.max(
          10,
          Math.min(100, Math.round(Math.log10(Math.max(1, variance)) * 34))
        );
        if (sharpnessScore < 42) flags.push("blur");

        // Average hash (8x8) for duplicate/similarity detection
        const hashCanvas = document.createElement("canvas");
        hashCanvas.width = 8;
        hashCanvas.height = 8;
        const hctx = hashCanvas.getContext("2d");
        if (hctx) {
          hctx.drawImage(img, 0, 0, 8, 8);
          pHash = computeAverageHash(hctx);
        }
      }
    } catch {
      // Fallback safely if image is CORS-restricted or unavailable
      flags.push("low_resolution");
    }
  }

  if (Math.min(width, height) < 600) {
    if (!flags.includes("low_resolution")) flags.push("low_resolution");
  }

  const penalty = flags.length * 8;
  const qualityScore = Math.max(
    10,
    Math.min(100, Math.round(sharpnessScore * 0.55 + exposureScore * 0.45 - penalty))
  );

  const suggestedScene = inferScene(
    width,
    height,
    brightness,
    asset.file_name,
    collectionName
  );
  const tags = generateSmartTags(
    suggestedScene,
    width,
    height,
    brightness,
    flags,
    asset.file_name
  );

  // Estimate face presence hint for group/portrait classification (non-biometric count estimate)
  const estimatedFaces =
    suggestedScene === "Group"
      ? 6
      : suggestedScene === "Family"
      ? 4
      : suggestedScene === "Portraits"
      ? 1
      : 2;

  return {
    id: asset.id,
    studio_id: asset.studio_id,
    event_id: asset.event_id,
    media_asset_id: asset.id,
    quality_score: qualityScore,
    sharpness_score: sharpnessScore,
    exposure_score: exposureScore,
    resolution_width: width,
    resolution_height: height,
    quality_flags: flags,
    perceptual_hash: pHash,
    suggested_scene: suggestedScene,
    tags,
    estimated_faces: estimatedFaces,
    review_status: flags.length > 0 ? "flagged" : "pending",
    published_to_gallery: false,
    analyzed_by: "client_canvas_v1",
    analyzed_at: now,
    updated_at: now,
  };
}

/**
 * Groups visually similar photos (Hamming distance <= 8 on 64-bit aHash)
 * into duplicate_group_id clusters so photographers can review bursts quickly.
 */
export function assignDuplicateGroups(results: AIResult[]): AIResult[] {
  const assigned: Record<string, string> = {};
  let groupIndex = 1;

  for (let i = 0; i < results.length; i++) {
    const a = results[i];
    if (!a.perceptual_hash) continue;
    for (let j = i + 1; j < results.length; j++) {
      const b = results[j];
      if (!b.perceptual_hash) continue;
      if (hammingDistanceHex(a.perceptual_hash, b.perceptual_hash) <= 8) {
        const groupId = assigned[a.id] ?? assigned[b.id] ?? `grp-${groupIndex++}`;
        assigned[a.id] = groupId;
        assigned[b.id] = groupId;
      }
    }
  }

  return results.map((r) => {
    const grp = assigned[r.id];
    if (!grp) return r;
    const flags = r.quality_flags.includes("duplicate_candidate")
      ? r.quality_flags
      : [...r.quality_flags, "duplicate_candidate" as QualityFlag];
    return {
      ...r,
      duplicate_group_id: grp,
      quality_flags: flags,
      review_status: r.review_status === "approved" ? "approved" : "flagged",
    };
  });
}

/**
 * Computes a gentle non-biometric visual similarity score against a guest
 * reference photo strictly in memory inside the browser (never uploaded or
 * stored externally) for Stage 3 preview matching.
 */
export async function computeReferencePreviewHash(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);
    const canvas = document.createElement("canvas");
    canvas.width = 8;
    canvas.height = 8;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";
    ctx.drawImage(img, 0, 0, 8, 8);
    return computeAverageHash(ctx);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
