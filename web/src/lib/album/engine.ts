import type {
  AIResult,
  AlbumProject,
  AlbumQualityIssue,
  AlbumSize,
  AlbumSpread,
  AlbumTemplateId,
  EventRecord,
  MediaAsset,
  SceneCategory,
  SpreadLayoutType,
} from "@/lib/domain/types";
import { generateId, nowIso } from "@/lib/utils";

export interface AlbumTemplate {
  id: AlbumTemplateId;
  name: string;
  tagline: string;
  bgHex: string;
  cardBgHex: string;
  textHex: string;
  mutedTextHex: string;
  accentHex: string;
  borderHex: string;
  paddingPx: number;
  bestFor: string[];
  previewSwatch: string;
}

export const ALBUM_TEMPLATES: Record<AlbumTemplateId, AlbumTemplate> = {
  royal_heritage: {
    id: "royal_heritage",
    name: "Royal Heritage",
    tagline: "Warm ivory cotton spreads with classic champagne gold framing.",
    bgHex: "#FAF6F0",
    cardBgHex: "#FFFFFF",
    textHex: "#2C221E",
    mutedTextHex: "#7A6A5E",
    accentHex: "#B8893D",
    borderHex: "#E7DAC6",
    paddingPx: 22,
    bestFor: ["Wedding", "Engagement", "Traditional"],
    previewSwatch: "from-[#faf6f0] via-[#e7dac6] to-[#b8893d]",
  },
  minimal_editorial: {
    id: "minimal_editorial",
    name: "Minimal Editorial",
    tagline: "Crisp museum-white gallery spreads with generous breathing room.",
    bgHex: "#FFFFFF",
    cardBgHex: "#F8FAFC",
    textHex: "#0F172A",
    mutedTextHex: "#64748B",
    accentHex: "#4F46E5",
    borderHex: "#E2E8F0",
    paddingPx: 28,
    bestFor: ["Portrait", "Corporate", "Wedding", "Other"],
    previewSwatch: "from-white via-slate-200 to-indigo-500",
  },
  obsidian_luxury: {
    id: "obsidian_luxury",
    name: "Obsidian Luxury",
    tagline: "Dramatic matte charcoal pages built for evening receptions & fairy lights.",
    bgHex: "#0D1117",
    cardBgHex: "#161B22",
    textHex: "#F8FAFC",
    mutedTextHex: "#94A3B8",
    accentHex: "#F59E0B",
    borderHex: "#2A3240",
    paddingPx: 20,
    bestFor: ["Reception", "Corporate", "Party"],
    previewSwatch: "from-[#0d1117] via-[#1f2937] to-amber-500",
  },
  pastel_story: {
    id: "pastel_story",
    name: "Pastel Story",
    tagline: "Soft linen blush warmth tailored for candid & family storytelling.",
    bgHex: "#FDF4F5",
    cardBgHex: "#FFFFFF",
    textHex: "#3B1F2B",
    mutedTextHex: "#8A6272",
    accentHex: "#E11D48",
    borderHex: "#F3DCE1",
    paddingPx: 24,
    bestFor: ["Birthday", "Engagement", "Wedding", "Portrait"],
    previewSwatch: "from-[#fdf4f5] via-[#f3dce1] to-rose-400",
  },
};

export const ALBUM_SIZE_SPECS: Record<
  AlbumSize,
  { label: string; widthIn: number; heightIn: number; bleedIn: number }
> = {
  "12x12": { label: "12×12 in Square (Classic)", widthIn: 12, heightIn: 12, bleedIn: 0.25 },
  "12x18": { label: "12×18 in Layflat (Royal)", widthIn: 18, heightIn: 12, bleedIn: 0.25 },
  "10x15": { label: "10×15 in Classic", widthIn: 15, heightIn: 10, bleedIn: 0.25 },
  "8x12": { label: "8×12 in Compact", widthIn: 12, heightIn: 8, bleedIn: 0.2 },
};

const SCENE_STORY_ORDER: Record<SceneCategory, number> = {
  Venue: 1,
  Portraits: 2,
  Ceremony: 3,
  Family: 4,
  Group: 5,
  Candid: 6,
  Reception: 7,
};

export interface TemplateRecommendation {
  template: AlbumTemplate;
  score: number;
  reason: string;
}

export function recommendTemplates(
  eventType: string,
  photoCount: number,
  aiResults: AIResult[]
): TemplateRecommendation[] {
  const avgExposure = aiResults.length
    ? aiResults.reduce((s, r) => s + r.exposure_score, 0) / aiResults.length
    : 80;
  const hasReception = aiResults.some((r) => r.suggested_scene === "Reception");

  return Object.values(ALBUM_TEMPLATES)
    .map((template) => {
      let score = 70;
      const reasons: string[] = [];

      if (template.bestFor.some((t) => eventType.toLowerCase().includes(t.toLowerCase()))) {
        score += 18;
        reasons.push(`Designed for ${eventType} storytelling`);
      }
      if (template.id === "obsidian_luxury" && (hasReception || avgExposure < 65)) {
        score += 10;
        reasons.push("Rich dark canvas amplifies evening & fairy-light shots");
      }
      if (template.id === "minimal_editorial" && photoCount >= 8) {
        score += 7;
        reasons.push("Keeps large collections airy & balanced");
      }
      if (template.id === "royal_heritage" && eventType.toLowerCase().includes("wedding")) {
        score += 9;
        reasons.push("Top choice for Indian wedding layflat albums");
      }
      if (reasons.length === 0) {
        reasons.push(`Balanced typography for ${photoCount} photo(s)`);
      }

      return {
        template,
        score: Math.min(99, score),
        reason: reasons.join(" · "),
      };
    })
    .sort((a, b) => b.score - a.score);
}

const BEHANCE_SPREAD_SEQUENCE: SpreadLayoutType[] = [
  "editorial_arch",
  "magazine_overlap",
  "split_monogram",
  "triptych_story",
  "film_strip",
  "full_bleed",
];

function chooseLayoutForBatch(count: number, index: number): SpreadLayoutType {
  if (index === 0) return count >= 2 ? "magazine_overlap" : "full_bleed";
  if (count <= 1) return index % 2 === 1 ? "editorial_arch" : "full_bleed";
  if (count === 2) return index % 2 === 0 ? "split_monogram" : "editorial_arch";
  if (count === 3) return index % 2 === 0 ? "triptych_story" : "magazine_overlap";
  return BEHANCE_SPREAD_SEQUENCE[index % BEHANCE_SPREAD_SEQUENCE.length] === "full_bleed"
    ? "film_strip"
    : "film_strip";
}

/**
 * Extracts a luxury couple/event monogram (e.g. "Raj & karthiga" -> "R & K").
 */
export function extractMonogram(eventName: string): string {
  const ampParts = eventName.split(/\s*(?:&|and|\+)\s*/i).filter(Boolean);
  if (ampParts.length >= 2) {
    const a = ampParts[0].trim().charAt(0).toUpperCase();
    const b = ampParts[1].trim().charAt(0).toUpperCase();
    if (a && b) return `${a} & ${b}`;
  }
  const words = eventName.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0].toUpperCase()} · ${words[1][0].toUpperCase()}`;
  }
  return eventName.slice(0, 2).toUpperCase() || "LF";
}

export function generateAlbumDraft(params: {
  studioId: string;
  event: EventRecord;
  media: MediaAsset[];
  aiResults: AIResult[];
  templateId: AlbumTemplateId;
  albumSize: AlbumSize;
  targetSpreadCount?: number;
  createdByUserId: string;
}): AlbumProject {
  const { studioId, event, media, aiResults, templateId, albumSize, createdByUserId } = params;
  const aiById = new Map(aiResults.map((r) => [r.media_asset_id, r]));

  // Exclude items explicitly marked "excluded"
  const eligible = media.filter((m) => aiById.get(m.id)?.review_status !== "excluded");
  const pool = eligible.length > 0 ? eligible : media;

  // Pick best cover candidate (highest quality score, fewest flags)
  const rankedForCover = [...pool].sort((a, b) => {
    const ra = aiById.get(a.id);
    const rb = aiById.get(b.id);
    const sa = (ra?.quality_score ?? 70) - (ra?.quality_flags.length ?? 0) * 10;
    const sb = (rb?.quality_score ?? 70) - (rb?.quality_flags.length ?? 0) * 10;
    return sb - sa;
  });

  const coverAsset = rankedForCover[0];
  const coverAi = coverAsset ? aiById.get(coverAsset.id) : undefined;
  const coverReason = coverAsset
    ? `Selected for highest quality score (${coverAi?.quality_score ?? 80}/100), clean framing, and ${coverAi?.suggested_scene ?? "event"} mood.`
    : undefined;

  // Sequence remaining photos by story arc (Venue -> Portraits -> Ceremony -> Family -> Group -> Candid -> Reception)
  const sequenced = [...pool].sort((a, b) => {
    const sa = SCENE_STORY_ORDER[aiById.get(a.id)?.suggested_scene ?? "Candid"] ?? 6;
    const sb = SCENE_STORY_ORDER[aiById.get(b.id)?.suggested_scene ?? "Candid"] ?? 6;
    if (sa !== sb) return sa - sb;
    return (aiById.get(b.id)?.quality_score ?? 70) - (aiById.get(a.id)?.quality_score ?? 70);
  });

  // Chunk into balanced spreads (never crowded or empty)
  const spreads: AlbumSpread[] = [];
  let cursor = 0;
  let spreadIdx = 0;

  // Start with a hero full-bleed opener if enough photos
  const desiredSpreads =
    params.targetSpreadCount && params.targetSpreadCount > 0
      ? params.targetSpreadCount
      : Math.max(1, Math.ceil(sequenced.length / 2));

  while (cursor < sequenced.length) {
    const remaining = sequenced.length - cursor;
    const spreadsLeft = Math.max(1, desiredSpreads - spreads.length);
    let take = Math.ceil(remaining / spreadsLeft);
    if (spreadIdx === 0 && remaining >= 3) take = 1; // Hero opening spread
    take = Math.max(1, Math.min(4, take));

    const chunk = sequenced.slice(cursor, cursor + take);
    const firstScene = aiById.get(chunk[0].id)?.suggested_scene ?? "Highlights";
    const layout = chooseLayoutForBatch(chunk.length, spreadIdx);

    spreads.push({
      id: generateId(),
      order: spreadIdx,
      title:
        spreadIdx === 0
          ? `${event.name}`
          : `${firstScene} · Spread ${spreadIdx + 1}`,
      caption:
        spreadIdx === 0
          ? `${event.event_type} · ${event.venue}`
          : undefined,
      layout,
      media_asset_ids: chunk.map((c) => c.id),
    });

    cursor += chunk.length;
    spreadIdx++;
  }

  const now = nowIso();
  return {
    id: generateId(),
    studio_id: studioId,
    event_id: event.id,
    title: `${event.name} — Signature Album`,
    album_size: albumSize,
    template_id: templateId,
    cover_media_asset_id: coverAsset?.id,
    cover_reason: coverReason,
    spreads,
    status: "draft",
    version: 1,
    version_history: [
      {
        version: 1,
        label: "AI initial draft",
        template_id: templateId,
        spread_count: spreads.length,
        saved_at: now,
      },
    ],
    created_by_user_id: createdByUserId,
    created_at: now,
    updated_at: now,
  };
}

/**
 * Applies natural-language designer instructions to the active spread or album.
 */
export function applyNaturalLanguageCommand(
  album: AlbumProject,
  activeSpreadIndex: number,
  instruction: string
): { album: AlbumProject; summary: string } {
  const lower = instruction.trim().toLowerCase();
  const next: AlbumProject = {
    ...album,
    spreads: album.spreads.map((s) => ({
      ...s,
      media_asset_ids: [...s.media_asset_ids],
    })),
    updated_at: nowIso(),
  };

  // Template switches
  if (lower.includes("dark") || lower.includes("obsidian") || lower.includes("luxury")) {
    next.template_id = "obsidian_luxury";
    return { album: next, summary: "Switched album template to Obsidian Luxury (dark matte)." };
  }
  if (lower.includes("minimal") || lower.includes("white") || lower.includes("clean")) {
    next.template_id = "minimal_editorial";
    return { album: next, summary: "Switched album template to Minimal Editorial." };
  }
  if (lower.includes("royal") || lower.includes("gold") || lower.includes("classic") || lower.includes("heritage")) {
    next.template_id = "royal_heritage";
    return { album: next, summary: "Switched album template to Royal Heritage (ivory & gold)." };
  }
  if (lower.includes("pastel") || lower.includes("soft") || lower.includes("pink") || lower.includes("blush")) {
    next.template_id = "pastel_story";
    return { album: next, summary: "Switched album template to Pastel Story." };
  }

  const spread = next.spreads[activeSpreadIndex];
  if (!spread) {
    return { album: next, summary: "No active spread selected." };
  }

  if (lower.includes("arch") || lower.includes("curve") || lower.includes("window")) {
    spread.layout = "editorial_arch";
    return { album: next, summary: `Applied Behance Editorial Arch layout to Spread ${activeSpreadIndex + 1}.` };
  }
  if (lower.includes("overlap") || lower.includes("magazine") || lower.includes("vogue") || lower.includes("editorial")) {
    spread.layout = "magazine_overlap";
    return { album: next, summary: `Applied Magazine Overlap layout to Spread ${activeSpreadIndex + 1}.` };
  }
  if (lower.includes("triptych") || lower.includes("column") || lower.includes("three")) {
    spread.layout = "triptych_story";
    return { album: next, summary: `Applied 3-Column Triptych layout to Spread ${activeSpreadIndex + 1}.` };
  }
  if (lower.includes("monogram") || lower.includes("center") || lower.includes("crest")) {
    spread.layout = "split_monogram";
    return { album: next, summary: `Applied Split Monogram spread to Spread ${activeSpreadIndex + 1}.` };
  }
  if (lower.includes("film") || lower.includes("strip") || lower.includes("contact")) {
    spread.layout = "film_strip";
    return { album: next, summary: `Applied Analog Film Strip layout to Spread ${activeSpreadIndex + 1}.` };
  }

  if (lower.includes("full bleed") || lower.includes("single") || lower.includes("one photo")) {
    spread.layout = "full_bleed";
    spread.media_asset_ids = spread.media_asset_ids.slice(0, 1);
    return { album: next, summary: `Set Spread ${activeSpreadIndex + 1} to Full Bleed (1 hero photo).` };
  }

  if (lower.includes("fewer") || lower.includes("less") || lower.includes("2")) {
    if (spread.media_asset_ids.length > 2) {
      const overflow = spread.media_asset_ids.slice(2);
      spread.media_asset_ids = spread.media_asset_ids.slice(0, 2);
      spread.layout = "split_2";
      next.spreads.splice(activeSpreadIndex + 1, 0, {
        id: generateId(),
        order: activeSpreadIndex + 1,
        title: `${spread.title} (cont.)`,
        layout: overflow.length === 1 ? "full_bleed" : "split_2",
        media_asset_ids: overflow,
      });
      next.spreads.forEach((s, i) => (s.order = i));
      return {
        album: next,
        summary: `Reduced Spread ${activeSpreadIndex + 1} to 2 photos and moved extra photo(s) to a new spread.`,
      };
    }
    spread.layout = "full_bleed";
    return { album: next, summary: `Switched Spread ${activeSpreadIndex + 1} to Full Bleed layout.` };
  }

  if (lower.includes("grid") || lower.includes("4") || lower.includes("four") || lower.includes("more")) {
    spread.layout = "grid_4";
    return { album: next, summary: `Set Spread ${activeSpreadIndex + 1} to 4-Up Grid layout.` };
  }

  if (lower.includes("shuffle") || lower.includes("reorder") || lower.includes("swap") || lower.includes("regenerate")) {
    spread.media_asset_ids.reverse();
    const order: SpreadLayoutType[] = [
      "editorial_arch",
      "magazine_overlap",
      "split_monogram",
      "triptych_story",
      "film_strip",
      "full_bleed",
    ];
    const nextLayout = order[(order.indexOf(spread.layout) + 1) % order.length];
    spread.layout = nextLayout;
    return {
      album: next,
      summary: `Regenerated Spread ${activeSpreadIndex + 1} arrangement (${spread.layout.replace("_", " ")}).`,
    };
  }

  return {
    album: next,
    summary:
      'Try: "use arch layout", "magazine overlap", "triptych", "monogram spread", "film strip", "use fewer photos", or "dark theme".',
  };
}

/**
 * Flags duplicates across spreads, blur/low-res risks, missing cover, and empty spreads.
 * Never silently approves or exports final print files.
 */
export function validateAlbumQuality(
  album: AlbumProject,
  media: MediaAsset[],
  aiResults: AIResult[]
): AlbumQualityIssue[] {
  const issues: AlbumQualityIssue[] = [];
  const mediaById = new Map(media.map((m) => [m.id, m]));
  const aiById = new Map(aiResults.map((r) => [r.media_asset_id, r]));
  const seen = new Map<string, number>();

  if (!album.cover_media_asset_id) {
    issues.push({
      severity: "error",
      code: "missing_cover",
      message: "Album has no cover photo selected.",
    });
  }

  album.spreads.forEach((spread, idx) => {
    if (spread.media_asset_ids.length === 0) {
      issues.push({
        severity: "error",
        code: "empty_spread",
        spread_index: idx,
        message: `Spread ${idx + 1} ("${spread.title}") is empty.`,
      });
    }

    for (const assetId of spread.media_asset_ids) {
      const prevIdx = seen.get(assetId);
      const asset = mediaById.get(assetId);
      const ai = aiById.get(assetId);

      if (prevIdx !== undefined) {
        issues.push({
          severity: "warning",
          code: "duplicate_photo",
          spread_index: idx,
          media_asset_id: assetId,
          message: `"${asset?.file_name ?? assetId.slice(0, 6)}" appears in both Spread ${prevIdx + 1} and Spread ${idx + 1}.`,
        });
      } else {
        seen.set(assetId, idx);
      }

      if (ai?.quality_flags.includes("blur")) {
        issues.push({
          severity: "warning",
          code: "blur_risk",
          spread_index: idx,
          media_asset_id: assetId,
          message: `Blur risk flagged on "${asset?.file_name ?? "photo"}" in Spread ${idx + 1}.`,
        });
      }

      if (ai?.quality_flags.includes("low_resolution")) {
        const isWebPreview = Math.max(ai.resolution_width, ai.resolution_height) >= 1000;
        issues.push({
          severity: "warning",
          code: "low_res",
          spread_index: idx,
          media_asset_id: assetId,
          message: isWebPreview
            ? `"${asset?.file_name ?? "photo"}" is web-compressed (${ai.resolution_width}×${ai.resolution_height}) — fine for digital proofs; attach full camera original for 300 DPI printing.`
            : `Low resolution flagged on "${asset?.file_name ?? "photo"}" (${ai.resolution_width}×${ai.resolution_height}) — verify print DPI.`,
        });
      }
    }
  });

  return issues;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, "$1$1") : clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function fitRectContain(
  imgW: number,
  imgH: number,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number
): { x: number; y: number; w: number; h: number } {
  if (!imgW || !imgH) return { x: boxX, y: boxY, w: boxW, h: boxH };
  const imgRatio = imgW / imgH;
  const boxRatio = boxW / boxH;
  let w = boxW;
  let h = boxH;
  if (imgRatio > boxRatio) {
    h = boxW / imgRatio;
  } else {
    w = boxH * imgRatio;
  }
  return {
    x: boxX + (boxW - w) / 2,
    y: boxY + (boxH - h) / 2,
    w,
    h,
  };
}

function getNaturalSize(src: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => resolve({ w: 0, h: 0 });
    img.src = src;
  });
}

/**
 * Generates a real downloadable multi-page print-ready PDF directly in the browser.
 * Preserves natural image aspect ratio so wide/portrait photos never stretch.
 */
export async function exportAlbumToPdf(
  album: AlbumProject,
  media: MediaAsset[],
  studioName: string,
  includeBleedGuides = true
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const spec = ALBUM_SIZE_SPECS[album.album_size];
  const tpl = ALBUM_TEMPLATES[album.template_id];
  const mediaById = new Map(media.map((m) => [m.id, m]));

  const pageW = spec.widthIn;
  const pageH = spec.heightIn;
  const orientation = pageW >= pageH ? "landscape" : "portrait";

  const doc = new jsPDF({
    orientation,
    unit: "in",
    format: [pageW, pageH],
  });

  const paintBackground = () => {
    const [r, g, b] = hexToRgb(tpl.bgHex);
    doc.setFillColor(r, g, b);
    doc.rect(0, 0, pageW, pageH, "F");

    if (includeBleedGuides) {
      const [ar, ag, ab] = hexToRgb(tpl.accentHex);
      doc.setDrawColor(ar, ag, ab);
      doc.setLineWidth(0.01);
      doc.setLineDashPattern([0.08, 0.08], 0);
      doc.rect(
        spec.bleedIn,
        spec.bleedIn,
        pageW - spec.bleedIn * 2,
        pageH - spec.bleedIn * 2
      );
      doc.setLineDashPattern([], 0);
    }
  };

  // COVER PAGE
  paintBackground();
  const cover = album.cover_media_asset_id
    ? mediaById.get(album.cover_media_asset_id)
    : undefined;
  const [tr, tg, tb] = hexToRgb(tpl.textHex);
  const [mr, mg, mb] = hexToRgb(tpl.mutedTextHex);

  if (cover?.thumbnail_url || cover?.download_url) {
    try {
      const src = cover.thumbnail_url || cover.download_url || "";
      const { w: nw, h: nh } = await getNaturalSize(src);
      const rect = fitRectContain(nw, nh, 0.9, 0.85, pageW - 1.8, pageH - 2.55);
      doc.addImage(src, "JPEG", rect.x, rect.y, rect.w, rect.h, undefined, "FAST");
    } catch {
      // skip if image decode fails
    }
  }
  doc.setTextColor(tr, tg, tb);
  doc.setFontSize(22);
  doc.text(album.title, pageW / 2, pageH - 1.15, { align: "center" });
  doc.setTextColor(mr, mg, mb);
  doc.setFontSize(11);
  doc.text(`${studioName} · ${spec.label} · v${album.version}`, pageW / 2, pageH - 0.8, {
    align: "center",
  });

  // SPREAD PAGES
  for (const spread of album.spreads) {
    doc.addPage([pageW, pageH], orientation);
    paintBackground();

    const margin = 0.6;
    const gap = 0.2;
    const headerH = 0.7;
    const contentX = margin;
    const contentY = margin + headerH;
    const contentW = pageW - margin * 2;
    const contentH = pageH - margin * 2 - headerH - 0.35;

    doc.setTextColor(tr, tg, tb);
    doc.setFontSize(14);
    doc.text(spread.title, margin, margin + 0.32);

    const ids = spread.media_asset_ids;
    const slots: { x: number; y: number; w: number; h: number }[] = [];

    if (ids.length <= 1 || spread.layout === "full_bleed") {
      slots.push({ x: contentX, y: contentY, w: contentW, h: contentH });
    } else if (spread.layout === "triptych_story" && ids.length >= 3) {
      const w = (contentW - gap * 2) / 3;
      slots.push({ x: contentX, y: contentY, w, h: contentH });
      slots.push({ x: contentX + w + gap, y: contentY, w, h: contentH });
      slots.push({ x: contentX + (w + gap) * 2, y: contentY, w, h: contentH });
    } else if (spread.layout === "film_strip") {
      const count = Math.min(4, Math.max(1, ids.length));
      const w = (contentW - gap * (count - 1)) / count;
      const h = contentH * 0.68;
      const y = contentY + (contentH - h) / 2;
      for (let i = 0; i < count; i++) {
        slots.push({ x: contentX + i * (w + gap), y, w, h });
      }
    } else if (spread.layout === "magazine_overlap" && ids.length >= 2) {
      slots.push({ x: contentX, y: contentY, w: contentW * 0.56, h: contentH });
      slots.push({
        x: contentX + contentW * 0.48,
        y: contentY + contentH * 0.2,
        w: contentW * 0.48,
        h: contentH * 0.66,
      });
    } else if (
      ids.length === 2 ||
      spread.layout === "split_2" ||
      spread.layout === "split_monogram" ||
      spread.layout === "editorial_arch"
    ) {
      const w = (contentW - gap * 1.6) / 2;
      slots.push({ x: contentX, y: contentY, w, h: contentH });
      slots.push({ x: contentX + w + gap * 1.6, y: contentY, w, h: contentH });
    } else if (spread.layout === "feature_3" || ids.length === 3) {
      const leftW = contentW * 0.58;
      const rightW = contentW - leftW - gap;
      const rightH = (contentH - gap) / 2;
      slots.push({ x: contentX, y: contentY, w: leftW, h: contentH });
      slots.push({ x: contentX + leftW + gap, y: contentY, w: rightW, h: rightH });
      slots.push({
        x: contentX + leftW + gap,
        y: contentY + rightH + gap,
        w: rightW,
        h: rightH,
      });
    } else {
      const w = (contentW - gap) / 2;
      const h = (contentH - gap) / 2;
      slots.push({ x: contentX, y: contentY, w, h });
      slots.push({ x: contentX + w + gap, y: contentY, w, h });
      slots.push({ x: contentX, y: contentY + h + gap, w, h });
      slots.push({ x: contentX + w + gap, y: contentY + h + gap, w, h });
    }

    for (let idx = 0; idx < slots.length; idx++) {
      const slot = slots[idx];
      const assetId = ids[idx];
      if (!assetId) continue;
      const asset = mediaById.get(assetId);
      const src = asset?.thumbnail_url || asset?.download_url;
      if (!src) continue;
      try {
        const { w: nw, h: nh } = await getNaturalSize(src);
        const rect = fitRectContain(nw, nh, slot.x, slot.y, slot.w, slot.h);
        doc.addImage(src, "JPEG", rect.x, rect.y, rect.w, rect.h, undefined, "FAST");
      } catch {
        // leave slot blank if unreadable
      }
    }

    if (spread.caption) {
      doc.setTextColor(mr, mg, mb);
      doc.setFontSize(9.5);
      doc.text(spread.caption, pageW / 2, pageH - 0.42, { align: "center" });
    }
  }

  const safeName = album.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  doc.save(`${safeName || "lensflow-album"}-v${album.version}.pdf`);
}
