import type {
  AIResult,
  AlbumArtStyle,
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
import {
  PRO_ART_STYLES,
  getArtStyleSpec,
  getCategoryStampText,
  getDefaultArtStyleForCategory,
  type ProArtStyleSpec,
} from "./styles";
import { generateSlideQuote, quoteSeedFromName } from "./quotes";
import {
  computeSmartCropRect,
  detectSmartFocusPoint,
  type SmartFocusPoint,
} from "./face-crop";
import {
  ALBUM_CATEGORIES,
  FULL_ALBUM_TEMPLATES,
  FULL_ALBUM_TEMPLATES_BY_ID,
  MOSAIC_BLUEPRINTS,
  getMosaicBlueprint,
  getTemplateSpec,
  type AlbumCategory,
  type AlbumTemplateSpec,
  type DecorationStyle,
  type MosaicSlot,
} from "./templates";

export {
  ALBUM_CATEGORIES,
  FULL_ALBUM_TEMPLATES,
  FULL_ALBUM_TEMPLATES_BY_ID,
  MOSAIC_BLUEPRINTS,
  PRO_ART_STYLES,
  generateSlideQuote,
  getArtStyleSpec,
  getCategoryStampText,
  getDefaultArtStyleForCategory,
  getMosaicBlueprint,
  getTemplateSpec,
  quoteSeedFromName,
};
export type {
  AlbumCategory,
  AlbumTemplateSpec,
  DecorationStyle,
  MosaicSlot,
  ProArtStyleSpec,
};

/**
 * Legacy ID aliases so any albums saved with Stage 4 v1 template IDs still load
 * seamlessly onto matching panoramic Karizma templates.
 */
const LEGACY_TEMPLATE_ALIASES: Record<string, string> = {
  royal_heritage: "wed_royal_maroon",
  minimal_editorial: "eng_paris_minimal",
  obsidian_luxury: "wed_sangeet_glam",
  pastel_story: "eng_sunset_romance",
};

export function resolveTemplateSpec(templateId: string): AlbumTemplateSpec {
  const mapped = LEGACY_TEMPLATE_ALIASES[templateId] ?? templateId;
  return getTemplateSpec(mapped);
}

/**
 * Compatibility view for components expecting a Record keyed by template ID.
 */
export const ALBUM_TEMPLATES: Record<string, AlbumTemplateSpec> = new Proxy(
  FULL_ALBUM_TEMPLATES_BY_ID,
  {
    get(target, prop: string) {
      if (typeof prop !== "string") return undefined;
      return target[prop] ?? resolveTemplateSpec(prop);
    },
  }
);

export const ALBUM_SIZE_SPECS: Record<
  AlbumSize,
  { label: string; widthIn: number; heightIn: number; bleedIn: number }
> = {
  "12x36": {
    label: "12×36 in Karizma Panoramic",
    widthIn: 36,
    heightIn: 12,
    bleedIn: 0.25,
  },
  "12x24": {
    label: "12×24 in Flush Layflat",
    widthIn: 24,
    heightIn: 12,
    bleedIn: 0.25,
  },
  "12x18": {
    label: "12×18 in Layflat (Royal)",
    widthIn: 18,
    heightIn: 12,
    bleedIn: 0.25,
  },
  "12x12": {
    label: "12×12 in Square (Classic)",
    widthIn: 12,
    heightIn: 12,
    bleedIn: 0.25,
  },
  "10x15": {
    label: "10×15 in Classic",
    widthIn: 15,
    heightIn: 10,
    bleedIn: 0.25,
  },
  "8x12": {
    label: "8×12 in Compact",
    widthIn: 12,
    heightIn: 8,
    bleedIn: 0.2,
  },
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
  template: AlbumTemplateSpec;
  score: number;
  reason: string;
}

export interface EventTemplateMatch {
  category: AlbumCategory;
  detectedLabel: string;
  matchedKeyword?: string;
  reason: string;
  confidence: number;
  templates: TemplateRecommendation[];
}

const CATEGORY_SIGNALS: {
  category: AlbumCategory;
  label: string;
  keywords: string[];
}[] = [
  {
    category: "Sports & Action",
    label: "Sports & Tournament",
    keywords: [
      "cricket",
      "ipl",
      "match",
      "tournament",
      "football",
      "soccer",
      "kabaddi",
      "badminton",
      "tennis",
      "basketball",
      "volleyball",
      "marathon",
      "race",
      "athletic",
      "sports",
      "sport",
      "stadium",
      "ground",
      "pitch",
      "trophy",
      "championship",
      "league",
      "cup",
      "premier",
      "team",
    ],
  },
  {
    category: "Baby Shower",
    label: "Baby Shower & Maternity",
    keywords: [
      "baby shower",
      "baby",
      "seemantam",
      "valakappu",
      "godh bharai",
      "maternity",
      "newborn",
      "cradle",
      "naming ceremony",
      "naming",
      "shower",
      "toddler",
      "gender reveal",
    ],
  },
  {
    category: "Engagement",
    label: "Engagement & Pre-Wedding",
    keywords: [
      "engagement",
      "engaged",
      "ring ceremony",
      "pre-wedding",
      "prewedding",
      "pre wedding",
      "roka",
      "save the date",
      "betrothal",
      "couple shoot",
      "nichayathartham",
    ],
  },
  {
    category: "Wedding",
    label: "Wedding & Reception",
    keywords: [
      "wedding",
      "marriage",
      "muhurth",
      "nikah",
      "kalyanam",
      "shaadi",
      "bridal",
      "bride",
      "groom",
      "sangeet",
      "haldi",
      "mehendi",
      "mehndi",
      "reception",
      "baraat",
      "walima",
      "mandap",
    ],
  },
  {
    category: "Birthday",
    label: "Birthday & Party",
    keywords: [
      "birthday",
      "bday",
      "b-day",
      "first birthday",
      "1st birthday",
      "sweet 16",
      "cake smash",
      "kids party",
      "party",
    ],
  },
  {
    category: "Anniversary",
    label: "Anniversary & Jubilee",
    keywords: [
      "anniversary",
      "jubilee",
      "25th",
      "50th",
      "silver jubilee",
      "golden jubilee",
      "vow renewal",
    ],
  },
  {
    category: "Graduation",
    label: "Graduation & Corporate",
    keywords: [
      "graduation",
      "convocation",
      "alumni",
      "farewell",
      "campus",
      "college",
      "school",
      "degree",
      "corporate",
      "summit",
      "conference",
      "award",
      "seminar",
      "startup",
      "office",
      "workshop",
    ],
  },
  {
    category: "Special Events",
    label: "Special Event & Celebration",
    keywords: [
      "housewarming",
      "grihapravesam",
      "half saree",
      "half-saree",
      "puberty",
      "reunion",
      "family",
      "festival",
      "cultural",
      "gala",
      "diwali",
      "pongal",
      "onam",
      "christmas",
      "concert",
      "portrait",
      "photoshoot",
    ],
  },
];

function isDarkHex(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return r * 0.299 + g * 0.587 + b * 0.114 < 110;
}

/**
 * AI Event-to-Template Classifier:
 * Inspects event name, event_type, venue, description, and AI scene tags
 * so ONLY templates suitable for this exact occasion are shown (e.g. a
 * "cricket event" shows ONLY Sports & Action templates, never Wedding/Baby Shower).
 */
export function classifyEventCategory(
  event: Pick<EventRecord, "name" | "event_type" | "venue" | "description">,
  photoCount: number,
  aiResults: AIResult[]
): EventTemplateMatch {
  const typeText = (event.event_type ?? "").toLowerCase();
  const detailText = `${event.name ?? ""} ${event.venue ?? ""} ${event.description ?? ""}`.toLowerCase();
  const fullText = `${typeText} ${detailText}`;

  let best: {
    category: AlbumCategory;
    label: string;
    score: number;
    keyword?: string;
    fromName: boolean;
  } | null = null;

  for (const sig of CATEGORY_SIGNALS) {
    let score = 0;
    let hitKeyword: string | undefined;
    let fromName = false;

    for (const kw of sig.keywords) {
      // Exact word boundary check for short keywords to avoid false hits (e.g. "cup" inside "couple")
      const pattern =
        kw.length <= 4
          ? new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i")
          : null;

      const hitInType = pattern ? pattern.test(typeText) : typeText.includes(kw);
      const hitInDetail = pattern ? pattern.test(detailText) : detailText.includes(kw);

      if (hitInDetail) {
        score += 35;
        if (!hitKeyword) hitKeyword = kw;
        fromName = true;
      }
      if (hitInType && typeText !== "other") {
        score += 45;
        if (!hitKeyword) hitKeyword = kw;
      }
    }

    if (score > 0 && (!best || score > best.score)) {
      best = {
        category: sig.category,
        label: sig.label,
        score,
        keyword: hitKeyword,
        fromName,
      };
    }
  }

  // Fallback when event_type is "Other" with no clear keyword
  const resolved = best ?? {
    category: "Special Events" as AlbumCategory,
    label: event.event_type && event.event_type !== "Other" ? event.event_type : "Special Events",
    score: 50,
    keyword: undefined,
    fromName: false,
  };

  const confidence = Math.min(99, resolved.score >= 45 ? 96 : resolved.score >= 35 ? 92 : 76);

  const avgExposure = aiResults.length
    ? aiResults.reduce((s, r) => s + r.exposure_score, 0) / aiResults.length
    : 80;
  const hasReception = aiResults.some((r) => r.suggested_scene === "Reception");

  const matched = FULL_ALBUM_TEMPLATES.filter((t) => t.category === resolved.category)
    .map((template, index) => {
      let score = 88;
      const notes: string[] = [`Tailored for ${resolved.label}`];
      if (isDarkHex(template.bgHex) && (hasReception || avgExposure < 68 || resolved.category === "Sports & Action")) {
        score += 7;
        notes.push("High-contrast action & lighting look");
      } else if (template.gutterPx <= 5) {
        score += 4;
        notes.push("Flush-mount 30-slide panorama");
      }
      const tie = (60 - index) * 0.01;
      return {
        template,
        score: Math.min(99, Math.round(score + tie)),
        reason: notes.join(" · "),
      };
    })
    .sort((a, b) => b.score - a.score);

  const reason = resolved.keyword
    ? resolved.fromName
      ? `AI detected "${resolved.keyword}" in "${event.name}" — showing only ${matched.length} ${resolved.label} templates.`
      : `AI matched event type "${event.event_type}" — showing only ${matched.length} ${resolved.label} templates.`
    : `Showing ${matched.length} versatile ${resolved.label} templates for ${photoCount} photo(s).`;

  return {
    category: resolved.category,
    detectedLabel: resolved.label,
    matchedKeyword: resolved.keyword,
    reason,
    confidence,
    templates: matched,
  };
}

export function recommendTemplates(
  eventType: string,
  photoCount: number,
  aiResults: AIResult[],
  eventMeta?: { name?: string; venue?: string; description?: string }
): TemplateRecommendation[] {
  const match = classifyEventCategory(
    {
      name: eventMeta?.name ?? "",
      event_type: eventType,
      venue: eventMeta?.venue ?? "",
      description: eventMeta?.description,
    },
    photoCount,
    aiResults
  );
  return match.templates;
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

export type AlbumPacingMode = "auto" | "compact" | "full_30";

export interface SlidePlanPreview {
  slideCount: number;
  photoCount: number;
  mode: AlbumPacingMode;
  slotsPerSlide: number[];
  duplicateCount: number;
  summary: string;
}

/**
 * Picks a Karizma mosaic blueprint whose slot count matches `chunkSize` and
 * whose slot aspect ratios best match the chunk's portrait/landscape photos.
 */
function pickBestBlueprintForChunk(
  chunk: MediaAsset[],
  aiById: Map<string, AIResult>,
  slideIndex: number,
  seedOffset: number
) {
  const exactCount = chunk.length;
  const exactCandidates = MOSAIC_BLUEPRINTS.filter(
    (bp) => bp.slots.length === exactCount
  );
  const pool =
    exactCandidates.length > 0
      ? exactCandidates
      : MOSAIC_BLUEPRINTS.filter((bp) => bp.slots.length >= exactCount).sort(
          (a, b) => a.slots.length - b.slots.length
        );

  const candidates = pool.length > 0 ? pool : [MOSAIC_BLUEPRINTS[0]];

  // Count portrait vs landscape photos in this chunk (default portrait ratio check for 2:1 panoramic spread)
  // On a 2:1 spread with a 12x6 grid, each grid unit is 1:1 square, so colSpan > rowSpan = landscape, rowSpan > colSpan = portrait!
  const orientations = chunk.map((asset) => {
    const ai = aiById.get(asset.id);
    const w = ai?.resolution_width ?? 0;
    const h = ai?.resolution_height ?? 0;
    if (!w || !h) return 0; // unknown
    return w / h; // >1 landscape, <1 portrait
  });

  const scored = candidates.map((bp, idx) => {
    let score = 0;
    // Prefer blueprint variety across slides using slideIndex + seedOffset
    const varietyRank = (idx + slideIndex + seedOffset) % candidates.length;
    score -= varietyRank * 0.2;

    // Reward matching photo aspect ratio to slot aspect ratio
    bp.slots.forEach((slot, sIdx) => {
      const slotRatio = slot.colSpan / Math.max(1, slot.rowSpan);
      const imgRatio = orientations[sIdx] ?? 0;
      if (imgRatio > 0) {
        const diff = Math.abs(Math.log(slotRatio / imgRatio));
        score += Math.max(0, 3 - diff * 2.2);
      }
    });

    // Opener prefers clean dramatic layouts (1 hero or 2 dual)
    if (slideIndex === 0 && (bp.id === "kz_1_panoramic" || bp.id === "kz_2_dual_hero")) {
      score += 2.5;
    }

    return { bp, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0].bp;
}

/**
 * Computes balanced chunk sizes for N selected photos across up to 30 slides.
 * Strictly avoids duplicating photos unless the user explicitly chooses "full_30"
 * with fewer photos than 30.
 */
function computeOptimalChunkSizes(
  photoCount: number,
  mode: AlbumPacingMode
): number[] {
  if (photoCount <= 0) return [];

  if (mode === "full_30") {
    const slides = Math.min(30, 30);
    // Use realistic Karizma cadence (3-8 slots per slide)
    return Array.from({ length: slides }, (_, i) => {
      if (i === 0) return Math.min(6, Math.max(1, photoCount));
      const pattern = [6, 5, 7, 4, 8, 5, 6, 4];
      return pattern[i % pattern.length];
    });
  }

  // Optimal target photos per slide based on album density mode
  const maxSlides = 30;
  if (photoCount === 1) return [1];
  if (photoCount === 2) return [2];
  if (photoCount === 3) return [3];
  if (photoCount === 4) return mode === "compact" ? [4] : [2, 2];
  if (photoCount === 5) return mode === "compact" ? [5] : [2, 3];
  if (photoCount === 6) return mode === "compact" ? [6] : [3, 3];
  if (photoCount === 7) return mode === "compact" ? [7] : [1, 3, 3]; // Dramatic opener + 2 balanced triptychs!
  if (photoCount === 8) return mode === "compact" ? [8] : [2, 3, 3];

  const avgPerSlide = mode === "compact" ? 6.2 : 4.6;
  const targetSlides = Math.max(
    2,
    Math.min(maxSlides, Math.ceil(photoCount / avgPerSlide))
  );

  // Reserve a dramatic 1-photo or 2-photo opener when total slides >= 4 and photoCount >= 10
  const chunks: number[] = [];
  let remaining = photoCount;
  let slidesLeft = targetSlides;

  if (targetSlides >= 4 && remaining >= 10 && mode === "auto") {
    const opener = remaining >= 18 ? 1 : 2;
    chunks.push(opener);
    remaining -= opener;
    slidesLeft--;
  }

  while (slidesLeft > 0 && remaining > 0) {
    const take = Math.max(
      1,
      Math.min(8, Math.ceil(remaining / slidesLeft))
    );
    chunks.push(take);
    remaining -= take;
    slidesLeft--;
  }

  // If photoCount > 240, cap at 30 slides (max 8 per slide)
  return chunks.slice(0, maxSlides);
}

/**
 * Preview helper so the UI can show the exact AI slide plan immediately as the
 * user checks/unchecks photos ("7 selected photos -> 3 slides, 0 repeats").
 */
export function previewAlbumPlan(
  selectedPhotoCount: number,
  mode: AlbumPacingMode = "auto"
): SlidePlanPreview {
  if (selectedPhotoCount <= 0) {
    return {
      slideCount: 0,
      photoCount: 0,
      mode,
      slotsPerSlide: [],
      duplicateCount: 0,
      summary: "Select at least 1 photo to build an album.",
    };
  }
  const sizes = computeOptimalChunkSizes(selectedPhotoCount, mode);
  const totalSlots = sizes.reduce((a, b) => a + b, 0);
  const duplicateCount = Math.max(0, totalSlots - selectedPhotoCount);
  const breakdown = sizes.map((n, i) => `S${i + 1}:${n}p`).join(" · ");

  const summary =
    duplicateCount === 0
      ? `AI planned ${sizes.length} slide${sizes.length === 1 ? "" : "s"} for ${selectedPhotoCount} photo${selectedPhotoCount === 1 ? "" : "s"} (0 repeats)`
      : `Full ${sizes.length}-slide album (${totalSlots} slots cycling ${selectedPhotoCount} photo${selectedPhotoCount === 1 ? "" : "s"})`;

  return {
    slideCount: sizes.length,
    photoCount: selectedPhotoCount,
    mode,
    slotsPerSlide: sizes,
    duplicateCount,
    summary: sizes.length <= 8 ? `${summary} · ${breakdown}` : summary,
  };
}

/**
 * Generates an AI-optimized panoramic mosaic album strictly sized to the user's
 * selected photos (1..30 slides). Zero repeated photos in "auto" / "compact" mode;
 * orientation-matched Karizma mosaic slots on every spread.
 */
export function generateAlbumDraft(params: {
  studioId: string;
  event: EventRecord;
  media: MediaAsset[];
  aiResults: AIResult[];
  templateId: AlbumTemplateId;
  albumSize: AlbumSize;
  pacingMode?: AlbumPacingMode;
  targetSpreadCount?: number;
  createdByUserId: string;
}): AlbumProject {
  const {
    studioId,
    event,
    media,
    aiResults,
    templateId,
    albumSize,
    pacingMode = "auto",
    createdByUserId,
  } = params;

  const tpl = resolveTemplateSpec(templateId);
  const aiById = new Map(aiResults.map((r) => [r.media_asset_id, r]));

  // When user explicitly picked photos, use them as-is; only exclude flagged items if still >0
  const eligible = media.filter(
    (m) => aiById.get(m.id)?.review_status !== "excluded"
  );
  const pool = eligible.length > 0 ? eligible : media;

  // Pick strongest cover photo (highest quality score, fewest flags)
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
    ? `Selected for highest quality score (${coverAi?.quality_score ?? 80}/100), balanced framing, and ${coverAi?.suggested_scene ?? "event"} mood.`
    : undefined;

  // Story arc sequencing (Venue -> Portraits -> Ceremony -> Family -> Group -> Candid -> Reception)
  const sequenced = [...pool].sort((a, b) => {
    const sa = SCENE_STORY_ORDER[aiById.get(a.id)?.suggested_scene ?? "Candid"] ?? 6;
    const sb = SCENE_STORY_ORDER[aiById.get(b.id)?.suggested_scene ?? "Candid"] ?? 6;
    if (sa !== sb) return sa - sb;
    return (
      (aiById.get(b.id)?.quality_score ?? 70) -
      (aiById.get(a.id)?.quality_score ?? 70)
    );
  });

  const chunkSizes = computeOptimalChunkSizes(sequenced.length, pacingMode);
  const seedOffset = tpl.id.length % 7;

  let cursor = 0;
  const spreads: AlbumSpread[] = chunkSizes.map((slotCount, idx) => {
    const slideSpec = tpl.slides[idx % tpl.slides.length];
    const chunk: MediaAsset[] = [];

    if (pacingMode === "full_30") {
      const usedOnSlide = new Set<string>();
      for (let s = 0; s < slotCount; s++) {
        let chosen = sequenced[(cursor + s) % sequenced.length];
        if (sequenced.length >= slotCount) {
          let guard = 0;
          while (usedOnSlide.has(chosen.id) && guard < sequenced.length) {
            cursor++;
            chosen = sequenced[(cursor + s) % sequenced.length];
            guard++;
          }
        }
        usedOnSlide.add(chosen.id);
        chunk.push(chosen);
      }
      cursor =
        (cursor + Math.max(1, Math.min(slotCount, sequenced.length - 1))) %
        Math.max(1, sequenced.length);
    } else {
      for (let s = 0; s < slotCount && cursor < sequenced.length; s++) {
        chunk.push(sequenced[cursor++]);
      }
    }

    const bp = pickBestBlueprintForChunk(chunk, aiById, idx, seedOffset);
    // Align chunk photo order to match slot orientation when chunk matches slot count
    const placedIds = chunk.map((c) => c.id);
    const shortQuote = generateSlideQuote(
      event.name,
      tpl.category,
      idx,
      quoteSeedFromName(event.name)
    );

    return {
      id: generateId(),
      order: idx,
      title: idx === 0 ? event.name : slideSpec.title,
      caption: shortQuote,
      layout: "mosaic",
      mosaic_id: bp.id,
      art_style: getDefaultArtStyleForCategory(tpl.category),
      show_caption_ribbon: true,
      media_asset_ids: placedIds,
    };
  });

  const now = nowIso();
  return {
    id: generateId(),
    studio_id: studioId,
    event_id: event.id,
    title: `${event.name} — ${tpl.name}`,
    album_size: albumSize,
    template_id: tpl.id,
    cover_media_asset_id: coverAsset?.id,
    cover_reason: coverReason,
    spreads,
    status: "draft",
    version: 1,
    version_history: [
      {
        version: 1,
        label: `${tpl.name} · ${spreads.length} slide${spreads.length === 1 ? "" : "s"} (${pool.length} photos)`,
        template_id: tpl.id,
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
 * Re-skins an existing album to a newly picked template WITHOUT artificially
 * expanding its slide count or adding duplicate photos!
 */
export function switchAlbumTemplate(
  album: AlbumProject,
  newTemplateId: AlbumTemplateId,
  media: MediaAsset[]
): AlbumProject {
  const tpl = resolveTemplateSpec(newTemplateId);
  const mediaById = new Map(media.map((m) => [m.id, m]));
  const emptyAi = new Map<string, AIResult>();
  const seedOffset = tpl.id.length % 7;

  const spreads: AlbumSpread[] = album.spreads.map((existing, i) => {
    const slideSpec = tpl.slides[i % tpl.slides.length];
    const existingAssets = existing.media_asset_ids
      .map((id) => mediaById.get(id))
      .filter((x): x is MediaAsset => Boolean(x));

    const bp =
      existingAssets.length > 0
        ? pickBestBlueprintForChunk(existingAssets, emptyAi, i, seedOffset)
        : getMosaicBlueprint(slideSpec.mosaicId);

    return {
      ...existing,
      order: i,
      title: i === 0 ? existing.title : slideSpec.title,
      layout: "mosaic",
      mosaic_id: bp.id,
      art_style: existing.art_style ?? getDefaultArtStyleForCategory(tpl.category),
    };
  });

  return {
    ...album,
    template_id: tpl.id,
    spreads,
    updated_at: nowIso(),
  };
}

/**
 * Applies one of the 8 Pro Photoshop-grade background styles across the whole
 * album or a single active spread.
 */
export function applyArtStyleToAlbum(
  album: AlbumProject,
  artStyle: AlbumArtStyle,
  scope: "all" | "active" = "all",
  activeSpreadIndex = 0
): AlbumProject {
  return {
    ...album,
    spreads: album.spreads.map((sp, idx) =>
      scope === "all" || idx === activeSpreadIndex ? { ...sp, art_style: artStyle } : sp
    ),
    updated_at: nowIso(),
  };
}

/**
 * Generates fresh 2–3 word occasion-matched poetic quotes across every slide
 * in an album (works on both newly generated and older saved drafts!).
 */
export function applyEventQuotesToAlbum(
  album: AlbumProject,
  eventName: string,
  category: AlbumCategory,
  extraOffset = 0
): AlbumProject {
  const seed = quoteSeedFromName(eventName) + extraOffset;
  return {
    ...album,
    spreads: album.spreads.map((sp, idx) => ({
      ...sp,
      caption: generateSlideQuote(eventName, category, idx, seed),
      show_caption_ribbon: true,
    })),
    updated_at: nowIso(),
  };
}

/**
 * Applies natural-language designer instructions to the active slide or entire album.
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

  // Occasion / style template switches
  const matchByKeyword: [string[], string][] = [
    [["cricket", "stadium", "match", "sports"], "spt_cricket_stadium"],
    [["trophy", "champion", "ipl", "blaze"], "spt_match_blaze"],
    [["jersey", "crimson team"], "spt_team_crimson"],
    [["maroon", "royal", "gold", "karizma"], "wed_royal_maroon"],
    [["silk", "south", "kanjeevaram", "temple"], "wed_south_silk"],
    [["haldi", "marigold", "yellow"], "wed_haldi_marigold"],
    [["dark", "obsidian", "sangeet", "midnight", "night"], "wed_sangeet_glam"],
    [["minimal", "white", "clean", "paris"], "eng_paris_minimal"],
    [["baby", "blue", "cloud"], "baby_cloud_blue"],
    [["pink", "blossom", "blush"], "baby_blossom_pink"],
    [["birthday", "confetti", "pop"], "bday_first_confetti"],
    [["silver", "25"], "ann_silver_jubilee"],
    [["50", "golden"], "ann_golden_50th"],
    [["grad", "navy", "scholar"], "grad_scholar_navy"],
  ];

  for (const [keywords, targetId] of matchByKeyword) {
    if (keywords.some((k) => lower.includes(k))) {
      next.template_id = targetId;
      const spec = resolveTemplateSpec(targetId);
      return {
        album: next,
        summary: `Switched theme to "${spec.name}" (${spec.category}).`,
      };
    }
  }

  const spread = next.spreads[activeSpreadIndex];
  if (!spread) {
    return { album: next, summary: "No active slide selected." };
  }

  // Mosaic blueprint swaps on active slide
  if (lower.includes("8") || lower.includes("eight") || lower.includes("sample")) {
    spread.layout = "mosaic";
    spread.mosaic_id = "kz_8_sample_row1";
    return { album: next, summary: `Applied Royal 8-Photo Panorama to Slide ${activeSpreadIndex + 1}.` };
  }
  if (lower.includes("7") || lower.includes("seven")) {
    spread.layout = "mosaic";
    spread.mosaic_id = "kz_7_sample_row3";
    return { album: next, summary: `Applied Arch Courtyard 7-Photo Mosaic to Slide ${activeSpreadIndex + 1}.` };
  }
  if (lower.includes("arch")) {
    spread.layout = "mosaic";
    spread.mosaic_id = "kz_5_center_arch";
    return { album: next, summary: `Applied Center Arch Sanctuary layout to Slide ${activeSpreadIndex + 1}.` };
  }
  if (lower.includes("circle") || lower.includes("cameo")) {
    spread.layout = "mosaic";
    spread.mosaic_id = "kz_3_cameo";
    return { album: next, summary: `Applied Cameo Portrait Spread to Slide ${activeSpreadIndex + 1}.` };
  }
  if (lower.includes("full") || lower.includes("single") || lower.includes("one photo")) {
    spread.layout = "mosaic";
    spread.mosaic_id = "kz_1_panoramic";
    return { album: next, summary: `Applied Signature Full Panorama to Slide ${activeSpreadIndex + 1}.` };
  }
  if (lower.includes("shuffle") || lower.includes("reorder") || lower.includes("swap")) {
    spread.media_asset_ids.reverse();
    const idx = MOSAIC_BLUEPRINTS.findIndex((b) => b.id === spread.mosaic_id);
    const nextBp = MOSAIC_BLUEPRINTS[(idx + 1) % MOSAIC_BLUEPRINTS.length];
    spread.layout = "mosaic";
    spread.mosaic_id = nextBp.id;
    return {
      album: next,
      summary: `Shuffled Slide ${activeSpreadIndex + 1} into "${nextBp.name}".`,
    };
  }
  if (lower.includes("ribbon") || lower.includes("caption")) {
    spread.show_caption_ribbon = !spread.show_caption_ribbon;
    return {
      album: next,
      summary: `${spread.show_caption_ribbon ? "Added" : "Removed"} caption ribbon on Slide ${activeSpreadIndex + 1}.`,
    };
  }

  // Fallback: cycle next panoramic mosaic blueprint
  const idx = MOSAIC_BLUEPRINTS.findIndex((b) => b.id === spread.mosaic_id);
  const nextBp = MOSAIC_BLUEPRINTS[(idx + 1) % MOSAIC_BLUEPRINTS.length];
  spread.layout = "mosaic";
  spread.mosaic_id = nextBp.id;
  return {
    album: next,
    summary: `Applied "${nextBp.name}" to Slide ${activeSpreadIndex + 1}. Try: "8 photo", "arch", "cameo", "full bleed", "maroon", "baby blue", or "dark theme".`,
  };
}

/**
 * Smart quality validator for 30-slide panoramic albums.
 * Summarizes intentional photo reuse cleanly when the event has fewer photos than
 * total mosaic slots, while still flagging missing covers, empty slides, blur, and low DPI.
 */
export function validateAlbumQuality(
  album: AlbumProject,
  media: MediaAsset[],
  aiResults: AIResult[]
): AlbumQualityIssue[] {
  const issues: AlbumQualityIssue[] = [];
  const mediaById = new Map(media.map((m) => [m.id, m]));
  const aiById = new Map(aiResults.map((r) => [r.media_asset_id, r]));

  if (!album.cover_media_asset_id) {
    issues.push({
      severity: "error",
      code: "missing_cover",
      message: "Album has no cover photo selected.",
    });
  }

  let totalSlotsUsed = 0;
  const uniquePlaced = new Set<string>();
  const lowResWarned = new Set<string>();
  const blurWarned = new Set<string>();
  let sameSlideDupCount = 0;

  album.spreads.forEach((spread, idx) => {
    const bp = getMosaicBlueprint(spread.mosaic_id);
    const activeCount =
      spread.layout === "mosaic"
        ? bp.slots.length
        : spread.media_asset_ids.length;
    totalSlotsUsed += activeCount;

    if (spread.media_asset_ids.length === 0) {
      issues.push({
        severity: "error",
        code: "empty_spread",
        spread_index: idx,
        message: `Slide ${idx + 1} ("${spread.title}") is empty.`,
      });
      return;
    }

    const slideSeen = new Set<string>();
    for (const assetId of spread.media_asset_ids.slice(0, activeCount)) {
      uniquePlaced.add(assetId);
      if (slideSeen.has(assetId)) {
        sameSlideDupCount++;
      }
      slideSeen.add(assetId);

      const asset = mediaById.get(assetId);
      const ai = aiById.get(assetId);

      if (ai?.quality_flags.includes("blur") && !blurWarned.has(assetId)) {
        blurWarned.add(assetId);
        issues.push({
          severity: "warning",
          code: "blur_risk",
          spread_index: idx,
          media_asset_id: assetId,
          message: `Blur risk flagged on "${asset?.file_name ?? "photo"}" — consider swapping before final print.`,
        });
      }

      if (
        ai?.quality_flags.includes("low_resolution") &&
        !lowResWarned.has(assetId)
      ) {
        lowResWarned.add(assetId);
        const isWebPreview =
          Math.max(ai.resolution_width, ai.resolution_height) >= 1000;
        issues.push({
          severity: "warning",
          code: "low_res",
          spread_index: idx,
          media_asset_id: assetId,
          message: isWebPreview
            ? `"${asset?.file_name ?? "photo"}" is web-compressed (${ai.resolution_width}×${ai.resolution_height}) — fine for digital proofs; attach camera original for 300 DPI printing.`
            : `Low resolution on "${asset?.file_name ?? "photo"}" (${ai.resolution_width}×${ai.resolution_height}) — verify print DPI.`,
        });
      }
    }
  });

  if (totalSlotsUsed > media.length && media.length > 0) {
    issues.push({
      severity: "warning",
      code: "duplicate_photo",
      message: `${media.length} uploaded photo(s) are cycled across ${totalSlotsUsed} mosaic slots (${album.spreads.length} slides). Upload more photos for zero repeats across the full album.`,
    });
  } else if (sameSlideDupCount > 0) {
    issues.push({
      severity: "warning",
      code: "duplicate_photo",
      message: `${sameSlideDupCount} slot(s) repeat a photo inside the same slide. Click any photo cell in the album to swap it.`,
    });
  }

  return issues;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = parseInt(
    clean.length === 3 ? clean.replace(/(.)/g, "$1$1") : clean,
    16
  );
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Center-crops an image cleanly to target aspect ratio (CSS `object-cover` parity)
 * so every panoramic Karizma mosaic slot fills edge-to-edge without distortion.
 */
function renderCoverCropDataUrl(
  img: HTMLImageElement,
  targetWIn: number,
  targetHIn: number,
  isCircle?: boolean,
  focus?: SmartFocusPoint
): string {
  const targetRatio = targetWIn / Math.max(0.01, targetHIn);
  const maxPx = 1100;
  const outW =
    targetRatio >= 1 ? maxPx : Math.max(220, Math.round(maxPx * targetRatio));
  const outH =
    targetRatio >= 1 ? Math.max(220, Math.round(maxPx / targetRatio)) : maxPx;

  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  if (isCircle) {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, outW, outH);
    ctx.save();
    ctx.beginPath();
    const r = Math.min(outW, outH) * 0.46;
    ctx.arc(outW / 2, outH / 2, r, 0, Math.PI * 2);
    ctx.clip();
  }

  const natW = img.naturalWidth || 1;
  const natH = img.naturalHeight || 1;
  const { sx, sy, sw, sh } = computeSmartCropRect(
    natW,
    natH,
    targetWIn,
    targetHIn,
    focus ?? { fx: 0.5, fy: 0.34, hasFaces: false }
  );

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
  if (isCircle) ctx.restore();

  return canvas.toDataURL("image/jpeg", 0.88);
}

/**
 * Computes balanced, natural-aspect frame boxes for 1..5 photos on a panoramic
 * spread so NO portrait is ever stretched wide and NO landscape is squeezed thin!
 */
function computeNaturalAspectFrames(
  imgs: (HTMLImageElement | null)[],
  pageW: number,
  pageH: number,
  sidePad: number,
  topMargin: number,
  bottomMargin: number,
  gap: number
): { x: number; y: number; w: number; h: number }[] {
  const count = imgs.length;
  if (count === 0) return [];

  const availW = pageW - sidePad * 2 - gap * (count - 1);
  const availH = pageH - topMargin - bottomMargin;

  // Compute clamped natural ratios so extreme strips still look editorial & balanced
  const ratios = imgs.map((img) => {
    if (!img || !img.naturalWidth || !img.naturalHeight) return 1.0;
    const raw = img.naturalWidth / img.naturalHeight;
    return Math.max(0.55, Math.min(1.85, raw));
  });

  // Start at maximum comfortable height, scaling proportionally down if total width overflows
  const maxH = count === 1 ? availH * 0.96 : availH * 0.92;
  const rawWidths = ratios.map((r) => r * maxH);
  const totalRawW = rawWidths.reduce((s, w) => s + w, 0);
  const scale = totalRawW > availW ? availW / totalRawW : 1.0;

  // Slight editorial center emphasis when 3+ photos fit easily
  const frames = ratios.map((r, i) => {
    const isHero = count >= 3 && i === Math.floor(count / 2) && scale > 0.72;
    const h = Math.min(availH, maxH * scale * (isHero ? 1.06 : 0.96));
    const w = h * r;
    return { w, h };
  });

  const groupW =
    frames.reduce((s, f) => s + f.w, 0) + gap * (count - 1);
  let cursorX = sidePad + (availW + gap * (count - 1) - groupW) / 2;

  return frames.map((f) => {
    const rect = {
      x: cursorX,
      y: topMargin + (availH - f.h) / 2,
      w: f.w,
      h: f.h,
    };
    cursorX += f.w + gap;
    return rect;
  });
}

/**
 * Generates a print-ready Karizma panoramic PDF containing:
 * - Hardcover Front Cover (linen color, foil frame, title, monogram, inset cover photo)
 * - Every inner mosaic spread (12×6 flush grid with crisp gutters & cover-cropped photos)
 * - Hardcover Back Cover (studio imprint)
 */
export async function exportAlbumToPdf(
  album: AlbumProject,
  media: MediaAsset[],
  studioName: string,
  includeBleedGuides = true,
  onProgress?: (current: number, total: number) => void
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const spec = ALBUM_SIZE_SPECS[album.album_size] ?? ALBUM_SIZE_SPECS["12x36"];
  const tpl = resolveTemplateSpec(album.template_id);
  const mediaById = new Map(media.map((m) => [m.id, m]));

  // Preload unique images & run AI face-safe focal point detection once per photo!
  const imgCache = new Map<string, HTMLImageElement | null>();
  const focusCache = new Map<string, SmartFocusPoint>();
  const uniqueIds = new Set<string>();
  if (album.cover_media_asset_id) uniqueIds.add(album.cover_media_asset_id);
  for (const sp of album.spreads) {
    for (const id of sp.media_asset_ids) uniqueIds.add(id);
  }
  await Promise.all(
    Array.from(uniqueIds).map(async (id) => {
      const asset = mediaById.get(id);
      const src = asset?.thumbnail_url || asset?.download_url;
      if (!src) return;
      const loaded = await loadImage(src);
      imgCache.set(id, loaded);
      if (loaded) {
        focusCache.set(id, await detectSmartFocusPoint(id, loaded));
      }
    })
  );

  const pageW = spec.widthIn;
  const pageH = spec.heightIn;
  const orientation = pageW >= pageH ? "landscape" : "portrait";

  const doc = new jsPDF({
    orientation,
    unit: "in",
    format: [pageW, pageH],
  });

  const [cvR, cvG, cvB] = hexToRgb(tpl.coverHex);
  const [bdR, bdG, bdB] = hexToRgb(tpl.borderHex);
  const [bgR, bgG, bgB] = hexToRgb(tpl.bgHex);
  const [gtR, gtG, gtB] = hexToRgb(tpl.gutterHex);
  const [acR, acG, acB] = hexToRgb(tpl.accentHex);
  const [txR, txG, txB] = hexToRgb(tpl.textHex);
  const [mtR, mtG, mtB] = hexToRgb(tpl.mutedHex);

  // ========== PAGE 1: HARDCOVER FRONT COVER ==========
  doc.setFillColor(cvR, cvG, cvB);
  doc.rect(0, 0, pageW, pageH, "F");
  doc.setDrawColor(bdR, bdG, bdB);
  doc.setLineWidth(0.05);
  doc.rect(0.45, 0.45, pageW - 0.9, pageH - 0.9);
  doc.setLineWidth(0.015);
  doc.rect(0.62, 0.62, pageW - 1.24, pageH - 1.24);

  const coverImg = album.cover_media_asset_id
    ? imgCache.get(album.cover_media_asset_id)
    : null;
  if (coverImg) {
    const coverFocus = album.cover_media_asset_id
      ? focusCache.get(album.cover_media_asset_id)
      : undefined;
    const natRatio = (coverImg.naturalWidth || 1) / Math.max(1, coverImg.naturalHeight || 1);
    const maxCh = pageH * 0.68;
    const maxCw = pageW * 0.44;
    let ch = maxCh;
    let cw = ch * natRatio;
    if (cw > maxCw) {
      cw = maxCw;
      ch = cw / natRatio;
    }
    const cx = (pageW - cw) / 2;
    const cy = 1.0 + (maxCh - ch) / 2;
    const dataUrl = renderCoverCropDataUrl(coverImg, cw, ch, false, coverFocus);
    if (dataUrl) {
      doc.setFillColor(255, 255, 255);
      doc.rect(cx - 0.1, cy - 0.1, cw + 0.2, ch + 0.2, "F");
      doc.addImage(dataUrl, "JPEG", cx, cy, cw, ch, undefined, "FAST");
    }
  }

  doc.setTextColor(255, 250, 240);
  doc.setFontSize(28);
  doc.text(album.title, pageW / 2, pageH - 1.55, { align: "center" });
  doc.setTextColor(bdR, bdG, bdB);
  doc.setFontSize(12);
  doc.text(
    `${tpl.category.toUpperCase()}  ·  ${studioName.toUpperCase()}  ·  ${spec.label}`,
    pageW / 2,
    pageH - 1.0,
    { align: "center" }
  );

  // ========== INNER PANORAMIC MOSAIC SPREADS ==========
  const totalPages = album.spreads.length;
  for (let sIdx = 0; sIdx < totalPages; sIdx++) {
    onProgress?.(sIdx + 1, totalPages);
    const spread = album.spreads[sIdx];
    doc.addPage([pageW, pageH], orientation);

    // Base paper background
    doc.setFillColor(bgR, bgG, bgB);
    doc.rect(0, 0, pageW, pageH, "F");

    const pad = Math.min(0.45, Math.max(0.18, tpl.paddingPx / 42));
    const gutter = Math.min(0.12, Math.max(0.04, tpl.gutterPx / 65));

    // Crisp inner gutter bed matching flush-mount boards
    doc.setFillColor(gtR, gtG, gtB);
    doc.rect(pad, pad, pageW - pad * 2, pageH - pad * 2, "F");

    const innerX = pad + gutter;
    const innerY = pad + gutter;
    const innerW = pageW - (pad + gutter) * 2;
    const innerH = pageH - (pad + gutter) * 2;

    const unitW = innerW / 12;
    const unitH = innerH / 6;

    const bp = getMosaicBlueprint(spread.mosaic_id);
    const effectiveArtStyle = getArtStyleSpec(
      spread.art_style ?? getDefaultArtStyleForCategory(tpl.category)
    );

    if (effectiveArtStyle.frameMode !== "flush_grid") {
      // Paint Photoshop-grade blurred bokeh backdrop + atmospheric tint + double-exposure ghost!
      const bgId = spread.media_asset_ids[0];
      const bgImg = bgId ? imgCache.get(bgId) : null;
      const isLightBg = effectiveArtStyle.isLightCanvas;
      const stamp = getCategoryStampText(tpl.category);

      const bgCanvas = document.createElement("canvas");
      bgCanvas.width = 1200;
      bgCanvas.height = Math.max(400, Math.round(1200 * (pageH / pageW)));
      const bctx = bgCanvas.getContext("2d");
      if (bctx) {
        bctx.fillStyle = isLightBg ? "#F7F3EC" : "#120F0E";
        bctx.fillRect(0, 0, bgCanvas.width, bgCanvas.height);

        if (bgImg) {
          bctx.save();
          bctx.filter = "blur(18px) saturate(1.18)";
          bctx.globalAlpha = effectiveArtStyle.bgPhotoOpacity;
          const r = Math.max(
            bgCanvas.width / (bgImg.naturalWidth || 1),
            bgCanvas.height / (bgImg.naturalHeight || 1)
          ) * 1.12;
          const dw = (bgImg.naturalWidth || 1) * r;
          const dh = (bgImg.naturalHeight || 1) * r;
          bctx.drawImage(
            bgImg,
            (bgCanvas.width - dw) / 2,
            (bgCanvas.height - dh) / 2,
            dw,
            dh
          );
          bctx.restore();
        }

        // Atmospheric warm/cool wash
        const grad = bctx.createLinearGradient(0, 0, bgCanvas.width, bgCanvas.height);
        if (isLightBg) {
          grad.addColorStop(0, "rgba(255,248,242,0.82)");
          grad.addColorStop(0.5, "rgba(245,236,226,0.58)");
          grad.addColorStop(1, "rgba(255,248,242,0.85)");
        } else if (effectiveArtStyle.id === "ps_stadium_spotlight") {
          grad.addColorStop(0, "rgba(12,24,42,0.72)");
          grad.addColorStop(0.5, "rgba(16,44,68,0.44)");
          grad.addColorStop(1, "rgba(6,10,18,0.86)");
        } else {
          grad.addColorStop(0, "rgba(42,26,16,0.68)");
          grad.addColorStop(0.5, "rgba(96,62,32,0.34)");
          grad.addColorStop(1, "rgba(24,16,12,0.76)");
        }
        bctx.fillStyle = grad;
        bctx.fillRect(0, 0, bgCanvas.width, bgCanvas.height);

        // Painted torn-paper side edges
        if (effectiveArtStyle.hasBrushEdges) {
          bctx.fillStyle = "rgba(246,242,235,0.94)";
          bctx.fillRect(0, 0, 26, bgCanvas.height);
          bctx.fillRect(bgCanvas.width - 26, 0, 26, bgCanvas.height);
        }

        doc.addImage(
          bgCanvas.toDataURL("image/jpeg", 0.85),
          "JPEG",
          0,
          0,
          pageW,
          pageH,
          undefined,
          "FAST"
        );
      }

      // Draw AI face-safe, natural-aspect foreground framed photos!
      const count = Math.min(5, Math.max(1, spread.media_asset_ids.length));
      const sliceIds = spread.media_asset_ids.slice(0, count);
      const sliceImgs = sliceIds.map((id) => imgCache.get(id) ?? null);
      const frameGap = 0.55;
      const sidePad = count === 1 ? 2.2 : 1.15;
      const frames = computeNaturalAspectFrames(
        sliceImgs,
        pageW,
        pageH,
        sidePad,
        1.15,
        1.15,
        frameGap
      );

      for (let i = 0; i < frames.length; i++) {
        const assetId = sliceIds[i];
        const img = sliceImgs[i];
        const focus = assetId ? focusCache.get(assetId) : undefined;
        const { x, y, w: cellW, h } = frames[i];

        // Soft drop shadow plate
        doc.setFillColor(0, 0, 0);
        doc.rect(x + 0.08, y + 0.1, cellW, h, "F");

        // Crisp white or antique gold mat border
        if (effectiveArtStyle.id === "ps_gold_editorial") {
          doc.setFillColor(bdR, bdG, bdB);
        } else {
          doc.setFillColor(255, 255, 255);
        }
        doc.rect(x - 0.1, y - 0.1, cellW + 0.2, h + 0.2, "F");

        if (img) {
          const dataUrl = renderCoverCropDataUrl(img, cellW, h, false, focus);
          if (dataUrl) {
            doc.addImage(dataUrl, "JPEG", x, y, cellW, h, undefined, "FAST");
          }
        }
      }

      // Editorial eyebrow stamp, poetic 2–3 word quote & single clean page number
      const pdfQuote =
        spread.caption ||
        generateSlideQuote(album.title, tpl.category, sIdx, quoteSeedFromName(album.title));
      doc.setTextColor(isLightBg ? acR : 250, isLightBg ? acG : 240, isLightBg ? acB : 220);
      doc.setFontSize(9.5);
      doc.text(`${stamp.eyebrow}  ·  ${spread.title}`, sidePad, 0.72);
      doc.setFontSize(16);
      doc.text(`“${pdfQuote}”`, pageW / 2, pageH - 0.52, { align: "center" });
      doc.setFontSize(8.5);
      doc.text(
        `${effectiveArtStyle.name}  ·  ${String(sIdx + 1).padStart(2, "0")} / ${String(totalPages).padStart(2, "0")}`,
        pageW - sidePad,
        pageH - 0.48,
        { align: "right" }
      );
    } else {
      for (let i = 0; i < bp.slots.length; i++) {
        const slot = bp.slots[i];
        const assetId = spread.media_asset_ids[i % Math.max(1, spread.media_asset_ids.length)];
        const sx = innerX + (slot.col - 1) * unitW + gutter / 2;
        const sy = innerY + (slot.row - 1) * unitH + gutter / 2;
        const sw = slot.colSpan * unitW - gutter;
        const sh = slot.rowSpan * unitH - gutter;

        const img = assetId ? imgCache.get(assetId) : null;
        const focus = assetId ? focusCache.get(assetId) : undefined;
        if (img) {
          const dataUrl = renderCoverCropDataUrl(img, sw, sh, slot.circle, focus);
          if (dataUrl) {
            doc.addImage(dataUrl, "JPEG", sx, sy, sw, sh, undefined, "FAST");
          }
        } else {
          doc.setFillColor(235, 232, 226);
          doc.rect(sx, sy, sw, sh, "F");
        }
      }
    }

    // Center fold guide line ONLY when bleed guides are explicitly enabled
    if (includeBleedGuides) {
      doc.setDrawColor(140, 140, 140);
      doc.setLineWidth(0.008);
      doc.setLineDashPattern([0.08, 0.08], 0);
      doc.line(pageW / 2, 0.1, pageW / 2, pageH - 0.1);
      doc.setLineDashPattern([], 0);
    }

    // Short poetic 2–3 word quote ribbon & page number on flush-grid pages only (no duplicates!)
    const ribbonQuote =
      spread.caption ||
      generateSlideQuote(album.title, tpl.category, sIdx, quoteSeedFromName(album.title));
    if (effectiveArtStyle.frameMode === "flush_grid") {
      if (ribbonQuote) {
        const rw = Math.min(6.4, pageW * 0.34);
        const rh = 0.54;
        const rx = (pageW - rw) / 2;
        const ry = pageH - pad - rh - 0.18;
        doc.setFillColor(bgR, bgG, bgB);
        doc.rect(rx, ry, rw, rh, "F");
        doc.setDrawColor(acR, acG, acB);
        doc.setLineWidth(0.015);
        doc.rect(rx, ry, rw, rh);
        doc.setTextColor(txR, txG, txB);
        doc.setFontSize(12);
        doc.text(ribbonQuote, pageW / 2, ry + 0.34, { align: "center" });
      }
      doc.setTextColor(mtR, mtG, mtB);
      doc.setFontSize(8);
      doc.text(
        `${String(sIdx + 1).padStart(2, "0")} / ${String(totalPages).padStart(2, "0")}`,
        pageW - pad,
        pageH - pad / 2.6,
        { align: "right" }
      );
    }

    if (includeBleedGuides) {
      doc.setDrawColor(acR, acG, acB);
      doc.setLineWidth(0.012);
      doc.setLineDashPattern([0.1, 0.1], 0);
      doc.rect(
        spec.bleedIn,
        spec.bleedIn,
        pageW - spec.bleedIn * 2,
        pageH - spec.bleedIn * 2
      );
      doc.setLineDashPattern([], 0);
    }
  }

  // ========== BACK COVER ==========
  doc.addPage([pageW, pageH], orientation);
  doc.setFillColor(cvR, cvG, cvB);
  doc.rect(0, 0, pageW, pageH, "F");
  doc.setDrawColor(bdR, bdG, bdB);
  doc.setLineWidth(0.04);
  doc.rect(0.45, 0.45, pageW - 0.9, pageH - 0.9);
  doc.setTextColor(255, 250, 240);
  doc.setFontSize(16);
  doc.text(studioName, pageW / 2, pageH / 2, { align: "center" });
  doc.setTextColor(bdR, bdG, bdB);
  doc.setFontSize(10);
  doc.text("Handcrafted via LensFlow AI Studio", pageW / 2, pageH / 2 + 0.45, {
    align: "center",
  });

  const safeName = album.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  doc.save(`${safeName || "lensflow-panoramic-album"}-v${album.version}.pdf`);
}
