/**
 * P3 Advanced Release AI Studio Utilities
 * ---------------------------------------
 * - Feature #8:  AI Style Transformation (artistic filters & toning)
 * - Feature #11: Cinematic Memory Video (Ken Burns canvas slideshow + WebM export)
 * - Feature #12: Photo Frame Designer (wall-art matted frames + PNG export)
 *
 * 100% browser-native HTML5 Canvas — $0 free tier, instant, high quality.
 */

export type ArtTransformStyleId =
  | "none"
  | "cinema_noir"
  | "vintage_film"
  | "oil_glow"
  | "dreamy_matte"
  | "vibrant_cinema";

export const ART_TRANSFORM_STYLES: {
  id: ArtTransformStyleId;
  label: string;
}[] = [
  { id: "none", label: "Standard" },
  { id: "cinema_noir", label: "Cinema Noir" },
  { id: "vintage_film", label: "Vintage Film" },
  { id: "oil_glow", label: "Painterly Glow" },
  { id: "dreamy_matte", label: "Dreamy Matte" },
  { id: "vibrant_cinema", label: "Vibrant Cinema" },
];

export type FrameStyleId =
  | "classic_gold"
  | "matte_black"
  | "museum_white"
  | "rosewood"
  | "champagne_foil";

export const WALL_FRAME_STYLES: {
  id: FrameStyleId;
  label: string;
  outerColor: string;
  innerBorder: string;
  matColor: string;
  textColor: string;
}[] = [
  {
    id: "classic_gold",
    label: "Classic Gold",
    outerColor: "#B8893D",
    innerBorder: "#F0D594",
    matColor: "#FAF6F0",
    textColor: "#2C221E",
  },
  {
    id: "matte_black",
    label: "Matte Black",
    outerColor: "#111216",
    innerBorder: "#3A3F4B",
    matColor: "#F8FAFC",
    textColor: "#0F172A",
  },
  {
    id: "museum_white",
    label: "Museum White",
    outerColor: "#E5E7EB",
    innerBorder: "#FFFFFF",
    matColor: "#FFFFFF",
    textColor: "#334155",
  },
  {
    id: "rosewood",
    label: "Rosewood",
    outerColor: "#542222",
    innerBorder: "#8A453B",
    matColor: "#FDF7F2",
    textColor: "#3B1C19",
  },
  {
    id: "champagne_foil",
    label: "Champagne",
    outerColor: "#2A241B",
    innerBorder: "#D4AF6A",
    matColor: "#171410",
    textColor: "#F5E6C8",
  },
];

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Feature #8: Applies an artistic AI Style Transformation onto an image. */
export async function applyArtStyleTransform(
  sourceUrl: string,
  styleId: ArtTransformStyleId
): Promise<string> {
  if (styleId === "none") return sourceUrl;
  const img = await loadImg(sourceUrl);
  if (!img || !img.naturalWidth || !img.naturalHeight) return sourceUrl;

  const maxEdge = 1280;
  const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return sourceUrl;

  if (styleId === "cinema_noir") {
    ctx.filter = "grayscale(1) contrast(1.24) brightness(1.04)";
  } else if (styleId === "vintage_film") {
    ctx.filter = "sepia(0.38) contrast(1.06) brightness(1.02) saturate(0.92)";
  } else if (styleId === "oil_glow") {
    ctx.filter = "contrast(1.14) saturate(1.32) brightness(1.06)";
  } else if (styleId === "dreamy_matte") {
    ctx.filter = "contrast(0.92) brightness(1.08) saturate(0.9)";
  } else if (styleId === "vibrant_cinema") {
    ctx.filter = "contrast(1.18) saturate(1.36) brightness(1.03)";
  }

  ctx.drawImage(img, 0, 0, w, h);
  ctx.filter = "none";

  if (styleId === "oil_glow") {
    // Soft bloom veil for painterly depth
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.filter = "blur(10px)";
    ctx.drawImage(canvas, 0, 0, w, h);
    ctx.restore();
  } else if (styleId === "dreamy_matte") {
    ctx.fillStyle = "rgba(255, 240, 246, 0.12)";
    ctx.fillRect(0, 0, w, h);
  } else if (styleId === "cinema_noir" || styleId === "vintage_film") {
    const vig = ctx.createRadialGradient(
      w * 0.5,
      h * 0.5,
      Math.min(w, h) * 0.3,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.72
    );
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(0,0,0,0.44)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  return canvas.toDataURL("image/jpeg", 0.88);
}

/** Feature #12: Renders a framed wall-art print PNG with custom mat border & quote. */
export async function renderFramedPhotoDataUrl(params: {
  imageUrl: string;
  frameId: FrameStyleId;
  matWidthPx?: number;
  title: string;
  quote: string;
}): Promise<string> {
  const { imageUrl, frameId, matWidthPx = 86, title, quote } = params;
  const spec = WALL_FRAME_STYLES.find((f) => f.id === frameId) ?? WALL_FRAME_STYLES[0];
  const img = await loadImg(imageUrl);
  if (!img || !img.naturalWidth || !img.naturalHeight) return "";

  const frameThick = 46;
  const footerExtra = 78;
  const maxInner = 980;
  const scale = Math.min(1, maxInner / Math.max(img.naturalWidth, img.naturalHeight));
  const innerW = Math.round(img.naturalWidth * scale);
  const innerH = Math.round(img.naturalHeight * scale);

  const canvasW = innerW + (matWidthPx + frameThick) * 2;
  const canvasH = innerH + (matWidthPx + frameThick) * 2 + footerExtra;

  const canvas = document.createElement("canvas");
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  // Outer molding frame
  ctx.fillStyle = spec.outerColor;
  ctx.fillRect(0, 0, canvasW, canvasH);

  // Subtle metallic/bevel inner rim
  ctx.strokeStyle = spec.innerBorder;
  ctx.lineWidth = 5;
  ctx.strokeRect(frameThick - 4, frameThick - 4, canvasW - (frameThick - 4) * 2, canvasH - (frameThick - 4) * 2);

  // Mat board
  ctx.fillStyle = spec.matColor;
  ctx.fillRect(frameThick, frameThick, canvasW - frameThick * 2, canvasH - frameThick * 2);

  // Photo recess shadow
  const px = frameThick + matWidthPx;
  const py = frameThick + matWidthPx;
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.fillRect(px + 4, py + 4, innerW, innerH);

  // Photo itself (100% uncropped natural ratio!)
  ctx.drawImage(img, px, py, innerW, innerH);

  // Subtle hairline around mat opening
  ctx.strokeStyle = spec.innerBorder;
  ctx.lineWidth = 2;
  ctx.strokeRect(px - 2, py - 2, innerW + 4, innerH + 4);

  // Museum caption plate on bottom mat
  ctx.fillStyle = spec.textColor;
  ctx.textAlign = "center";
  ctx.font = "bold 26px Georgia, serif";
  ctx.fillText(title, canvasW / 2, py + innerH + 48);

  ctx.globalAlpha = 0.78;
  ctx.font = "italic 19px Georgia, serif";
  ctx.fillText(`“${quote}”`, canvasW / 2, py + innerH + 80);
  ctx.globalAlpha = 1;

  return canvas.toDataURL("image/png");
}

/**
 * Feature #11: Records a smooth Ken Burns Cinematic Memory Video (.webm)
 * directly in the browser using Canvas + MediaRecorder!
 */
export async function recordMemoryVideoWebm(params: {
  imageUrls: string[];
  title: string;
  quote: string;
  studioName: string;
  onProgress?: (pct: number) => void;
}): Promise<Blob | null> {
  if (typeof document === "undefined" || typeof MediaRecorder === "undefined") {
    return null;
  }

  const { imageUrls, title, quote, studioName, onProgress } = params;
  const imgs = (await Promise.all(imageUrls.slice(0, 8).map((u) => loadImg(u)))).filter(
    (x): x is HTMLImageElement => Boolean(x)
  );
  if (imgs.length === 0) return null;

  const width = 1280;
  const height = 720;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const stream = canvas.captureStream(24);
  const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
    ? "video/webm;codecs=vp9"
    : "video/webm";
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 3_000_000 });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const donePromise = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: "video/webm" }));
  });

  recorder.start();

  const perSlideMs = 2400;
  const totalMs = perSlideMs * imgs.length;
  const fps = 24;
  const frameMs = 1000 / fps;
  let elapsed = 0;

  while (elapsed < totalMs) {
    const idx = Math.min(imgs.length - 1, Math.floor(elapsed / perSlideMs));
    const localT = (elapsed % perSlideMs) / perSlideMs;
    const img = imgs[idx];

    // Blurred atmospheric background
    ctx.fillStyle = "#080A10";
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.filter = "blur(20px) brightness(0.55)";
    const bgScale = Math.max(width / (img.naturalWidth || 1), height / (img.naturalHeight || 1)) * 1.1;
    const bw = (img.naturalWidth || 1) * bgScale;
    const bh = (img.naturalHeight || 1) * bgScale;
    ctx.drawImage(img, (width - bw) / 2, (height - bh) / 2, bw, bh);
    ctx.restore();

    // Smooth Ken Burns zoom-in foreground frame
    const zoom = 1.0 + localT * 0.06;
    const fitScale = Math.min((width * 0.78) / (img.naturalWidth || 1), (height * 0.78) / (img.naturalHeight || 1)) * zoom;
    const fw = (img.naturalWidth || 1) * fitScale;
    const fh = (img.naturalHeight || 1) * fitScale;
    const fx = (width - fw) / 2;
    const fy = (height - fh) / 2 - 14;

    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(fx + 8, fy + 10, fw, fh);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(fx - 8, fy - 8, fw + 16, fh + 16);
    ctx.drawImage(img, fx, fy, fw, fh);

    // Subtle fade-in/out edge
    if (localT < 0.14) {
      ctx.fillStyle = `rgba(8,10,16,${(1 - localT / 0.14) * 0.75})`;
      ctx.fillRect(0, 0, width, height);
    } else if (localT > 0.86) {
      ctx.fillStyle = `rgba(8,10,16,${((localT - 0.86) / 0.14) * 0.75})`;
      ctx.fillRect(0, 0, width, height);
    }

    // Bottom cinematic title & quote ribbon
    ctx.fillStyle = "rgba(8,10,16,0.58)";
    ctx.fillRect(0, height - 86, width, 86);
    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.font = "bold 26px Georgia, serif";
    ctx.fillText(title, width / 2, height - 46);
    ctx.fillStyle = "#FBBF24";
    ctx.font = "italic 18px Georgia, serif";
    ctx.fillText(`“${quote}”  ·  ${studioName}`, width / 2, height - 18);

    onProgress?.(Math.min(99, Math.round((elapsed / totalMs) * 100)));
    await new Promise((r) => setTimeout(r, frameMs));
    elapsed += frameMs;
  }

  recorder.stop();
  onProgress?.(100);
  return donePromise;
}
