/**
 * P2 AI Memory Utilities (Feature #6 Background Enhancement + Feature #10 Photo Collage)
 * ------------------------------------------------------------------------------------
 * Pure client-side HTML5 Canvas generators — $0 free tier, instant, high quality.
 */

import {
  computeSmartCropRect,
  detectSmartFocusPoint,
  type SmartFocusPoint,
} from "@/lib/album/face-crop";

export type BackgroundEnhanceMode =
  | "natural"
  | "soft_bokeh"
  | "golden_warm"
  | "studio_crisp";

export const BACKGROUND_ENHANCE_MODES: {
  id: BackgroundEnhanceMode;
  label: string;
  desc: string;
}[] = [
  { id: "natural", label: "Natural", desc: "Balanced exposure & color" },
  { id: "soft_bokeh", label: "Soft Bokeh", desc: "Gentle vignette & glow" },
  { id: "golden_warm", label: "Golden Warm", desc: "Rich sunset warmth" },
  { id: "studio_crisp", label: "Studio Crisp", desc: "High-clarity contrast" },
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

/** Applies a chosen creative background enhancement mood onto an image data URL. */
export async function applyBackgroundEnhanceMode(
  sourceUrl: string,
  mode: BackgroundEnhanceMode
): Promise<string> {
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

  if (mode === "golden_warm") {
    ctx.filter = "brightness(1.06) contrast(1.08) saturate(1.18) sepia(0.14)";
  } else if (mode === "studio_crisp") {
    ctx.filter = "brightness(1.03) contrast(1.16) saturate(1.06)";
  } else if (mode === "soft_bokeh") {
    ctx.filter = "brightness(1.05) contrast(1.06) saturate(1.12)";
  } else {
    ctx.filter = "brightness(1.04) contrast(1.06) saturate(1.1)";
  }

  ctx.drawImage(img, 0, 0, w, h);
  ctx.filter = "none";

  // Subtle background lighting & vignette treatment so subject pops forward
  if (mode === "soft_bokeh") {
    const vig = ctx.createRadialGradient(
      w * 0.5,
      h * 0.42,
      Math.min(w, h) * 0.25,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.72
    );
    vig.addColorStop(0, "rgba(255,245,220,0.08)");
    vig.addColorStop(1, "rgba(12,10,18,0.46)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  } else if (mode === "golden_warm") {
    const glow = ctx.createLinearGradient(0, 0, w, h);
    glow.addColorStop(0, "rgba(255,196,102,0.12)");
    glow.addColorStop(1, "rgba(120,56,22,0.14)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  } else if (mode === "studio_crisp") {
    const vig = ctx.createRadialGradient(
      w * 0.5,
      h * 0.45,
      Math.min(w, h) * 0.34,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.75
    );
    vig.addColorStop(0, "rgba(255,255,255,0.03)");
    vig.addColorStop(1, "rgba(8,12,24,0.34)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  return canvas.toDataURL("image/jpeg", 0.88);
}

export type CollageLayoutId = "grid_2x2" | "strip_3" | "hero_3" | "story_6";
export type CollageThemeId = "obsidian" | "ivory" | "gold";

export const COLLAGE_LAYOUTS: { id: CollageLayoutId; label: string; slots: number }[] = [
  { id: "grid_2x2", label: "2×2 Classic", slots: 4 },
  { id: "strip_3", label: "3-Strip", slots: 3 },
  { id: "hero_3", label: "Hero + 2", slots: 3 },
  { id: "story_6", label: "3×2 Story", slots: 6 },
];

export const COLLAGE_THEMES: {
  id: CollageThemeId;
  label: string;
  bg: string;
  frame: string;
  text: string;
  accent: string;
}[] = [
  {
    id: "obsidian",
    label: "Obsidian",
    bg: "#0A0C12",
    frame: "#1F2430",
    text: "#FFFFFF",
    accent: "#F59E0B",
  },
  {
    id: "ivory",
    label: "Ivory",
    bg: "#FAF6F0",
    frame: "#FFFFFF",
    text: "#2C221E",
    accent: "#B8893D",
  },
  {
    id: "gold",
    label: "Royal Gold",
    bg: "#16110B",
    frame: "#D4AF6A",
    text: "#FFF8EB",
    accent: "#D4AF6A",
  },
];

function drawSmartCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  focus: SmartFocusPoint
) {
  const natW = img.naturalWidth || 1;
  const natH = img.naturalHeight || 1;
  const natRatio = natW / natH;
  const boxRatio = w / h;
  const mismatch = Math.max(natRatio / boxRatio, boxRatio / natRatio);

  if (mismatch > 2.05) {
    // Extreme tall/wide photo: soft blurred echo backdrop + uncropped fit so ZERO face/body is ever lost!
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.filter = "blur(18px) brightness(0.7)";
    const bgScale = Math.max(w / natW, h / natH) * 1.1;
    const bw = natW * bgScale;
    const bh = natH * bgScale;
    ctx.drawImage(img, x + (w - bw) / 2, y + (h - bh) / 2, bw, bh);
    ctx.filter = "none";

    const fitScale = Math.min(w / natW, h / natH);
    const fw = natW * fitScale;
    const fh = natH * fitScale;
    ctx.drawImage(img, x + (w - fw) / 2, y + (h - fh) / 2, fw, fh);
    ctx.restore();
    return;
  }

  const { sx, sy, sw, sh } = computeSmartCropRect(natW, natH, w, h, focus);
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

/** Generates a crisp downloadable PNG collage directly in the browser. */
export async function renderCollageDataUrl(params: {
  imageUrls: string[];
  layout: CollageLayoutId;
  theme: CollageThemeId;
  title: string;
  quote: string;
}): Promise<string> {
  const { imageUrls, layout, theme, title, quote } = params;
  const palette = COLLAGE_THEMES.find((t) => t.id === theme) ?? COLLAGE_THEMES[0];

  const width = 1600;
  const height = 1120;
  const pad = 56;
  const gap = 22;
  const footerH = 110;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle accent border
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  const areaX = pad;
  const areaY = pad;
  const areaW = width - pad * 2;
  const areaH = height - pad * 2 - footerH;

  let rects: { x: number; y: number; w: number; h: number }[] = [];
  if (layout === "grid_2x2") {
    const cw = (areaW - gap) / 2;
    const ch = (areaH - gap) / 2;
    rects = [
      { x: areaX, y: areaY, w: cw, h: ch },
      { x: areaX + cw + gap, y: areaY, w: cw, h: ch },
      { x: areaX, y: areaY + ch + gap, w: cw, h: ch },
      { x: areaX + cw + gap, y: areaY + ch + gap, w: cw, h: ch },
    ];
  } else if (layout === "strip_3") {
    const cw = (areaW - gap * 2) / 3;
    rects = [
      { x: areaX, y: areaY, w: cw, h: areaH },
      { x: areaX + cw + gap, y: areaY, w: cw, h: areaH },
      { x: areaX + (cw + gap) * 2, y: areaY, w: cw, h: areaH },
    ];
  } else if (layout === "hero_3") {
    const lw = areaW * 0.6;
    const rw = areaW - lw - gap;
    const rh = (areaH - gap) / 2;
    rects = [
      { x: areaX, y: areaY, w: lw, h: areaH },
      { x: areaX + lw + gap, y: areaY, w: rw, h: rh },
      { x: areaX + lw + gap, y: areaY + rh + gap, w: rw, h: rh },
    ];
  } else {
    const cw = (areaW - gap * 2) / 3;
    const ch = (areaH - gap) / 2;
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        rects.push({
          x: areaX + c * (cw + gap),
          y: areaY + r * (ch + gap),
          w: cw,
          h: ch,
        });
      }
    }
  }

  const imgs = await Promise.all(
    imageUrls.map(async (u, i) => {
      const img = await loadImg(u);
      if (!img) return null;
      const focus = await detectSmartFocusPoint(`collage_${i}_${u.slice(-24)}`, img);
      return { img, focus };
    })
  );
  const validImgs = imgs.filter(
    (x): x is { img: HTMLImageElement; focus: SmartFocusPoint } => Boolean(x)
  );

  rects.forEach((rect, idx) => {
    ctx.fillStyle = palette.frame;
    ctx.fillRect(rect.x - 4, rect.y - 4, rect.w + 8, rect.h + 8);
    const entry = validImgs[idx % Math.max(1, validImgs.length)];
    if (entry) {
      drawSmartCoverImage(ctx, entry.img, rect.x, rect.y, rect.w, rect.h, entry.focus);
    }
  });

  // Footer event title + short quote
  ctx.fillStyle = palette.text;
  ctx.font = "bold 34px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(title, width / 2, height - 78);

  ctx.fillStyle = palette.accent;
  ctx.font = "italic 22px Georgia, serif";
  ctx.fillText(`“${quote}”`, width / 2, height - 42);

  return canvas.toDataURL("image/png");
}
