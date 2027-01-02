/**
 * Editorial Scrapbook Collage Studio & Rich AI Event Quote Engine
 * ----------------------------------------------------------------
 * Pure client-side HTML5 Canvas generators — $0 free tier, instant, high quality.
 * Renders physical-feel scrapbook collages (kraft paper, torn edges, tilted Polaroids,
 * gingham washi tape, bunting flags, botanical sprigs, stars, paperclips & taped quote cards)
 * inspired by modern editorial print designs.
 */

import {
  computeSmartCropRect,
  detectSmartFocusPoint,
  type SmartFocusPoint,
} from "@/lib/album/face-crop";
import type { CollageTemplateDef } from "@/lib/ai/collage-templates";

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

/* -------------------------------------------------------------------------- */
/* Rich Full-Sentence AI Event Quote Engine (Not limited to 2–3 words!)       */
/* -------------------------------------------------------------------------- */

const RICH_QUOTES: Record<string, string[]> = {
  birthday: [
    "Growing older is a gift written in laughter. Every candle lit today celebrates the joy you bring to everyone around you.",
    "Count your life by smiles, not tears, and your years by unforgettable memories. Here is to another radiant chapter ahead.",
    "May this new year bring wild laughter, quiet mornings, fearless dreams, and people who remind you how deeply you are loved.",
  ],
  wedding: [
    "Two souls stepped into the same light and promised to turn ordinary days into a lifetime of warmth, laughter, and home.",
    "In a room full of music and familiar faces, you found the one quiet promise that makes forever feel effortless.",
    "Here is to the vows whispered today, the hands held tightly through every season, and the love story still unfolding.",
  ],
  engagement: [
    "One honest yes turned a thousand shared smiles into the beginning of forever. May every tomorrow shine brighter than tonight.",
    "Long before the wedding lights glow, this chapter holds the magic of knowing you have truly found your person.",
    "Two hearts, one promise, and a lifetime of adventures waiting just beyond this joyful celebration.",
  ],
  baby_shower: [
    "A tiny pair of footsteps is already rewriting every dream in this room. Welcome to the sweetest adventure of your lives.",
    "Ten little fingers, ten tiny toes, and more love waiting here than a whole sky could ever hold.",
    "Every soft wish whispered today surrounds this little miracle with warmth, wonder, and a lifetime of laughter.",
  ],
  anniversary: [
    "Years may pass quickly, yet the way you look at each other still tells the most beautiful story in the room.",
    "True love is not just the big milestones, it is every quiet kindness and shared laugh that brought you here.",
    "Another year stronger, warmer, and more grateful for every chapter written side by side.",
  ],
  graduation: [
    "Every late night, quiet doubt, and small victory led straight to this moment. The horizon is yours to shape.",
    "Behind you stand the memories that built you; ahead lies every dream bold enough to carry your name.",
    "Celebrate how far you have come today — the world is waiting for the light you are ready to bring.",
  ],
  sports: [
    "Under bright lights and roaring cheers, it was never just about the scoreboard — it was brotherhood, grit, and moments we will never forget.",
    "Every run chased, every laugh shared on the field, and every proud grin off it turned one match into a timeless memory.",
    "Champions are remembered for trophies, but true teams are remembered for the joy they carry long after the final over.",
  ],
  special: [
    "Some gatherings fade when the lights dim, yet the warmth of these smiles stays woven into our favorite memories forever.",
    "Good company, honest laughter, and a moment worth pausing time for — these are the days we will always look back on.",
    "Every frame here holds a quiet piece of joy: the people who made an ordinary evening feel truly unforgettable.",
  ],
};

function detectEventQuoteKey(eventName: string, eventType?: string): string {
  const hay = `${eventName} ${eventType ?? ""}`.toLowerCase();
  if (/cricket|match|sport|tournament|football|trophy|cup|team|game|stadium/.test(hay)) {
    return "sports";
  }
  if (/baby|shower|cradle|naming|maternity|newborn/.test(hay)) return "baby_shower";
  if (/birth|bday|cake/.test(hay)) return "birthday";
  if (/engage|ring|roka|sagai/.test(hay)) return "engagement";
  if (/annivers|jubilee/.test(hay)) return "anniversary";
  if (/grad|convoc|farewell|alumni/.test(hay)) return "graduation";
  if (/wed|haldi|mehendi|sangeet|reception|marriage|nikah|shaadi|bride|groom/.test(hay)) {
    return "wedding";
  }
  return "special";
}

/** Creates a heartfelt, poetic full-sentence AI quote tailored to the event. */
export function generateRichCollageQuote(
  eventName: string,
  eventType?: string,
  seed = 0
): string {
  const key = detectEventQuoteKey(eventName, eventType);
  const pool = RICH_QUOTES[key] ?? RICH_QUOTES.special;
  return pool[Math.abs(seed) % pool.length];
}

/* -------------------------------------------------------------------------- */
/* Scrapbook Collage Templates & Palettes                                     */
/* -------------------------------------------------------------------------- */

export type CollageLayoutId =
  | "scrapbook_kraft"
  | "torn_paper"
  | "polaroid_tape"
  | "story_mosaic"
  | "grid_2x2"
  | "strip_3"
  | "hero_3"
  | "story_6";

export type CollageThemeId = "kraft" | "ivory" | "obsidian" | "gold";

export const COLLAGE_LAYOUTS: { id: CollageLayoutId; label: string; slots: number }[] = [
  { id: "scrapbook_kraft", label: "Scrapbook", slots: 5 },
  { id: "torn_paper", label: "Torn Paper", slots: 4 },
  { id: "polaroid_tape", label: "Polaroid Tape", slots: 3 },
  { id: "story_mosaic", label: "Royal Story", slots: 5 },
];

export const COLLAGE_THEMES: {
  id: CollageThemeId;
  label: string;
  bg: string;
  bgDeep: string;
  paper: string;
  frame: string;
  text: string;
  accent: string;
  tape: string;
}[] = [
  {
    id: "kraft",
    label: "Warm Kraft",
    bg: "#DEC6A6",
    bgDeep: "#BA9872",
    paper: "#EFE6D8",
    frame: "#FFFDF9",
    text: "#2A2018",
    accent: "#B87A3C",
    tape: "#D97C73",
  },
  {
    id: "ivory",
    label: "Ivory Cream",
    bg: "#F5F0E8",
    bgDeep: "#E2D5C2",
    paper: "#CBB69B",
    frame: "#FFFFFF",
    text: "#2D241E",
    accent: "#9E7652",
    tape: "#E68D84",
  },
  {
    id: "obsidian",
    label: "Midnight",
    bg: "#12151F",
    bgDeep: "#0A0C12",
    paper: "#1F2433",
    frame: "#FBF8F3",
    text: "#F9F5EE",
    accent: "#F5B84B",
    tape: "#D4AF6A",
  },
  {
    id: "gold",
    label: "Royal Gold",
    bg: "#261E16",
    bgDeep: "#17110C",
    paper: "#382B1E",
    frame: "#FFF9F0",
    text: "#FFF3D9",
    accent: "#E2B86B",
    tape: "#C99648",
  },
];

/* -------------------------------------------------------------------------- */
/* Seeded random & procedural paper / scrapbook craft drawing helpers         */
/* -------------------------------------------------------------------------- */

function makeRng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function drawPaperTexture(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  base: string,
  darkMode: boolean
) {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  // Subtle organic paper grain specks
  const rng = makeRng(42);
  ctx.save();
  for (let i = 0; i < 4800; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 0.6 + rng() * 1.4;
    ctx.fillStyle =
      rng() > 0.5
        ? darkMode
          ? "rgba(255,255,255,0.025)"
          : "rgba(90,62,36,0.04)"
        : darkMode
        ? "rgba(0,0,0,0.08)"
        : "rgba(255,255,255,0.06)";
    ctx.fillRect(x, y, r, r);
  }
  // Soft warm vignette
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.25, w * 0.5, h * 0.5, h * 0.7);
  vig.addColorStop(0, "rgba(255,255,255,0.04)");
  vig.addColorStop(1, darkMode ? "rgba(0,0,0,0.35)" : "rgba(110,78,46,0.16)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function drawFaintCalligraphyBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string
) {
  ctx.save();
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = color;
  ctx.font = "italic 34px Georgia, serif";
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-0.18);
  const lines = [
    "memories forever  ·  joy & laughter  ·  timeless moments  ·  stories told",
    "always cherished  ·  golden hours  ·  hearts together  ·  keep smiling",
    "celebrate today  ·  captured in light  ·  forever young  ·  true magic",
  ];
  for (let y = -h; y < h; y += 64) {
    ctx.fillText(lines[Math.abs(Math.floor(y / 64)) % lines.length], -w, y);
  }
  ctx.restore();
}

function buildTornEdgePath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  jag = 8,
  seed = 1
) {
  const rng = makeRng(seed);
  ctx.beginPath();
  ctx.moveTo(x, y);
  const step = 18;
  for (let px = x; px < x + w; px += step) {
    ctx.lineTo(px, y + (rng() - 0.5) * jag);
  }
  for (let py = y; py < y + h; py += step) {
    ctx.lineTo(x + w + (rng() - 0.5) * jag, py);
  }
  for (let px = x + w; px > x; px -= step) {
    ctx.lineTo(px, y + h + (rng() - 0.5) * jag);
  }
  for (let py = y + h; py > y; py -= step) {
    ctx.lineTo(x + (rng() - 0.5) * jag, py);
  }
  ctx.closePath();
}

function drawTornBottomLayer(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  startY: number,
  color: string,
  seed = 9
) {
  const rng = makeRng(seed);
  ctx.save();
  // Crisp white torn edge highlight
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, startY - 8);
  for (let x = 0; x <= w; x += 22) {
    ctx.lineTo(x, startY - 8 + Math.sin(x * 0.015) * 14 + (rng() - 0.5) * 14);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fillStyle = "rgba(255,252,245,0.55)";
  ctx.fill();

  const rng2 = makeRng(seed);
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, startY);
  for (let x = 0; x <= w; x += 22) {
    ctx.lineTo(x, startY + Math.sin(x * 0.015) * 14 + (rng2() - 0.5) * 14);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawTornCornerScrap(
  ctx: CanvasRenderingContext2D,
  w: number,
  color: string
) {
  const rng = makeRng(17);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(w - 280, 0);
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    ctx.lineTo(
      w - 280 + t * 280 + (rng() - 0.5) * 20,
      t * 320 + (rng() - 0.5) * 22
    );
  }
  ctx.lineTo(w, 0);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawWashiTape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  tw: number,
  th: number,
  angle: number,
  color: string,
  gingham = false
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.globalAlpha = 0.86;
  ctx.shadowColor = "rgba(0,0,0,0.14)";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;

  ctx.fillStyle = color;
  ctx.fillRect(-tw / 2, -th / 2, tw, th);

  if (gingham) {
    ctx.shadowColor = "transparent";
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    for (let x = -tw / 2; x < tw / 2; x += 14) {
      ctx.fillRect(x, -th / 2, 7, th);
    }
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    for (let y = -th / 2; y < th / 2; y += 14) {
      ctx.fillRect(-tw / 2, y, tw, 7);
    }
  }
  ctx.restore();
}

function drawStarDoodle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  rot = 0
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.44;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.restore();
}

function drawBunting(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  colors: string[],
  count = 6,
  wireOnly = false
) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2 + 48;
  ctx.quadraticCurveTo(mx, my, x2, y2);
  ctx.strokeStyle = wireOnly ? "#2B2118" : "#4A3728";
  ctx.lineWidth = 2.8;
  ctx.stroke();

  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const t1 = t - 0.055;
    const t2 = t + 0.055;
    const pt = (tt: number) => ({
      x: (1 - tt) * (1 - tt) * x1 + 2 * (1 - tt) * tt * mx + tt * tt * x2,
      y: (1 - tt) * (1 - tt) * y1 + 2 * (1 - tt) * tt * my + tt * tt * y2,
    });
    const p1 = pt(t1);
    const p2 = pt(t2);
    const pm = pt(t);

    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(pm.x + 2, pm.y + 52);
    ctx.closePath();
    if (wireOnly) {
      ctx.fillStyle = "rgba(255,252,244,0.22)";
      ctx.fill();
      ctx.strokeStyle = "#2B2118";
      ctx.lineWidth = 2.4;
      ctx.stroke();
    } else {
      ctx.fillStyle = colors[i % colors.length];
      ctx.shadowColor = "rgba(0,0,0,0.16)";
      ctx.shadowBlur = 6;
      ctx.fill();
      ctx.shadowColor = "transparent";
    }
  }
  ctx.restore();
}

function drawPaperclip(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.roundRect(-14, -40, 28, 78, 14);
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(-8, -28, 16, 52, 8);
  ctx.stroke();
  ctx.restore();
}

function drawHeartSticker(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, color: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.14);
  ctx.fillStyle = color;
  ctx.shadowColor = "rgba(0,0,0,0.18)";
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.35);
  ctx.bezierCurveTo(-s * 1.1, -s * 0.35, -s * 0.55, -s * 1.25, 0, -s * 0.45);
  ctx.bezierCurveTo(s * 0.55, -s * 1.25, s * 1.1, -s * 0.35, 0, s * 0.35);
  ctx.fill();
  ctx.restore();
}

function drawBotanicalSprig(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  len: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, -18, len, -8);
  ctx.stroke();

  const leaves = 7;
  for (let i = 1; i <= leaves; i++) {
    const t = i / (leaves + 0.5);
    const lx = len * t;
    const ly = -Math.sin(t * Math.PI) * 12;
    const size = 28 * (1 - Math.abs(t - 0.5) * 0.65);

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(-0.85);
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.ellipse(size * 0.45, 0, size * 0.65, size * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(0.85);
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.ellipse(size * 0.45, 0, size * 0.62, size * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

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
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.filter = "blur(18px) brightness(0.75)";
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

function drawFramedPrint(
  ctx: CanvasRenderingContext2D,
  entry: { img: HTMLImageElement; focus: SmartFocusPoint } | undefined,
  opts: {
    cx: number;
    cy: number;
    w: number;
    h: number;
    rot?: number;
    frameColor?: string;
    border?: number;
    polaroidBottom?: number;
    torn?: boolean;
    seed?: number;
  }
) {
  const {
    cx,
    cy,
    w,
    h,
    rot = 0,
    frameColor = "#FFFDF9",
    border = 14,
    polaroidBottom = 0,
    torn = false,
    seed = 11,
  } = opts;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);

  const fx = -w / 2 - border;
  const fy = -h / 2 - border;
  const fw = w + border * 2;
  const fh = h + border * 2 + polaroidBottom;

  ctx.shadowColor = "rgba(30,20,12,0.28)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 12;

  ctx.fillStyle = frameColor;
  if (torn) {
    buildTornEdgePath(ctx, fx, fy, fw, fh, 12, seed);
    ctx.fill();
  } else {
    ctx.fillRect(fx, fy, fw, fh);
  }

  ctx.shadowColor = "transparent";
  if (entry) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-w / 2, -h / 2, w, h);
    ctx.clip();
    drawSmartCoverImage(ctx, entry.img, -w / 2, -h / 2, w, h, entry.focus);
    ctx.restore();
  } else {
    ctx.fillStyle = "#E5DDD0";
    ctx.fillRect(-w / 2, -h / 2, w, h);
  }
  ctx.restore();
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  lineH: number,
  align: CanvasTextAlign = "center"
) {
  ctx.textAlign = align;
  const words = text.split(/\s+/);
  let line = "";
  const lines: string[] = [];
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);

  lines.slice(0, 5).forEach((ln, i) => {
    ctx.fillText(ln, x, y + i * lineH);
  });
}

function drawQuoteNoteCard(
  ctx: CanvasRenderingContext2D,
  quote: string,
  opts: {
    cx: number;
    cy: number;
    w: number;
    h: number;
    rot: number;
    bg: string;
    textColor: string;
    tapeColor: string;
    torn?: boolean;
    gingham?: boolean;
  }
) {
  const { cx, cy, w, h, rot, bg, textColor, tapeColor, torn = true, gingham = false } = opts;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);

  ctx.shadowColor = "rgba(35,24,14,0.2)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = bg;
  if (torn) {
    buildTornEdgePath(ctx, -w / 2, -h / 2, w, h, 9, 29);
    ctx.fill();
  } else {
    ctx.fillRect(-w / 2, -h / 2, w, h);
  }
  ctx.shadowColor = "transparent";

  ctx.fillStyle = textColor;
  ctx.font = "italic 24px Georgia, 'Times New Roman', serif";
  drawWrappedText(ctx, `“${quote}”`, 0, -h / 2 + 54, w - 58, 34, "center");
  ctx.restore();

  // Tape strip pinning the note card
  drawWashiTape(ctx, cx, cy - h / 2 + 4, 130, 32, rot + 0.04, tapeColor, gingham);
}

function drawConfetti(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  colors: string[],
  seed = 77
) {
  const rng = makeRng(seed);
  ctx.save();
  for (let i = 0; i < 64; i++) {
    const x = rng() * w;
    const y = rng() * h * 0.42;
    const rw = 8 + rng() * 14;
    const rh = 4 + rng() * 7;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rng() * Math.PI);
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(-rw / 2, -rh / 2, rw, rh);
    ctx.restore();
  }
  ctx.restore();
}

function drawStadiumBeams(ctx: CanvasRenderingContext2D, w: number, h: number, accent: string) {
  ctx.save();
  ctx.globalAlpha = 0.16;
  const g1 = ctx.createLinearGradient(0, 0, w * 0.55, h * 0.55);
  g1.addColorStop(0, accent);
  g1.addColorStop(1, "transparent");
  ctx.fillStyle = g1;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w * 0.28, 0);
  ctx.lineTo(w * 0.65, h * 0.55);
  ctx.lineTo(w * 0.12, h * 0.55);
  ctx.closePath();
  ctx.fill();

  const g2 = ctx.createLinearGradient(w, 0, w * 0.45, h * 0.55);
  g2.addColorStop(0, accent);
  g2.addColorStop(1, "transparent");
  ctx.fillStyle = g2;
  ctx.beginPath();
  ctx.moveTo(w, 0);
  ctx.lineTo(w * 0.72, 0);
  ctx.lineTo(w * 0.35, h * 0.55);
  ctx.lineTo(w * 0.88, h * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Renders any of the 106 original event-specific collage templates using
 * 7 handcrafted Canvas 2D engines (Scrapbook, Torn Paper, Polaroid Tape,
 * Royal Story, 35mm Film Strip, Magazine Cover & Gold Editorial).
 */
export async function renderCollageFromTemplate(params: {
  template: CollageTemplateDef;
  imageUrls: string[];
  title: string;
  eventType?: string;
  eventDateLabel?: string;
  customQuote?: string;
}): Promise<string> {
  const { template, imageUrls, title, eventType, eventDateLabel, customQuote } = params;
  const palette = template.palette;
  const isDark = palette.isDark;
  const richQuote =
    customQuote && customQuote.trim().length > 10
      ? customQuote.trim()
      : generateRichCollageQuote(title, eventType, template.quoteSeed);

  // Delegate base 4 engines smoothly via unified helper or custom render for the 3 new engines
  if (
    template.engine === "film_strip" ||
    template.engine === "magazine_cover" ||
    template.engine === "gold_editorial"
  ) {
    const W = 1080;
    const H = 1480;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";

    const imgs = await Promise.all(
      imageUrls.map(async (u, i) => {
        const img = await loadImg(u);
        if (!img) return null;
        const focus = await detectSmartFocusPoint(`tpl_${template.id}_${i}`, img);
        return { img, focus };
      })
    );
    const validImgs = imgs.filter(
      (x): x is { img: HTMLImageElement; focus: SmartFocusPoint } => Boolean(x)
    );
    const pick = (i: number) =>
      validImgs.length > 0 ? validImgs[i % validImgs.length] : undefined;

    drawPaperTexture(ctx, W, H, palette.bg, isDark);
    if (template.decor === "stadium") drawStadiumBeams(ctx, W, H, palette.accent);
    if (template.decor === "confetti") {
      drawConfetti(ctx, W, H, [palette.accent, palette.tape, "#F59E0B", "#34D399", "#F472B6"]);
    }

    if (template.engine === "film_strip") {
      // Classic 35mm analog film strip reel with sprocket holes
      ctx.fillStyle = palette.bgDeep;
      ctx.fillRect(108, 0, W - 216, H);

      // Sprocket holes on left & right rails
      ctx.fillStyle = isDark ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.22)";
      for (let y = 26; y < H; y += 58) {
        ctx.beginPath();
        ctx.roundRect(132, y, 36, 30, 6);
        ctx.roundRect(W - 168, y, 36, 30, 6);
        ctx.fill();
      }

      // Film top title
      ctx.fillStyle = palette.accent;
      ctx.textAlign = "center";
      ctx.font = "bold 20px 'Courier New', monospace";
      ctx.fillText(`●  ${template.subtitleTag.toUpperCase()}  ·  ${(eventDateLabel || "FILM 400").toUpperCase()}`, W / 2, 56);

      ctx.fillStyle = palette.text;
      ctx.font = "italic bold 56px Georgia, serif";
      ctx.fillText(title, W / 2, 120);

      // 3 crisp stacked film frames
      const frameW = W - 380;
      const frameH = 310;
      [165, 505, 845].forEach((fy, idx) => {
        ctx.fillStyle = "#08080A";
        ctx.fillRect(190, fy, frameW, frameH);
        const entry = pick(idx);
        if (entry) {
          drawSmartCoverImage(ctx, entry.img, 198, fy + 8, frameW - 16, frameH - 16, entry.focus);
        }
        ctx.fillStyle = palette.accent;
        ctx.font = "bold 16px 'Courier New', monospace";
        ctx.textAlign = "right";
        ctx.fillText(`0${idx + 1}A`, W - 195, fy + frameH + 22);
      });

      // Rich quote footer on dark film base
      ctx.fillStyle = palette.text;
      ctx.font = "italic 24px Georgia, serif";
      drawWrappedText(ctx, `“${richQuote}”`, W / 2, 1245, frameW, 34, "center");
      return canvas.toDataURL("image/png");
    }

    if (template.engine === "magazine_cover") {
      // Vogue / Editorial Magazine Cover Layout
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 4;
      ctx.strokeRect(28, 28, W - 56, H - 56);

      ctx.fillStyle = palette.accent;
      ctx.textAlign = "center";
      ctx.font = "bold 20px 'Courier New', monospace";
      ctx.fillText(`${template.subtitleTag.toUpperCase()}   ·   ${(eventDateLabel || "SPECIAL EDITION").toUpperCase()}`, W / 2, 82);

      // Giant masthead title
      ctx.fillStyle = palette.text;
      ctx.font = "bold 88px Georgia, serif";
      ctx.fillText(title.toUpperCase().slice(0, 18), W / 2, 180);

      // Big hero cover photo
      const hero = pick(0);
      drawFramedPrint(ctx, hero, { cx: W / 2, cy: 565, w: 860, h: 620, border: 14, frameColor: palette.frame });

      // 3 crisp teaser thumbnails below hero
      drawFramedPrint(ctx, pick(1), { cx: 230, cy: 1055, w: 255, h: 245, border: 10, frameColor: palette.frame });
      drawFramedPrint(ctx, pick(2), { cx: 540, cy: 1055, w: 255, h: 245, border: 10, frameColor: palette.frame });
      drawFramedPrint(ctx, pick(3), { cx: 850, cy: 1055, w: 255, h: 245, border: 10, frameColor: palette.frame });

      // Editorial quote block at bottom
      ctx.fillStyle = palette.text;
      ctx.font = "italic 24px Georgia, serif";
      drawWrappedText(ctx, `“${richQuote}”`, W / 2, 1270, 880, 34, "center");
      return canvas.toDataURL("image/png");
    }

    // gold_editorial: Double gold foil frame + symmetric hero & 4 side/bottom prints
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 28, W - 56, H - 56);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(42, 42, W - 84, H - 84);

    if (template.decor === "stars") {
      drawStarDoodle(ctx, 130, 120, 20, palette.accent, 0.2);
      drawStarDoodle(ctx, W - 130, 120, 20, palette.accent, -0.2);
    }
    if (template.decor === "botanical") {
      drawBotanicalSprig(ctx, 50, 70, 0.3, 210, palette.accent);
      drawBotanicalSprig(ctx, W - 50, 70, Math.PI - 0.3, 210, palette.accent);
    }

    ctx.fillStyle = palette.accent;
    ctx.textAlign = "center";
    ctx.font = "bold 20px Georgia, serif";
    ctx.fillText(template.subtitleTag.toUpperCase(), W / 2, 108);

    ctx.fillStyle = palette.text;
    ctx.font = "italic bold 68px Georgia, serif";
    ctx.fillText(title, W / 2, 182);

    // Tall centered luxury hero + 4 balanced corners
    drawFramedPrint(ctx, pick(0), { cx: W / 2, cy: 545, w: 600, h: 520, border: 16, frameColor: palette.frame });
    drawFramedPrint(ctx, pick(1), { cx: 230, cy: 995, w: 235, h: 255, border: 12, frameColor: palette.frame, rot: -0.02 });
    drawFramedPrint(ctx, pick(2), { cx: 540, cy: 1005, w: 255, h: 255, border: 12, frameColor: palette.frame });
    drawFramedPrint(ctx, pick(3), { cx: 850, cy: 995, w: 235, h: 255, border: 12, frameColor: palette.frame, rot: 0.02 });

    ctx.fillStyle = palette.accent;
    ctx.font = "italic 23px Georgia, serif";
    drawWrappedText(ctx, `“${richQuote}”`, W / 2, 1245, 840, 34, "center");
    ctx.fillStyle = palette.text;
    ctx.globalAlpha = 0.7;
    ctx.font = "bold 16px 'Courier New', monospace";
    ctx.fillText((eventDateLabel || "TIMELESS MEMORIES").toUpperCase(), W / 2, 1395);
    ctx.globalAlpha = 1;
    return canvas.toDataURL("image/png");
  }

  // For scrapbook_kraft, torn_paper, polaroid_tape, story_mosaic: reuse engine with template palette!
  const themeKey: CollageThemeId = isDark
    ? "obsidian"
    : template.palette.bg.toLowerCase().includes("f5") || template.palette.bg.toLowerCase().includes("f7") || template.palette.bg.toLowerCase().includes("fa")
    ? "ivory"
    : "kraft";

  // Temporarily override active palette with template's exact custom colors
  const themeIdx = COLLAGE_THEMES.findIndex((t) => t.id === themeKey);
  const orig = themeIdx >= 0 ? { ...COLLAGE_THEMES[themeIdx] } : null;
  if (themeIdx >= 0) {
    COLLAGE_THEMES[themeIdx] = {
      ...COLLAGE_THEMES[themeIdx],
      bg: palette.bg,
      bgDeep: palette.bgDeep,
      paper: palette.paper,
      frame: palette.frame,
      text: palette.text,
      accent: palette.accent,
      tape: palette.tape,
    };
  }
  try {
    return await renderCollageDataUrl({
      imageUrls,
      layout: template.engine,
      theme: themeKey,
      title,
      quote: richQuote,
      eventType,
      eventDateLabel,
    });
  } finally {
    if (themeIdx >= 0 && orig) {
      COLLAGE_THEMES[themeIdx] = orig;
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Main Editorial Scrapbook Collage Renderer                                  */
/* -------------------------------------------------------------------------- */

export async function renderCollageDataUrl(params: {
  imageUrls: string[];
  layout: CollageLayoutId;
  theme: CollageThemeId;
  title: string;
  quote: string;
  eventType?: string;
  eventDateLabel?: string;
}): Promise<string> {
  const { imageUrls, layout, theme, title, quote, eventType, eventDateLabel } = params;
  const palette = COLLAGE_THEMES.find((t) => t.id === theme) ?? COLLAGE_THEMES[0];
  const isDark = theme === "obsidian" || theme === "gold";

  const richQuote =
    quote && quote.split(/\s+/).length >= 6
      ? quote
      : generateRichCollageQuote(title, eventType, title.length);

  // Portrait editorial poster canvas (matching all 3 reference scrapbook collages!)
  const W = 1080;
  const H = 1480;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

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
  const pick = (i: number) =>
    validImgs.length > 0 ? validImgs[i % validImgs.length] : undefined;

  // Normalize legacy layout IDs gracefully
  const effectiveLayout: "scrapbook_kraft" | "torn_paper" | "polaroid_tape" | "story_mosaic" =
    layout === "torn_paper" || layout === "strip_3"
      ? "torn_paper"
      : layout === "polaroid_tape" || layout === "hero_3"
      ? "polaroid_tape"
      : layout === "story_mosaic" || layout === "story_6"
      ? "story_mosaic"
      : "scrapbook_kraft";

  // 1. Base textured paper background
  drawPaperTexture(ctx, W, H, palette.bg, isDark);

  if (effectiveLayout === "scrapbook_kraft") {
    // SAMPLE 1: Kraft Scrapbook with 5 staggered Polaroids, torn edges, stars, bunting & quote note
    drawTornCornerScrap(ctx, W, isDark ? "rgba(255,255,255,0.06)" : "rgba(248,242,232,0.85)");
    drawTornBottomLayer(ctx, W, H, H - 235, palette.bgDeep, 14);

    // Handwritten Script Event Title
    ctx.save();
    ctx.fillStyle = palette.text;
    ctx.textAlign = "center";
    ctx.font = "italic bold 78px 'Brush Script MT', 'Segoe Script', Georgia, serif";
    ctx.fillText(title, W * 0.56, 155);
    ctx.restore();

    // Small hand-drawn stars & brass paperclip accents
    drawStarDoodle(ctx, 305, 118, 22, palette.text, 0.2);
    drawStarDoodle(ctx, 845, 112, 18, palette.text, -0.3);
    drawStarDoodle(ctx, 865, 315, 22, palette.text, 0.4);
    drawPaperclip(ctx, 975, 415, -0.55, isDark ? palette.accent : "#6B4F35");
    drawWashiTape(ctx, 185, 108, 128, 34, -0.22, palette.tape, false);

    // 5 Staggered organic Polaroid prints (left 2, center 2, right 2 balanced)
    drawFramedPrint(ctx, pick(0), { cx: 210, cy: 405, w: 265, h: 310, border: 14, frameColor: palette.frame });
    drawFramedPrint(ctx, pick(1), { cx: 210, cy: 785, w: 265, h: 310, border: 14, frameColor: palette.frame });

    drawFramedPrint(ctx, pick(2), { cx: 540, cy: 525, w: 270, h: 315, border: 14, frameColor: palette.frame });
    drawFramedPrint(ctx, pick(3), { cx: 540, cy: 905, w: 270, h: 315, border: 14, frameColor: palette.frame });

    drawFramedPrint(ctx, pick(4), { cx: 870, cy: 615, w: 265, h: 310, border: 14, frameColor: palette.frame });
    drawFramedPrint(ctx, pick(5), { cx: 870, cy: 995, w: 265, h: 310, border: 14, frameColor: palette.frame });

    // Doodle bunting across left side
    drawBunting(ctx, -10, 1045, 365, 970, [], 6, true);

    // Torn-linen quote note card pinned with tape
    drawQuoteNoteCard(ctx, richQuote, {
      cx: 355,
      cy: 1275,
      w: 510,
      h: 235,
      rot: 0.04,
      bg: palette.paper,
      textColor: isDark ? palette.text : "#2E241C",
      tapeColor: palette.tape,
      torn: true,
    });

    // Bottom right botanical accent
    drawBotanicalSprig(ctx, 645, 1345, -1.15, 175, isDark ? palette.accent : "#8C7453");
  } else if (effectiveLayout === "torn_paper") {
    // SAMPLE 2: Torn-Paper Tilted Collage with faint calligraphy, date strip & festive bunting
    drawFaintCalligraphyBackdrop(ctx, W, H, isDark ? "#FFFFFF" : "#3E2E20");

    // 4 Tilted overlapping torn-edge photo prints
    drawFramedPrint(ctx, pick(0), {
      cx: 355,
      cy: 340,
      w: 510,
      h: 460,
      rot: -0.075,
      torn: true,
      border: 18,
      seed: 12,
      frameColor: palette.frame,
    });
    drawFramedPrint(ctx, pick(1), {
      cx: 760,
      cy: 645,
      w: 470,
      h: 430,
      rot: 0.055,
      torn: true,
      border: 18,
      seed: 23,
      frameColor: palette.frame,
    });
    drawFramedPrint(ctx, pick(2), {
      cx: 270,
      cy: 860,
      w: 455,
      h: 500,
      rot: -0.04,
      torn: true,
      border: 18,
      seed: 31,
      frameColor: palette.frame,
    });
    drawFramedPrint(ctx, pick(3), {
      cx: 740,
      cy: 1175,
      w: 510,
      h: 440,
      rot: 0.07,
      torn: true,
      border: 18,
      seed: 44,
      frameColor: palette.frame,
    });

    // Festive colorful bunting garland at top-right
    drawBunting(
      ctx,
      470,
      10,
      1090,
      180,
      ["#E89890", "#F1C68C", "#D66558", "#F4D1B8", "#C88B83"],
      6,
      false
    );

    // Date strip paper cutout
    const dateText = eventDateLabel || "Captured Memories";
    ctx.save();
    ctx.translate(820, 268);
    ctx.rotate(-0.02);
    ctx.fillStyle = palette.paper;
    buildTornEdgePath(ctx, -165, -36, 330, 72, 8, 51);
    ctx.fill();
    ctx.fillStyle = palette.text;
    ctx.font = "bold 30px 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.fillText(dateText, 0, 10);
    ctx.restore();

    // Heart sticker
    drawHeartSticker(ctx, 905, 420, 62, "#C95A4A");

    // Bold cut-out paper event title banner
    ctx.save();
    ctx.translate(295, 1185);
    ctx.rotate(-0.02);
    ctx.fillStyle = palette.paper;
    buildTornEdgePath(ctx, -235, -52, 470, 96, 10, 63);
    ctx.fill();
    ctx.fillStyle = palette.text;
    ctx.textAlign = "center";
    ctx.font = "bold 46px 'Courier New', Georgia, serif";
    ctx.fillText(title, 0, 14);
    ctx.restore();

    // Full-sentence quote strip pinned beneath title
    ctx.save();
    ctx.translate(310, 1345);
    ctx.rotate(0.015);
    ctx.fillStyle = palette.paper;
    buildTornEdgePath(ctx, -255, -72, 510, 144, 8, 72);
    ctx.fill();
    ctx.fillStyle = isDark ? palette.text : "#2C221A";
    ctx.font = "italic 20px Georgia, serif";
    drawWrappedText(ctx, `“${richQuote}”`, 0, -28, 455, 29, "center");
    ctx.restore();
  } else if (effectiveLayout === "polaroid_tape") {
    // SAMPLE 3: Minimal Botanical Polaroid with gingham washi tape & kraft quote note
    drawFaintCalligraphyBackdrop(ctx, W, H, isDark ? "#FFFFFF" : "#7A6A58");

    // Delicate corner botanical leaf sprigs
    drawBotanicalSprig(ctx, -10, 18, 0.35, 310, isDark ? palette.accent : "#5A6B4A");
    drawBotanicalSprig(ctx, 50, 1180, -1.2, 290, isDark ? palette.accent : "#6E7F5E");
    drawBotanicalSprig(ctx, 980, 1460, -2.55, 300, isDark ? palette.accent : "#6E7F5E");

    // Overlapping Polaroid prints
    drawFramedPrint(ctx, pick(0), {
      cx: 365,
      cy: 300,
      w: 390,
      h: 280,
      border: 18,
      polaroidBottom: 56,
      rot: -0.02,
      frameColor: palette.frame,
    });
    drawWashiTape(ctx, 365, 135, 150, 34, -0.2, palette.tape, true);

    drawFramedPrint(ctx, pick(1), {
      cx: 745,
      cy: 560,
      w: 360,
      h: 420,
      border: 18,
      polaroidBottom: 68,
      rot: 0.015,
      frameColor: palette.frame,
    });

    // Flowing script title between photos
    ctx.save();
    ctx.fillStyle = palette.text;
    ctx.textAlign = "center";
    ctx.font = "italic 82px 'Brush Script MT', 'Segoe Script', Georgia, serif";
    ctx.fillText(title, 330, 625);
    ctx.restore();

    drawFramedPrint(ctx, pick(2), {
      cx: 325,
      cy: 1050,
      w: 380,
      h: 430,
      border: 18,
      polaroidBottom: 68,
      rot: -0.012,
      frameColor: palette.frame,
    });

    // Kraft quote card taped beneath right Polaroid
    drawQuoteNoteCard(ctx, richQuote, {
      cx: 745,
      cy: 1110,
      w: 380,
      h: 340,
      rot: 0.012,
      bg: palette.paper,
      textColor: isDark ? palette.text : "#2D231B",
      tapeColor: palette.tape,
      torn: false,
      gingham: true,
    });
  } else {
    // ROYAL STORY: Luxury Dark/Gold Editorial Scrapbook
    drawTornBottomLayer(ctx, W, H, H - 250, palette.bgDeep, 31);
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(32, 32, W - 64, H - 64);

    ctx.fillStyle = palette.accent;
    ctx.textAlign = "center";
    ctx.font = "bold 22px Georgia, serif";
    ctx.fillText((eventDateLabel || "FEATURED MEMORIES").toUpperCase(), W / 2, 108);

    ctx.fillStyle = palette.text;
    ctx.font = "italic bold 70px Georgia, serif";
    ctx.fillText(title, W / 2, 185);

    drawStarDoodle(ctx, 145, 145, 22, palette.accent, 0.2);
    drawStarDoodle(ctx, W - 145, 145, 22, palette.accent, -0.2);

    // Asymmetric hero + 4 gallery Polaroids
    drawFramedPrint(ctx, pick(0), { cx: 365, cy: 525, w: 500, h: 520, rot: -0.025, border: 16, frameColor: palette.frame });
    drawFramedPrint(ctx, pick(1), { cx: 815, cy: 400, w: 300, h: 280, rot: 0.035, border: 14, frameColor: palette.frame });
    drawFramedPrint(ctx, pick(2), { cx: 815, cy: 725, w: 300, h: 280, rot: -0.02, border: 14, frameColor: palette.frame });
    drawFramedPrint(ctx, pick(3), { cx: 325, cy: 1000, w: 350, h: 290, rot: 0.02, border: 14, frameColor: palette.frame });
    drawFramedPrint(ctx, pick(4), { cx: 745, cy: 1020, w: 350, h: 290, rot: -0.03, border: 14, frameColor: palette.frame });

    drawQuoteNoteCard(ctx, richQuote, {
      cx: W / 2,
      cy: 1320,
      w: 760,
      h: 190,
      rot: 0,
      bg: palette.paper,
      textColor: isDark ? palette.text : "#2A2018",
      tapeColor: palette.accent,
      torn: true,
    });
  }

  return canvas.toDataURL("image/png");
}
