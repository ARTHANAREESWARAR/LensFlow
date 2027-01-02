/**
 * P3 Advanced Release AI Studio Utilities — Editorial Upgrade
 * -----------------------------------------------------------
 * - Feature #8:  AI Style Transformation (artistic filters & toning)
 * - Feature #11: Cinematic Memory Video (8 cinema themes, opening/closing title cards,
 *                Ken Burns pan+zoom, rich full-sentence AI quotes & WebM export)
 * - Feature #12: Museum Wall-Art Frame Studio (20 event-specific framed print styles,
 *                double-bevel molding, brass corner filigree, wrapped AI quotes & PNG export)
 *
 * 100% browser-native HTML5 Canvas — $0 free tier, instant, high quality.
 */

import { ALL_FRAME_DESIGNS } from "@/lib/ai/frame-templates";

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
  | "champagne_foil"
  | "stadium_spotlight"
  | "championship_gold"
  | "emerald_royal"
  | "velvet_maroon"
  | "sage_botanical"
  | "blush_pearl"
  | "kraft_scrapbook"
  | "warm_walnut"
  | "midnight_silver"
  | "terracotta_clay"
  | "lavender_mist"
  | "cobalt_arena"
  | "temple_bronze"
  | "obsidian_luxe"
  | "coastal_ivory";

export interface WallFrameStyleDef {
  id: FrameStyleId;
  label: string;
  outerColor: string;
  innerBorder: string;
  matColor: string;
  textColor: string;
  accent: string;
  filigree?: boolean;
  category: "all" | "wedding" | "sports" | "birthday" | "baby_shower" | "classic";
}

export const WALL_FRAME_STYLES: WallFrameStyleDef[] = [
  { id: "classic_gold", label: "Classic Gold", outerColor: "#B8893D", innerBorder: "#F0D594", matColor: "#FAF6F0", textColor: "#2C221E", accent: "#B8893D", filigree: true, category: "classic" },
  { id: "matte_black", label: "Matte Black", outerColor: "#111216", innerBorder: "#3A3F4B", matColor: "#F8FAFC", textColor: "#0F172A", accent: "#64748B", category: "classic" },
  { id: "museum_white", label: "Museum White", outerColor: "#E5E7EB", innerBorder: "#FFFFFF", matColor: "#FFFFFF", textColor: "#334155", accent: "#94A3B8", category: "classic" },
  { id: "rosewood", label: "Rosewood", outerColor: "#542222", innerBorder: "#A35A4E", matColor: "#FDF7F2", textColor: "#3B1C19", accent: "#A35A4E", filigree: true, category: "wedding" },
  { id: "champagne_foil", label: "Champagne", outerColor: "#2A241B", innerBorder: "#D4AF6A", matColor: "#171410", textColor: "#F5E6C8", accent: "#D4AF6A", filigree: true, category: "wedding" },
  { id: "velvet_maroon", label: "Velvet Maroon", outerColor: "#3A0F18", innerBorder: "#E2B86B", matColor: "#FAF2EB", textColor: "#3A0F18", accent: "#B8893D", filigree: true, category: "wedding" },
  { id: "temple_bronze", label: "Temple Bronze", outerColor: "#4A2E14", innerBorder: "#E4B85F", matColor: "#FFF9EE", textColor: "#3A220E", accent: "#C9963A", filigree: true, category: "wedding" },
  { id: "stadium_spotlight", label: "Stadium Dark", outerColor: "#0B1424", innerBorder: "#38BDF8", matColor: "#0F1D36", textColor: "#F8FAFC", accent: "#38BDF8", category: "sports" },
  { id: "championship_gold", label: "Champion Gold", outerColor: "#121214", innerBorder: "#F5B83D", matColor: "#1C1A16", textColor: "#FFF3D6", accent: "#F5B83D", filigree: true, category: "sports" },
  { id: "cobalt_arena", label: "Cobalt Arena", outerColor: "#0A1A36", innerBorder: "#60A5FA", matColor: "#F8FAFC", textColor: "#0F172A", accent: "#2563EB", category: "sports" },
  { id: "emerald_royal", label: "Emerald Royal", outerColor: "#0E2822", innerBorder: "#DFB86B", matColor: "#F4F7F5", textColor: "#0E2822", accent: "#1F6E57", filigree: true, category: "wedding" },
  { id: "kraft_scrapbook", label: "Kraft Editorial", outerColor: "#8A6A46", innerBorder: "#D9BFA0", matColor: "#EFE6D8", textColor: "#2C2017", accent: "#A87039", category: "birthday" },
  { id: "terracotta_clay", label: "Terracotta", outerColor: "#9A4A35", innerBorder: "#E8B09A", matColor: "#FBF3EE", textColor: "#3B1E16", accent: "#B85C42", category: "birthday" },
  { id: "warm_walnut", label: "Warm Walnut", outerColor: "#4E3524", innerBorder: "#B68F68", matColor: "#F9F4EC", textColor: "#2E2016", accent: "#946B45", category: "classic" },
  { id: "sage_botanical", label: "Sage Botanical", outerColor: "#4E634D", innerBorder: "#B8CCB6", matColor: "#F4F7F3", textColor: "#243023", accent: "#5F7B5D", category: "baby_shower" },
  { id: "blush_pearl", label: "Blush Pearl", outerColor: "#B87A8B", innerBorder: "#F0D3DB", matColor: "#FDF7F9", textColor: "#3B222A", accent: "#C47A8F", filigree: true, category: "baby_shower" },
  { id: "lavender_mist", label: "Lavender Mist", outerColor: "#5E4F7D", innerBorder: "#CFC4E6", matColor: "#F8F6FC", textColor: "#2C233D", accent: "#7E6BA8", category: "baby_shower" },
  { id: "midnight_silver", label: "Midnight Silver", outerColor: "#141824", innerBorder: "#CBD5E1", matColor: "#0F131D", textColor: "#F1F5F9", accent: "#CBD5E1", category: "sports" },
  { id: "obsidian_luxe", label: "Obsidian Luxe", outerColor: "#0A0C10", innerBorder: "#D4AF6A", matColor: "#14161D", textColor: "#FFF3D9", accent: "#D4AF6A", filigree: true, category: "classic" },
  { id: "coastal_ivory", label: "Coastal Ivory", outerColor: "#6B8E9B", innerBorder: "#D6E5EA", matColor: "#F7FAFB", textColor: "#1F333B", accent: "#557D8C", category: "birthday" },
];

/** Picks the #1 AI-matched wall-art frame style for an event name/type. */
export function getRecommendedFrameForEvent(eventName: string, eventType?: string): FrameStyleId {
  const hay = `${eventName} ${eventType ?? ""}`.toLowerCase();
  if (/cricket|match|sport|tournament|football|trophy|cup|stadium/.test(hay)) {
    return "championship_gold";
  }
  if (/baby|shower|cradle|naming|newborn|maternity/.test(hay)) return "sage_botanical";
  if (/birth|bday|cake|party/.test(hay)) return "kraft_scrapbook";
  if (/engage|ring|roka/.test(hay)) return "blush_pearl";
  if (/haldi|mehendi|sangeet/.test(hay)) return "temple_bronze";
  if (/wed|marriage|nikah|shaadi|reception/.test(hay)) return "velvet_maroon";
  if (/grad|convoc/.test(hay)) return "obsidian_luxe";
  return "classic_gold";
}

/* -------------------------------------------------------------------------- */
/* Cinema Memory Video Themes (Feature #11)                                   */
/* -------------------------------------------------------------------------- */

export type VideoReelThemeId =
  | "golden_doc"
  | "stadium_hype"
  | "royal_wedding"
  | "kodak_8mm"
  | "botanical_love"
  | "midnight_noir"
  | "haldi_sun"
  | "birthday_pop";

export interface VideoReelThemeDef {
  id: VideoReelThemeId;
  label: string;
  bg: string;
  accent: string;
  glow: string;
  text: string;
  subText: string;
  filter: string;
}

export const VIDEO_REEL_THEMES: VideoReelThemeDef[] = [
  { id: "golden_doc", label: "Golden Film", bg: "#0D0A07", accent: "#F5B84B", glow: "rgba(245,184,75,0.22)", text: "#FFF8EB", subText: "#F5B84B", filter: "contrast(1.06) saturate(1.1) sepia(0.08)" },
  { id: "stadium_hype", label: "Stadium Hype", bg: "#070D19", accent: "#38BDF8", glow: "rgba(56,189,248,0.24)", text: "#FFFFFF", subText: "#7DD3FC", filter: "contrast(1.14) saturate(1.18)" },
  { id: "royal_wedding", label: "Royal Wedding", bg: "#1B070C", accent: "#E2B86B", glow: "rgba(226,184,107,0.22)", text: "#FFF4E0", subText: "#E2B86B", filter: "contrast(1.05) saturate(1.12) sepia(0.1)" },
  { id: "kodak_8mm", label: "Warm Kodak", bg: "#14100C", accent: "#E59A4B", glow: "rgba(229,154,75,0.2)", text: "#FFF3DE", subText: "#F0BA78", filter: "sepia(0.28) contrast(1.08) brightness(1.02)" },
  { id: "botanical_love", label: "Botanical", bg: "#0C140E", accent: "#86EFAC", glow: "rgba(134,239,172,0.18)", text: "#F2FAF4", subText: "#A7F3C2", filter: "contrast(1.03) saturate(1.06)" },
  { id: "midnight_noir", label: "Cinema Noir", bg: "#08080A", accent: "#E5E7EB", glow: "rgba(229,231,235,0.14)", text: "#FFFFFF", subText: "#D1D5DB", filter: "grayscale(1) contrast(1.22)" },
  { id: "haldi_sun", label: "Haldi Sun", bg: "#1C1204", accent: "#FBBF24", glow: "rgba(251,191,36,0.26)", text: "#FFF9E6", subText: "#FCD34D", filter: "saturate(1.22) contrast(1.06) brightness(1.04)" },
  { id: "birthday_pop", label: "Party Pop", bg: "#120B1C", accent: "#F472B6", glow: "rgba(244,114,182,0.24)", text: "#FFFFFF", subText: "#F9A8D4", filter: "saturate(1.18) contrast(1.08)" },
];

export function getRecommendedVideoTheme(eventName: string, eventType?: string): VideoReelThemeId {
  const hay = `${eventName} ${eventType ?? ""}`.toLowerCase();
  if (/cricket|match|sport|tournament|football|trophy|stadium/.test(hay)) return "stadium_hype";
  if (/wed|marriage|nikah|shaadi|reception/.test(hay)) return "royal_wedding";
  if (/haldi|mehendi|sangeet/.test(hay)) return "haldi_sun";
  if (/birth|bday|party/.test(hay)) return "birthday_pop";
  if (/baby|shower|garden/.test(hay)) return "botanical_love";
  return "golden_doc";
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawWrappedQuote(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  startY: number,
  maxW: number,
  lineH: number,
  maxLines = 2
) {
  ctx.textAlign = "center";
  const words = text.split(/\s+/);
  let line = "";
  const lines: string[] = [];
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((ln, i) => {
    ctx.fillText(ln, cx, startY + i * lineH);
  });
  return Math.min(lines.length, maxLines);
}

function drawCornerFiligree(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  const s = 26;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  // Top-left
  ctx.beginPath();
  ctx.moveTo(x, y + s);
  ctx.lineTo(x, y);
  ctx.lineTo(x + s, y);
  // Top-right
  ctx.moveTo(x + w - s, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + s);
  // Bottom-left
  ctx.moveTo(x, y + h - s);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x + s, y + h);
  // Bottom-right
  ctx.moveTo(x + w - s, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w, y + h - s);
  ctx.stroke();
  ctx.restore();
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

/** Feature #12: Renders a museum-grade framed wall-art print PNG with double bevel, filigree & wrapped AI quote. */
export async function renderFramedPhotoDataUrl(params: {
  imageUrl: string;
  frameId: FrameStyleId | string;
  matWidthPx?: number;
  title: string;
  quote: string;
  dateLabel?: string;
}): Promise<string> {
  const { imageUrl, frameId, matWidthPx = 86, title, quote, dateLabel } = params;
  const spec =
    WALL_FRAME_STYLES.find((f) => f.id === frameId) ??
    ALL_FRAME_DESIGNS.find((f) => f.id === frameId) ??
    WALL_FRAME_STYLES[0];
  const img = await loadImg(imageUrl);
  if (!img || !img.naturalWidth || !img.naturalHeight) return "";

  const frameThick = 50;
  const footerExtra = 128;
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

  // Outer molding frame with subtle wood/metallic sheen gradient
  const outerGrad = ctx.createLinearGradient(0, 0, canvasW, canvasH);
  outerGrad.addColorStop(0, spec.outerColor);
  outerGrad.addColorStop(0.5, spec.innerBorder);
  outerGrad.addColorStop(1, spec.outerColor);
  ctx.fillStyle = spec.outerColor;
  ctx.fillRect(0, 0, canvasW, canvasH);
  ctx.save();
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = outerGrad;
  ctx.fillRect(0, 0, canvasW, canvasH);
  ctx.restore();

  // Double-bevel metallic inner rim
  ctx.strokeStyle = spec.innerBorder;
  ctx.lineWidth = 6;
  ctx.strokeRect(
    frameThick - 6,
    frameThick - 6,
    canvasW - (frameThick - 6) * 2,
    canvasH - (frameThick - 6) * 2
  );

  // Museum mat board
  ctx.fillStyle = spec.matColor;
  ctx.fillRect(frameThick, frameThick, canvasW - frameThick * 2, canvasH - frameThick * 2);

  // Optional corner filigree ornament on luxury frames
  if (spec.filigree) {
    drawCornerFiligree(
      ctx,
      frameThick + 18,
      frameThick + 18,
      canvasW - (frameThick + 18) * 2,
      canvasH - (frameThick + 18) * 2,
      spec.accent
    );
  }

  // Photo recess shadow
  const px = frameThick + matWidthPx;
  const py = frameThick + matWidthPx;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.28)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = "#000000";
  ctx.fillRect(px, py, innerW, innerH);
  ctx.restore();

  // Photo itself (100% uncropped natural ratio!)
  ctx.drawImage(img, px, py, innerW, innerH);

  // Hairline mat bevel around photo opening
  ctx.strokeStyle = spec.innerBorder;
  ctx.lineWidth = 3;
  ctx.strokeRect(px - 3, py - 3, innerW + 6, innerH + 6);

  // Elegant engraved museum caption plate on bottom mat
  const plateTop = py + innerH + 46;
  ctx.fillStyle = spec.textColor;
  ctx.textAlign = "center";
  ctx.font = "bold 30px Georgia, serif";
  ctx.fillText(title, canvasW / 2, plateTop);

  // Accent divider rule
  ctx.strokeStyle = spec.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(canvasW / 2 - 44, plateTop + 14);
  ctx.lineTo(canvasW / 2 + 44, plateTop + 14);
  ctx.stroke();

  // Wrapped full-sentence AI quote
  ctx.save();
  ctx.globalAlpha = 0.84;
  ctx.fillStyle = spec.textColor;
  ctx.font = "italic 19px Georgia, serif";
  const lineCount = drawWrappedQuote(
    ctx,
    `“${quote}”`,
    canvasW / 2,
    plateTop + 42,
    Math.max(320, innerW - 24),
    26,
    2
  );
  if (dateLabel) {
    ctx.globalAlpha = 0.6;
    ctx.font = "bold 13px 'Courier New', monospace";
    ctx.fillText(dateLabel.toUpperCase(), canvasW / 2, plateTop + 46 + lineCount * 26 + 6);
  }
  ctx.restore();

  return canvas.toDataURL("image/png");
}

/**
 * Feature #11: Records a themed Cinema Memory Video (.webm) with:
 * - Opening cinema title card
 * - Smooth Ken Burns pan + zoom per slide
 * - Light-leak / ambient theme glow
 * - Full-sentence AI quote lower-third
 * - Closing studio end card
 */
export async function recordMemoryVideoWebm(params: {
  imageUrls: string[];
  title: string;
  quote: string;
  studioName: string;
  themeId?: VideoReelThemeId;
  dateLabel?: string;
  onProgress?: (pct: number) => void;
}): Promise<Blob | null> {
  if (typeof document === "undefined" || typeof MediaRecorder === "undefined") {
    return null;
  }

  const {
    imageUrls,
    title,
    quote,
    studioName,
    themeId = "golden_doc",
    dateLabel,
    onProgress,
  } = params;
  const theme = VIDEO_REEL_THEMES.find((t) => t.id === themeId) ?? VIDEO_REEL_THEMES[0];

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
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 3_500_000 });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const donePromise = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: "video/webm" }));
  });

  recorder.start();

  const introMs = 1600;
  const perSlideMs = 2400;
  const outroMs = 1500;
  const totalMs = introMs + perSlideMs * imgs.length + outroMs;
  const fps = 24;
  const frameMs = 1000 / fps;
  let elapsed = 0;

  while (elapsed < totalMs) {
    // 1. Opening Cinema Title Card
    if (elapsed < introMs) {
      const t = elapsed / introMs;
      ctx.fillStyle = theme.bg;
      ctx.fillRect(0, 0, width, height);

      const g = ctx.createRadialGradient(width / 2, height / 2, 40, width / 2, height / 2, 520);
      g.addColorStop(0, theme.glow);
      g.addColorStop(1, "transparent");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 2;
      ctx.globalAlpha = Math.min(1, t * 1.6);
      ctx.strokeRect(48, 48, width - 96, height - 96);

      ctx.fillStyle = theme.subText;
      ctx.textAlign = "center";
      ctx.font = "bold 18px 'Courier New', monospace";
      ctx.fillText((dateLabel || "CINEMA HIGHLIGHT REEL").toUpperCase(), width / 2, height / 2 - 58);

      ctx.fillStyle = theme.text;
      ctx.font = "italic bold 66px Georgia, serif";
      ctx.fillText(title, width / 2, height / 2 + 12);

      ctx.fillStyle = theme.subText;
      ctx.font = "18px Georgia, serif";
      ctx.fillText(`Presented by ${studioName}`, width / 2, height / 2 + 64);
      ctx.globalAlpha = 1;
    } else if (elapsed >= introMs + perSlideMs * imgs.length) {
      // 3. Closing End Card
      const localT = (elapsed - introMs - perSlideMs * imgs.length) / outroMs;
      ctx.fillStyle = theme.bg;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = Math.min(1, localT * 1.8);
      ctx.fillStyle = theme.text;
      ctx.textAlign = "center";
      ctx.font = "italic 34px Georgia, serif";
      drawWrappedQuote(ctx, `“${quote}”`, width / 2, height / 2 - 22, 820, 46, 3);
      ctx.fillStyle = theme.subText;
      ctx.font = "bold 18px 'Courier New', monospace";
      ctx.fillText(studioName.toUpperCase(), width / 2, height - 86);
      ctx.globalAlpha = 1;
    } else {
      // 2. Photo Slides with Alternating Ken Burns Pan + Zoom
      const slideElapsed = elapsed - introMs;
      const idx = Math.min(imgs.length - 1, Math.floor(slideElapsed / perSlideMs));
      const localT = (slideElapsed % perSlideMs) / perSlideMs;
      const img = imgs[idx];

      ctx.fillStyle = theme.bg;
      ctx.fillRect(0, 0, width, height);
      ctx.save();
      ctx.filter = `blur(22px) brightness(0.45) ${theme.filter}`;
      const bgScale =
        Math.max(width / (img.naturalWidth || 1), height / (img.naturalHeight || 1)) * 1.1;
      const bw = (img.naturalWidth || 1) * bgScale;
      const bh = (img.naturalHeight || 1) * bgScale;
      ctx.drawImage(img, (width - bw) / 2, (height - bh) / 2, bw, bh);
      ctx.restore();

      // Subtle ambient theme light leak
      const leak = ctx.createRadialGradient(
        idx % 2 === 0 ? width * 0.2 : width * 0.8,
        height * 0.2,
        20,
        width * 0.5,
        height * 0.5,
        720
      );
      leak.addColorStop(0, theme.glow);
      leak.addColorStop(1, "transparent");
      ctx.fillStyle = leak;
      ctx.fillRect(0, 0, width, height);

      // Alternating Ken Burns zoom + gentle horizontal drift
      const zoom = 1.0 + localT * 0.07;
      const driftX = (idx % 2 === 0 ? 1 : -1) * (localT - 0.5) * 18;
      const fitScale =
        Math.min((width * 0.78) / (img.naturalWidth || 1), (height * 0.74) / (img.naturalHeight || 1)) *
        zoom;
      const fw = (img.naturalWidth || 1) * fitScale;
      const fh = (img.naturalHeight || 1) * fitScale;
      const fx = (width - fw) / 2 + driftX;
      const fy = (height - fh) / 2 - 22;

      ctx.fillStyle = "rgba(0,0,0,0.48)";
      ctx.fillRect(fx + 10, fy + 12, fw, fh);
      ctx.fillStyle = "#FFFDF9";
      ctx.fillRect(fx - 8, fy - 8, fw + 16, fh + 16);

      ctx.save();
      ctx.filter = theme.filter;
      ctx.drawImage(img, fx, fy, fw, fh);
      ctx.restore();

      // Crossfade edges
      if (localT < 0.14) {
        ctx.fillStyle = `rgba(8,10,16,${(1 - localT / 0.14) * 0.78})`;
        ctx.fillRect(0, 0, width, height);
      } else if (localT > 0.86) {
        ctx.fillStyle = `rgba(8,10,16,${((localT - 0.86) / 0.14) * 0.78})`;
        ctx.fillRect(0, 0, width, height);
      }

      // Cinema lower-third bar with rich quote
      ctx.fillStyle = "rgba(6,8,14,0.68)";
      ctx.fillRect(0, height - 102, width, 102);
      ctx.fillStyle = theme.accent;
      ctx.fillRect(0, height - 102, width, 2);

      ctx.fillStyle = theme.text;
      ctx.textAlign = "center";
      ctx.font = "bold 24px Georgia, serif";
      ctx.fillText(title, width / 2, height - 66);

      ctx.fillStyle = theme.subText;
      ctx.font = "italic 16px Georgia, serif";
      drawWrappedQuote(ctx, `“${quote}”`, width / 2, height - 38, width - 160, 22, 1);
    }

    onProgress?.(Math.min(99, Math.round((elapsed / totalMs) * 100)));
    await new Promise((r) => setTimeout(r, frameMs));
    elapsed += frameMs;
  }

  recorder.stop();
  onProgress?.(100);
  return donePromise;
}
