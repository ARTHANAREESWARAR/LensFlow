import type { AlbumArtStyle } from "@/lib/domain/types";
import type { AlbumCategory } from "./templates";

export interface ProArtStyleSpec {
  id: AlbumArtStyle;
  name: string;
  shortName: string;
  badge: string;
  description: string;
  bestFor: AlbumCategory[];
  /** Visual blur amount on background photo backdrop */
  bgBlurPx: number;
  /** Background photo opacity (0..1) */
  bgPhotoOpacity: number;
  /** Atmospheric tint overlay */
  tintGradient: string;
  /** Whether to draw organic watercolor/torn-paper side brush masks */
  hasBrushEdges: boolean;
  /** Whether to draw a low-opacity center double-exposure ghost photo */
  hasDoubleExposure: boolean;
  /** Whether to draw botanical leaf sprigs / sparkle / spotlight art */
  cornerMotif: "botanical" | "gold_seal" | "spotlight" | "sparkles" | "film" | "none";
  /** Foreground frame treatment */
  frameMode: "floating_arch_lframe" | "brush_soft" | "ghost_overlap" | "gold_lframe" | "polaroid" | "diagonal_glow" | "pastel_bubbles" | "flush_grid";
  /** Default eyebrow text on editorial stamp */
  defaultEyebrow: string;
  /** Seal subtitle inside circular monogram badge */
  sealCaption: string;
}

export const PRO_ART_STYLES: ProArtStyleSpec[] = [
  {
    id: "ps_bokeh_blend",
    name: "Signature Bokeh Blend",
    shortName: "Bokeh Blend",
    badge: "Pro PSD Style",
    description:
      "Blurred warm fairy-light photo backdrop, watercolor torn-paper side edges, floating arch cutout, double-exposure fade, botanical leaves & circular monogram seal.",
    bestFor: ["Wedding", "Engagement", "Anniversary"],
    bgBlurPx: 14,
    bgPhotoOpacity: 0.62,
    tintGradient:
      "linear-gradient(125deg, rgba(48,30,18,0.68) 0%, rgba(120,82,42,0.34) 48%, rgba(28,18,14,0.72) 100%)",
    hasBrushEdges: true,
    hasDoubleExposure: true,
    cornerMotif: "botanical",
    frameMode: "floating_arch_lframe",
    defaultEyebrow: "SIGNATURE MOMENTS",
    sealCaption: "FOREVER • LOVE • STORY",
  },
  {
    id: "ps_watercolor_brush",
    name: "Watercolor Torn Edge",
    shortName: "Watercolor",
    badge: "Editorial Art",
    description:
      "Soft painted cotton paper canvas with organic brush-stroke photo reveals, delicate pastel washes & botanical corner sprigs.",
    bestFor: ["Wedding", "Engagement", "Baby Shower", "Anniversary"],
    bgBlurPx: 20,
    bgPhotoOpacity: 0.28,
    tintGradient:
      "linear-gradient(135deg, rgba(250,245,238,0.82) 0%, rgba(242,232,220,0.66) 50%, rgba(248,243,238,0.85) 100%)",
    hasBrushEdges: true,
    hasDoubleExposure: true,
    cornerMotif: "botanical",
    frameMode: "brush_soft",
    defaultEyebrow: "TIMELESS CHAPTER",
    sealCaption: "HANDCRAFTED • EDITION",
  },
  {
    id: "ps_double_exposure",
    name: "Cinema Double Exposure",
    shortName: "Double Exposure",
    badge: "High Contrast",
    description:
      "Atmospheric blurred hero portrait blended with glowing warm bokeh & soft ghost silhouettes behind sharp white-framed hero cards.",
    bestFor: ["Wedding", "Sports & Action", "Special Events"],
    bgBlurPx: 10,
    bgPhotoOpacity: 0.72,
    tintGradient:
      "radial-gradient(circle at 50% 45%, rgba(255,204,128,0.18) 0%, rgba(16,14,22,0.72) 82%)",
    hasBrushEdges: false,
    hasDoubleExposure: true,
    cornerMotif: "sparkles",
    frameMode: "ghost_overlap",
    defaultEyebrow: "CINEMATIC STORY",
    sealCaption: "GALLERY • ARCHIVE",
  },
  {
    id: "ps_gold_editorial",
    name: "Royal Gold Magazine",
    shortName: "Royal Gold",
    badge: "Luxury Foil",
    description:
      "Rich sepia-ivory blurred backdrop with antique gold hairline L-frames, overlapping matte shadow plates & royal crest typography.",
    bestFor: ["Wedding", "Anniversary", "Graduation"],
    bgBlurPx: 18,
    bgPhotoOpacity: 0.36,
    tintGradient:
      "linear-gradient(140deg, rgba(28,22,16,0.74) 0%, rgba(74,54,28,0.46) 52%, rgba(22,18,14,0.82) 100%)",
    hasBrushEdges: false,
    hasDoubleExposure: true,
    cornerMotif: "gold_seal",
    frameMode: "gold_lframe",
    defaultEyebrow: "ROYAL EDITION",
    sealCaption: "GOLD • HERITAGE",
  },
  {
    id: "ps_stadium_spotlight",
    name: "Stadium Spotlight Glow",
    shortName: "Spotlight Glow",
    badge: "Sports & Gala",
    description:
      "Blurred arena floodlight backdrop with glowing overhead beams, high-contrast action cutouts, angled frame accents & trophy crest stamp.",
    bestFor: ["Sports & Action", "Birthday", "Graduation"],
    bgBlurPx: 12,
    bgPhotoOpacity: 0.64,
    tintGradient:
      "radial-gradient(ellipse at 50% 0%, rgba(56,189,248,0.28) 0%, rgba(10,18,32,0.78) 65%, rgba(4,9,18,0.92) 100%)",
    hasBrushEdges: true,
    hasDoubleExposure: true,
    cornerMotif: "spotlight",
    frameMode: "diagonal_glow",
    defaultEyebrow: "MATCH HIGHLIGHTS",
    sealCaption: "CHAMPIONS • EDITION",
  },
  {
    id: "ps_pastel_storybook",
    name: "Dreamy Pastel Brush",
    shortName: "Pastel Brush",
    badge: "Soft Glow",
    description:
      "Luminous soft-focus pastel bokeh backdrop, floating white-rimmed arch & circle cutouts, painted edges & twinkling starlight.",
    bestFor: ["Baby Shower", "Birthday", "Engagement"],
    bgBlurPx: 20,
    bgPhotoOpacity: 0.34,
    tintGradient:
      "linear-gradient(135deg, rgba(255,244,247,0.82) 0%, rgba(235,245,255,0.68) 52%, rgba(255,248,240,0.84) 100%)",
    hasBrushEdges: true,
    hasDoubleExposure: true,
    cornerMotif: "sparkles",
    frameMode: "pastel_bubbles",
    defaultEyebrow: "SWEET MEMORIES",
    sealCaption: "WITH • LOVE • ALWAYS",
  },
  {
    id: "ps_film_collage",
    name: "Analog Film Collage",
    shortName: "Film Collage",
    badge: "Artisan Print",
    description:
      "Moody textured print canvas with slightly angled Polaroid-framed photos, soft double-exposure wash & vintage contact-sheet markings.",
    bestFor: ["Engagement", "Birthday", "Graduation", "Special Events"],
    bgBlurPx: 16,
    bgPhotoOpacity: 0.44,
    tintGradient:
      "linear-gradient(135deg, rgba(36,30,26,0.72) 0%, rgba(64,54,44,0.48) 50%, rgba(24,20,18,0.78) 100%)",
    hasBrushEdges: false,
    hasDoubleExposure: true,
    cornerMotif: "film",
    frameMode: "polaroid",
    defaultEyebrow: "ANALOG ARCHIVE",
    sealCaption: "35MM • COLLECTION",
  },
  {
    id: "clean_karizma",
    name: "Classic Karizma Flush",
    shortName: "Karizma Flush",
    badge: "Classic Grid",
    description:
      "Clean edge-to-edge 12×6 flush-mount panoramic mosaic separated by razor-thin white gutters.",
    bestFor: ["Wedding", "Engagement", "Sports & Action", "Special Events"],
    bgBlurPx: 0,
    bgPhotoOpacity: 0,
    tintGradient: "none",
    hasBrushEdges: false,
    hasDoubleExposure: false,
    cornerMotif: "none",
    frameMode: "flush_grid",
    defaultEyebrow: "COLLECTION",
    sealCaption: "CLASSIC • PRINT",
  },
];

export const PRO_ART_STYLES_BY_ID: Record<AlbumArtStyle, ProArtStyleSpec> =
  Object.fromEntries(PRO_ART_STYLES.map((s) => [s.id, s])) as Record<
    AlbumArtStyle,
    ProArtStyleSpec
  >;

export function getArtStyleSpec(styleId?: AlbumArtStyle): ProArtStyleSpec {
  return (styleId && PRO_ART_STYLES_BY_ID[styleId]) || PRO_ART_STYLES[0];
}

export function getDefaultArtStyleForCategory(
  category: AlbumCategory
): AlbumArtStyle {
  switch (category) {
    case "Wedding":
    case "Engagement":
    case "Anniversary":
      return "ps_bokeh_blend";
    case "Sports & Action":
      return "ps_stadium_spotlight";
    case "Baby Shower":
    case "Birthday":
      return "ps_pastel_storybook";
    case "Graduation":
      return "ps_gold_editorial";
    default:
      return "ps_double_exposure";
  }
}

export function getCategoryStampText(category: AlbumCategory): {
  eyebrow: string;
  seal: string;
} {
  switch (category) {
    case "Wedding":
      return { eyebrow: "BRIDAL MOMENTS", seal: "WEDDING • MEMORIES •" };
    case "Engagement":
      return { eyebrow: "ENGAGED STORY", seal: "RING • CEREMONY •" };
    case "Baby Shower":
      return { eyebrow: "BABY BLESSINGS", seal: "WELCOME • LITTLE • ONE •" };
    case "Birthday":
      return { eyebrow: "CELEBRATION DAY", seal: "BIRTHDAY • MAGIC •" };
    case "Anniversary":
      return { eyebrow: "TIMELESS LOVE", seal: "YEARS • TOGETHER •" };
    case "Graduation":
      return { eyebrow: "HONOR & PRIDE", seal: "CLASS • MILESTONE •" };
    case "Sports & Action":
      return { eyebrow: "MATCH HIGHLIGHTS", seal: "TEAM • CHAMPIONS •" };
    default:
      return { eyebrow: "SIGNATURE MOMENTS", seal: "STUDIO • ARCHIVE •" };
  }
}
