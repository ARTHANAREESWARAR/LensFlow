import type { AlbumArtStyle } from "@/lib/domain/types";
import type { AlbumCategory } from "./templates";

export type TexturePattern =
  | "none"
  | "marble"
  | "mandala"
  | "paper"
  | "grain"
  | "grid"
  | "rays"
  | "confetti";

export type CornerMotif =
  | "none"
  | "botanical"
  | "mandala"
  | "gold_seal"
  | "spotlight"
  | "sparkles"
  | "film"
  | "geometric"
  | "waves";

export interface StyleMatchProfile {
  brightness: "dark" | "balanced" | "bright";
  warmth: "warm" | "neutral" | "cool";
  vibrancy: "vivid" | "classic" | "muted";
  prefersBokehLights?: boolean;
}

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
  /** Subtle procedural PSD texture layer */
  texturePattern: TexturePattern;
  /** Whether to draw organic watercolor/torn-paper side brush masks */
  hasBrushEdges: boolean;
  /** Whether to draw a low-opacity center double-exposure ghost photo */
  hasDoubleExposure: boolean;
  /** Decorative vector corner ornament */
  cornerMotif: CornerMotif;
  /** Foreground frame treatment */
  frameMode:
    | "floating_arch_lframe"
    | "brush_soft"
    | "ghost_overlap"
    | "gold_lframe"
    | "polaroid"
    | "diagonal_glow"
    | "pastel_bubbles"
    | "flush_grid";
  /** Whether ink text & seals should be dark (light canvas) or light (dark canvas) */
  isLightCanvas: boolean;
  /** Default eyebrow text on editorial stamp */
  defaultEyebrow: string;
  /** Seal subtitle inside circular monogram badge */
  sealCaption: string;
  /** Used by our real pixel-reading AI style matcher */
  matchProfile: StyleMatchProfile;
}

/**
 * 28 Trending Photoshop-Grade Album Background Styles researched from
 * 2025/2026 Karizma / Canvera / Luxury Editorial / Baby / Sports PSD designs.
 */
export const PRO_ART_STYLES: ProArtStyleSpec[] = [
  // ---- LUXURY BOKEH & DOUBLE EXPOSURE (6) ----
  {
    id: "ps_bokeh_blend",
    name: "Signature Bokeh Blend",
    shortName: "Bokeh Blend",
    badge: "Pro PSD",
    description:
      "Warm fairy-light blurred backdrop, watercolor torn edges, floating arch, L-frame hero, botanical leaves & circular monogram seal.",
    bestFor: ["Wedding", "Engagement", "Anniversary", "Special Events"],
    bgBlurPx: 14,
    bgPhotoOpacity: 0.64,
    tintGradient:
      "linear-gradient(125deg, rgba(48,30,18,0.68) 0%, rgba(120,82,42,0.34) 48%, rgba(28,18,14,0.72) 100%)",
    texturePattern: "none",
    hasBrushEdges: true,
    hasDoubleExposure: true,
    cornerMotif: "botanical",
    frameMode: "floating_arch_lframe",
    isLightCanvas: false,
    defaultEyebrow: "SIGNATURE MOMENTS",
    sealCaption: "FOREVER • LOVE •",
    matchProfile: { brightness: "dark", warmth: "warm", vibrancy: "classic", prefersBokehLights: true },
  },
  {
    id: "ps_fairy_gold_bokeh",
    name: "Fairy Gold Dust Bokeh",
    shortName: "Fairy Gold",
    badge: "Night Glow",
    description:
      "Shimmering amber fairy-light wash with floating gold dust sparkles, feathered double exposure & glowing portrait framing.",
    bestFor: ["Wedding", "Birthday", "Anniversary", "Special Events"],
    bgBlurPx: 12,
    bgPhotoOpacity: 0.68,
    tintGradient:
      "radial-gradient(circle at 50% 42%, rgba(245,180,75,0.28) 0%, rgba(34,20,10,0.76) 78%)",
    texturePattern: "rays",
    hasBrushEdges: false,
    hasDoubleExposure: true,
    cornerMotif: "sparkles",
    frameMode: "floating_arch_lframe",
    isLightCanvas: false,
    defaultEyebrow: "GOLDEN NIGHTS",
    sealCaption: "SHIMMER • EDITION •",
    matchProfile: { brightness: "dark", warmth: "warm", vibrancy: "vivid", prefersBokehLights: true },
  },
  {
    id: "ps_double_exposure",
    name: "Cinema Double Exposure",
    shortName: "Double Exposure",
    badge: "Cinematic",
    description:
      "Deep twilight blurred hero backdrop blended with soft ghost portraits behind crisp white-framed gallery plates.",
    bestFor: ["Wedding", "Engagement", "Sports & Action", "Special Events"],
    bgBlurPx: 10,
    bgPhotoOpacity: 0.72,
    tintGradient:
      "radial-gradient(circle at 50% 45%, rgba(255,204,128,0.16) 0%, rgba(16,14,22,0.74) 82%)",
    texturePattern: "grain",
    hasBrushEdges: false,
    hasDoubleExposure: true,
    cornerMotif: "sparkles",
    frameMode: "ghost_overlap",
    isLightCanvas: false,
    defaultEyebrow: "CINEMATIC STORY",
    sealCaption: "GALLERY • ARCHIVE •",
    matchProfile: { brightness: "dark", warmth: "neutral", vibrancy: "classic", prefersBokehLights: true },
  },
  {
    id: "ps_emerald_velvet_bokeh",
    name: "Emerald Velvet Glow",
    shortName: "Emerald Glow",
    badge: "Royal Silk",
    description:
      "Moody royal emerald silk backdrop with antique gold hairlines, warm bokeh highlights & botanical depth — stunning for gold/silk outfits.",
    bestFor: ["Wedding", "Anniversary", "Special Events", "Sports & Action"],
    bgBlurPx: 16,
    bgPhotoOpacity: 0.44,
    tintGradient:
      "linear-gradient(135deg, rgba(6,44,34,0.82) 0%, rgba(14,76,58,0.52) 50%, rgba(4,28,22,0.88) 100%)",
    texturePattern: "mandala",
    hasBrushEdges: false,
    hasDoubleExposure: true,
    cornerMotif: "gold_seal",
    frameMode: "gold_lframe",
    isLightCanvas: false,
    defaultEyebrow: "ROYAL HERITAGE",
    sealCaption: "EMERALD • GOLD •",
    matchProfile: { brightness: "dark", warmth: "cool", vibrancy: "vivid", prefersBokehLights: true },
  },
  {
    id: "ps_maroon_mandala_gold",
    name: "Royal Maroon Mandala",
    shortName: "Maroon Mandala",
    badge: "Indian Royal",
    description:
      "Deep velvet maroon canvas inlaid with Mughal/temple gold mandala motifs & crisp framed portrait windows.",
    bestFor: ["Wedding", "Anniversary", "Special Events"],
    bgBlurPx: 16,
    bgPhotoOpacity: 0.42,
    tintGradient:
      "linear-gradient(135deg, rgba(68,12,20,0.86) 0%, rgba(112,28,38,0.56) 52%, rgba(40,6,12,0.9) 100%)",
    texturePattern: "mandala",
    hasBrushEdges: true,
    hasDoubleExposure: true,
    cornerMotif: "mandala",
    frameMode: "floating_arch_lframe",
    isLightCanvas: false,
    defaultEyebrow: "SACRED VOWS",
    sealCaption: "ROYAL • WEDDING •",
    matchProfile: { brightness: "dark", warmth: "warm", vibrancy: "vivid" },
  },
  {
    id: "ps_sapphire_night_stars",
    name: "Midnight Sapphire Sparkle",
    shortName: "Sapphire Night",
    badge: "Evening Luxe",
    description:
      "Deep indigo-sapphire night backdrop dotted with delicate silver-gold starlight & crisp bordered evening shots.",
    bestFor: ["Wedding", "Birthday", "Graduation", "Sports & Action"],
    bgBlurPx: 14,
    bgPhotoOpacity: 0.56,
    tintGradient:
      "radial-gradient(ellipse at 50% 20%, rgba(56,96,178,0.34) 0%, rgba(10,16,38,0.84) 72%)",
    texturePattern: "none",
    hasBrushEdges: false,
    hasDoubleExposure: true,
    cornerMotif: "sparkles",
    frameMode: "gold_lframe",
    isLightCanvas: false,
    defaultEyebrow: "STARLIGHT NIGHT",
    sealCaption: "MIDNIGHT • EDITION •",
    matchProfile: { brightness: "dark", warmth: "cool", vibrancy: "classic", prefersBokehLights: true },
  },

  // ---- WATERCOLOR, FLORAL & MARBLE (7) ----
  {
    id: "ps_watercolor_brush",
    name: "Watercolor Torn Edge",
    shortName: "Watercolor",
    badge: "Editorial Art",
    description:
      "Painted cream cotton paper with organic brush-stroke photo reveals, delicate pastel washes & botanical corner sprigs.",
    bestFor: ["Wedding", "Engagement", "Baby Shower", "Anniversary"],
    bgBlurPx: 20,
    bgPhotoOpacity: 0.28,
    tintGradient:
      "linear-gradient(135deg, rgba(250,245,238,0.84) 0%, rgba(242,232,220,0.68) 50%, rgba(248,243,238,0.86) 100%)",
    texturePattern: "paper",
    hasBrushEdges: true,
    hasDoubleExposure: true,
    cornerMotif: "botanical",
    frameMode: "brush_soft",
    isLightCanvas: true,
    defaultEyebrow: "TIMELESS CHAPTER",
    sealCaption: "HANDCRAFTED • ART •",
    matchProfile: { brightness: "bright", warmth: "warm", vibrancy: "muted" },
  },
  {
    id: "ps_white_marble_rosegold",
    name: "White Marble Rose Gold",
    shortName: "Marble Rose",
    badge: "Trending 2026",
    description:
      "Luxury veined Carrara marble canvas with rose-gold geometric corner hairlines & soft floating portrait plates.",
    bestFor: ["Wedding", "Engagement", "Anniversary", "Baby Shower"],
    bgBlurPx: 18,
    bgPhotoOpacity: 0.22,
    tintGradient:
      "linear-gradient(135deg, rgba(252,250,248,0.86) 0%, rgba(245,236,232,0.72) 55%, rgba(255,253,252,0.88) 100%)",
    texturePattern: "marble",
    hasBrushEdges: false,
    hasDoubleExposure: true,
    cornerMotif: "geometric",
    frameMode: "gold_lframe",
    isLightCanvas: true,
    defaultEyebrow: "MODERN LUXURY",
    sealCaption: "MARBLE • ROSE GOLD •",
    matchProfile: { brightness: "bright", warmth: "neutral", vibrancy: "muted" },
  },
  {
    id: "ps_blush_floral_wash",
    name: "Blush Floral Watercolor",
    shortName: "Blush Floral",
    badge: "Romantic",
    description:
      "Soft rosewater pastel wash with watercolor floral corners, dreamy blurred backdrop & arched white framing.",
    bestFor: ["Wedding", "Engagement", "Baby Shower", "Birthday"],
    bgBlurPx: 22,
    bgPhotoOpacity: 0.3,
    tintGradient:
      "linear-gradient(135deg, rgba(255,241,244,0.86) 0%, rgba(252,226,232,0.68) 52%, rgba(255,246,248,0.88) 100%)",
    texturePattern: "paper",
    hasBrushEdges: true,
    hasDoubleExposure: true,
    cornerMotif: "botanical",
    frameMode: "pastel_bubbles",
    isLightCanvas: true,
    defaultEyebrow: "SOFT ROMANCE",
    sealCaption: "BLUSH • FLORAL •",
    matchProfile: { brightness: "bright", warmth: "warm", vibrancy: "classic" },
  },
  {
    id: "ps_sage_eucalyptus",
    name: "Sage Botanical Linen",
    shortName: "Sage Linen",
    badge: "Garden Chic",
    description:
      "Calm eucalyptus green linen paper paired with painted leaf sprigs & airy white gallery frames for outdoor shoots.",
    bestFor: ["Wedding", "Engagement", "Baby Shower", "Anniversary"],
    bgBlurPx: 18,
    bgPhotoOpacity: 0.28,
    tintGradient:
      "linear-gradient(135deg, rgba(236,244,236,0.86) 0%, rgba(220,235,222,0.68) 52%, rgba(244,248,244,0.88) 100%)",
    texturePattern: "paper",
    hasBrushEdges: true,
    hasDoubleExposure: false,
    cornerMotif: "botanical",
    frameMode: "brush_soft",
    isLightCanvas: true,
    defaultEyebrow: "GARDEN STORY",
    sealCaption: "BOTANICAL • LINEN •",
    matchProfile: { brightness: "bright", warmth: "cool", vibrancy: "muted" },
  },
  {
    id: "ps_lavender_mist",
    name: "Lavender Pastel Mist",
    shortName: "Lavender Mist",
    badge: "Dreamy",
    description:
      "Whimsical soft lilac mist canvas with twinkling sparkles & rounded floating portrait cutouts.",
    bestFor: ["Baby Shower", "Birthday", "Engagement"],
    bgBlurPx: 22,
    bgPhotoOpacity: 0.32,
    tintGradient:
      "linear-gradient(135deg, rgba(246,240,255,0.86) 0%, rgba(234,222,252,0.68) 52%, rgba(250,245,255,0.88) 100%)",
    texturePattern: "paper",
    hasBrushEdges: true,
    hasDoubleExposure: true,
    cornerMotif: "sparkles",
    frameMode: "pastel_bubbles",
    isLightCanvas: true,
    defaultEyebrow: "SWEET DREAMS",
    sealCaption: "PASTEL • EDITION •",
    matchProfile: { brightness: "bright", warmth: "cool", vibrancy: "classic" },
  },
  {
    id: "ps_marigold_haldi",
    name: "Marigold Sunbeam Glow",
    shortName: "Marigold Glow",
    badge: "Festive Warm",
    description:
      "Vibrant turmeric-marigold sunlit wash with warm white torn edges & botanical flourishes — built for haldi & daytime joy.",
    bestFor: ["Wedding", "Birthday", "Special Events"],
    bgBlurPx: 18,
    bgPhotoOpacity: 0.38,
    tintGradient:
      "linear-gradient(135deg, rgba(255,246,214,0.82) 0%, rgba(250,214,120,0.58) 50%, rgba(255,244,204,0.84) 100%)",
    texturePattern: "rays",
    hasBrushEdges: true,
    hasDoubleExposure: true,
    cornerMotif: "botanical",
    frameMode: "floating_arch_lframe",
    isLightCanvas: true,
    defaultEyebrow: "FESTIVE SUNLIGHT",
    sealCaption: "HALDI • RADIANCE •",
    matchProfile: { brightness: "bright", warmth: "warm", vibrancy: "vivid" },
  },
  {
    id: "ps_terracotta_sunset",
    name: "Terracotta Sunset Sand",
    shortName: "Terracotta",
    badge: "Boho Warm",
    description:
      "Earthy sandstone & warm sunset terracotta wash with clean white arch framing for golden-hour outdoor portraits.",
    bestFor: ["Wedding", "Engagement", "Anniversary", "Special Events"],
    bgBlurPx: 16,
    bgPhotoOpacity: 0.42,
    tintGradient:
      "linear-gradient(135deg, rgba(246,222,202,0.82) 0%, rgba(214,142,102,0.48) 55%, rgba(242,216,196,0.85) 100%)",
    texturePattern: "paper",
    hasBrushEdges: true,
    hasDoubleExposure: true,
    cornerMotif: "waves",
    frameMode: "brush_soft",
    isLightCanvas: true,
    defaultEyebrow: "GOLDEN HOUR",
    sealCaption: "SUNSET • BOHO •",
    matchProfile: { brightness: "balanced", warmth: "warm", vibrancy: "classic" },
  },

  // ---- EDITORIAL, GOLD & VINTAGE (5) ----
  {
    id: "ps_gold_editorial",
    name: "Royal Gold Magazine",
    shortName: "Royal Gold",
    badge: "Luxury Foil",
    description:
      "Rich sepia-ivory blurred backdrop with antique gold hairline L-frames, overlapping matte shadow plates & royal crest.",
    bestFor: ["Wedding", "Anniversary", "Graduation", "Special Events"],
    bgBlurPx: 18,
    bgPhotoOpacity: 0.36,
    tintGradient:
      "linear-gradient(140deg, rgba(28,22,16,0.76) 0%, rgba(74,54,28,0.48) 52%, rgba(22,18,14,0.84) 100%)",
    texturePattern: "grain",
    hasBrushEdges: false,
    hasDoubleExposure: true,
    cornerMotif: "gold_seal",
    frameMode: "gold_lframe",
    isLightCanvas: false,
    defaultEyebrow: "ROYAL EDITION",
    sealCaption: "GOLD • HERITAGE •",
    matchProfile: { brightness: "dark", warmth: "warm", vibrancy: "classic" },
  },
  {
    id: "ps_temple_ivory_gold",
    name: "Ivory Temple Mandala",
    shortName: "Temple Ivory",
    badge: "Traditional",
    description:
      "Warm Kanjeevaram ivory silk base accented with subtle gold mandala geometry & heirloom corner borders.",
    bestFor: ["Wedding", "Anniversary", "Special Events"],
    bgBlurPx: 20,
    bgPhotoOpacity: 0.24,
    tintGradient:
      "linear-gradient(135deg, rgba(252,247,232,0.88) 0%, rgba(242,226,192,0.68) 52%, rgba(252,246,230,0.9) 100%)",
    texturePattern: "mandala",
    hasBrushEdges: false,
    hasDoubleExposure: true,
    cornerMotif: "mandala",
    frameMode: "gold_lframe",
    isLightCanvas: true,
    defaultEyebrow: "SACRED TRADITION",
    sealCaption: "TEMPLE • GOLD •",
    matchProfile: { brightness: "bright", warmth: "warm", vibrancy: "classic" },
  },
  {
    id: "ps_noir_magazine",
    name: "Editorial Noir Matte",
    shortName: "Noir Matte",
    badge: "Vogue Style",
    description:
      "High-fashion charcoal-black matte spreads with razor-thin geometric ink rules, subtle grain & dramatic white photo plates.",
    bestFor: ["Engagement", "Wedding", "Graduation", "Sports & Action"],
    bgBlurPx: 14,
    bgPhotoOpacity: 0.34,
    tintGradient:
      "linear-gradient(135deg, rgba(12,12,14,0.88) 0%, rgba(26,26,30,0.72) 55%, rgba(8,8,10,0.92) 100%)",
    texturePattern: "grain",
    hasBrushEdges: false,
    hasDoubleExposure: true,
    cornerMotif: "geometric",
    frameMode: "ghost_overlap",
    isLightCanvas: false,
    defaultEyebrow: "ARCHIVE EDITION",
    sealCaption: "NOIR • STUDIO •",
    matchProfile: { brightness: "dark", warmth: "neutral", vibrancy: "muted" },
  },
  {
    id: "ps_film_collage",
    name: "Analog Film Collage",
    shortName: "Film Collage",
    badge: "Artisan Print",
    description:
      "Moody textured print canvas with slightly angled Polaroid frames, soft double-exposure wash & 35mm sprocket markings.",
    bestFor: ["Engagement", "Birthday", "Graduation", "Special Events"],
    bgBlurPx: 16,
    bgPhotoOpacity: 0.44,
    tintGradient:
      "linear-gradient(135deg, rgba(36,30,26,0.74) 0%, rgba(64,54,44,0.5) 50%, rgba(24,20,18,0.8) 100%)",
    texturePattern: "grain",
    hasBrushEdges: false,
    hasDoubleExposure: true,
    cornerMotif: "film",
    frameMode: "polaroid",
    isLightCanvas: false,
    defaultEyebrow: "ANALOG ARCHIVE",
    sealCaption: "35MM • COLLECTION •",
    matchProfile: { brightness: "balanced", warmth: "warm", vibrancy: "muted" },
  },
  {
    id: "ps_vintage_parchment",
    name: "Vintage Sepia Parchment",
    shortName: "Sepia Vintage",
    badge: "Heirloom",
    description:
      "Nostalgic warm parchment texture with feathered sepia photo wash, torn cotton edges & antique stamp framing.",
    bestFor: ["Anniversary", "Engagement", "Wedding", "Special Events"],
    bgBlurPx: 18,
    bgPhotoOpacity: 0.32,
    tintGradient:
      "linear-gradient(135deg, rgba(240,226,204,0.86) 0%, rgba(214,190,154,0.62) 55%, rgba(238,224,198,0.88) 100%)",
    texturePattern: "paper",
    hasBrushEdges: true,
    hasDoubleExposure: true,
    cornerMotif: "gold_seal",
    frameMode: "polaroid",
    isLightCanvas: true,
    defaultEyebrow: "TIMELESS ARCHIVE",
    sealCaption: "HEIRLOOM • STORY •",
    matchProfile: { brightness: "balanced", warmth: "warm", vibrancy: "muted" },
  },

  // ---- SPORTS, CRICKET & ACTION (5) ----
  {
    id: "ps_stadium_spotlight",
    name: "Stadium Spotlight Glow",
    shortName: "Spotlight Glow",
    badge: "Cricket & Arena",
    description:
      "Blurred arena floodlight backdrop with overhead spotlight beams, high-contrast action cutouts & torn brush accents.",
    bestFor: ["Sports & Action", "Birthday", "Graduation"],
    bgBlurPx: 12,
    bgPhotoOpacity: 0.64,
    tintGradient:
      "radial-gradient(ellipse at 50% 0%, rgba(56,189,248,0.28) 0%, rgba(10,18,32,0.78) 65%, rgba(4,9,18,0.92) 100%)",
    texturePattern: "rays",
    hasBrushEdges: true,
    hasDoubleExposure: true,
    cornerMotif: "spotlight",
    frameMode: "diagonal_glow",
    isLightCanvas: false,
    defaultEyebrow: "MATCH HIGHLIGHTS",
    sealCaption: "TEAM • CHAMPIONS •",
    matchProfile: { brightness: "dark", warmth: "cool", vibrancy: "vivid", prefersBokehLights: true },
  },
  {
    id: "ps_pitch_emerald_turf",
    name: "Emerald Turf Floodlights",
    shortName: "Turf Lights",
    badge: "Cricket Pro",
    description:
      "Rich stadium-green blurred pitch wash with glowing floodlight rays, crisp grid lines & bold white action borders.",
    bestFor: ["Sports & Action"],
    bgBlurPx: 14,
    bgPhotoOpacity: 0.56,
    tintGradient:
      "linear-gradient(135deg, rgba(6,40,24,0.82) 0%, rgba(14,82,46,0.48) 52%, rgba(4,24,14,0.88) 100%)",
    texturePattern: "grid",
    hasBrushEdges: true,
    hasDoubleExposure: true,
    cornerMotif: "spotlight",
    frameMode: "diagonal_glow",
    isLightCanvas: false,
    defaultEyebrow: "PITCH ACTION",
    sealCaption: "CRICKET • CLUB •",
    matchProfile: { brightness: "balanced", warmth: "cool", vibrancy: "vivid", prefersBokehLights: true },
  },
  {
    id: "ps_fire_amber_sports",
    name: "Championship Blaze",
    shortName: "Champ Blaze",
    badge: "High Energy",
    description:
      "Electric obsidian & fiery amber stadium flare wash built for night finals, trophies, celebrations & team jerseys.",
    bestFor: ["Sports & Action", "Birthday", "Graduation"],
    bgBlurPx: 12,
    bgPhotoOpacity: 0.62,
    tintGradient:
      "radial-gradient(circle at 75% 25%, rgba(245,158,11,0.34) 0%, rgba(18,14,22,0.82) 68%)",
    texturePattern: "rays",
    hasBrushEdges: false,
    hasDoubleExposure: true,
    cornerMotif: "geometric",
    frameMode: "diagonal_glow",
    isLightCanvas: false,
    defaultEyebrow: "VICTORY NIGHT",
    sealCaption: "FINAL • WINNERS •",
    matchProfile: { brightness: "dark", warmth: "warm", vibrancy: "vivid", prefersBokehLights: true },
  },
  {
    id: "ps_crimson_jersey_grid",
    name: "Team Crimson Editorial",
    shortName: "Team Crimson",
    badge: "Bold Sports",
    description:
      "Crisp light sports magazine canvas with ruby geometric accents & clean white-bordered team collage plates.",
    bestFor: ["Sports & Action", "Graduation"],
    bgBlurPx: 18,
    bgPhotoOpacity: 0.25,
    tintGradient:
      "linear-gradient(135deg, rgba(250,244,244,0.86) 0%, rgba(244,222,222,0.66) 55%, rgba(252,246,246,0.9) 100%)",
    texturePattern: "grid",
    hasBrushEdges: false,
    hasDoubleExposure: false,
    cornerMotif: "geometric",
    frameMode: "flush_grid",
    isLightCanvas: true,
    defaultEyebrow: "TEAM EDITION",
    sealCaption: "PRIDE • UNITY •",
    matchProfile: { brightness: "bright", warmth: "warm", vibrancy: "vivid" },
  },
  {
    id: "ps_pavilion_cream_club",
    name: "Pavilion Heritage Club",
    shortName: "Pavilion Club",
    badge: "Classic Sports",
    description:
      "Vintage Lord's-inspired cream linen & forest green bordered spreads for classic cricket tournaments & team portraits.",
    bestFor: ["Sports & Action", "Graduation"],
    bgBlurPx: 20,
    bgPhotoOpacity: 0.22,
    tintGradient:
      "linear-gradient(135deg, rgba(244,246,240,0.88) 0%, rgba(226,235,222,0.72) 52%, rgba(246,248,242,0.9) 100%)",
    texturePattern: "paper",
    hasBrushEdges: true,
    hasDoubleExposure: false,
    cornerMotif: "geometric",
    frameMode: "gold_lframe",
    isLightCanvas: true,
    defaultEyebrow: "CLUB ARCHIVE",
    sealCaption: "PAVILION • HERITAGE •",
    matchProfile: { brightness: "bright", warmth: "neutral", vibrancy: "classic" },
  },

  // ---- BABY SHOWER, BIRTHDAY & COASTAL (5) ----
  {
    id: "ps_pastel_storybook",
    name: "Dreamy Pastel Brush",
    shortName: "Pastel Brush",
    badge: "Baby & Kids",
    description:
      "Luminous soft-focus pastel bokeh backdrop, floating white-rimmed arch & circle cutouts, painted edges & starlight.",
    bestFor: ["Baby Shower", "Birthday", "Engagement"],
    bgBlurPx: 20,
    bgPhotoOpacity: 0.34,
    tintGradient:
      "linear-gradient(135deg, rgba(255,244,247,0.84) 0%, rgba(235,245,255,0.68) 52%, rgba(255,248,240,0.86) 100%)",
    texturePattern: "confetti",
    hasBrushEdges: true,
    hasDoubleExposure: true,
    cornerMotif: "sparkles",
    frameMode: "pastel_bubbles",
    isLightCanvas: true,
    defaultEyebrow: "SWEET MEMORIES",
    sealCaption: "WITH • LOVE •",
    matchProfile: { brightness: "bright", warmth: "neutral", vibrancy: "classic" },
  },
  {
    id: "ps_cloud_blue_baby",
    name: "Little Sky Cloud Blue",
    shortName: "Cloud Blue",
    badge: "Baby Shower",
    description:
      "Airy sky-blue watercolor clouds with crisp white rounded frames & delicate golden starlight accents.",
    bestFor: ["Baby Shower", "Birthday"],
    bgBlurPx: 22,
    bgPhotoOpacity: 0.28,
    tintGradient:
      "linear-gradient(135deg, rgba(236,246,255,0.86) 0%, rgba(212,232,252,0.7) 52%, rgba(242,250,255,0.88) 100%)",
    texturePattern: "paper",
    hasBrushEdges: true,
    hasDoubleExposure: true,
    cornerMotif: "sparkles",
    frameMode: "pastel_bubbles",
    isLightCanvas: true,
    defaultEyebrow: "WELCOME LITTLE ONE",
    sealCaption: "CLOUD • BLESSINGS •",
    matchProfile: { brightness: "bright", warmth: "cool", vibrancy: "classic" },
  },
  {
    id: "ps_confetti_gold_party",
    name: "Confetti Gold Celebration",
    shortName: "Confetti Pop",
    badge: "Party Joy",
    description:
      "Warm ivory party paper sprinkled with crisp confetti flecks & bright floating Polaroid snapshots.",
    bestFor: ["Birthday", "Baby Shower", "Special Events"],
    bgBlurPx: 18,
    bgPhotoOpacity: 0.26,
    tintGradient:
      "linear-gradient(135deg, rgba(255,250,236,0.86) 0%, rgba(255,240,206,0.68) 52%, rgba(255,252,240,0.88) 100%)",
    texturePattern: "confetti",
    hasBrushEdges: false,
    hasDoubleExposure: false,
    cornerMotif: "sparkles",
    frameMode: "polaroid",
    isLightCanvas: true,
    defaultEyebrow: "PARTY TIME",
    sealCaption: "CHEERS • JOY •",
    matchProfile: { brightness: "bright", warmth: "warm", vibrancy: "vivid" },
  },
  {
    id: "ps_coastal_ocean_mist",
    name: "Coastal Ocean Mist",
    shortName: "Ocean Mist",
    badge: "Beach & Travel",
    description:
      "Breezy sea-glass teal wash with gentle wave linework & crisp floating white gallery frames for outdoor daylight photos.",
    bestFor: ["Wedding", "Engagement", "Sports & Action", "Special Events"],
    bgBlurPx: 18,
    bgPhotoOpacity: 0.36,
    tintGradient:
      "linear-gradient(135deg, rgba(226,244,248,0.84) 0%, rgba(186,222,232,0.58) 52%, rgba(238,248,250,0.86) 100%)",
    texturePattern: "none",
    hasBrushEdges: true,
    hasDoubleExposure: true,
    cornerMotif: "waves",
    frameMode: "brush_soft",
    isLightCanvas: true,
    defaultEyebrow: "COASTAL BREEZE",
    sealCaption: "OCEAN • LIGHT •",
    matchProfile: { brightness: "bright", warmth: "cool", vibrancy: "classic" },
  },
  {
    id: "clean_karizma",
    name: "Classic Karizma Flush",
    shortName: "Karizma Flush",
    badge: "Classic Grid",
    description:
      "Clean edge-to-edge 12×6 flush-mount panoramic mosaic separated by razor-thin crisp gutters.",
    bestFor: [
      "Wedding",
      "Engagement",
      "Baby Shower",
      "Birthday",
      "Anniversary",
      "Graduation",
      "Sports & Action",
      "Special Events",
    ],
    bgBlurPx: 0,
    bgPhotoOpacity: 0,
    tintGradient: "none",
    texturePattern: "none",
    hasBrushEdges: false,
    hasDoubleExposure: false,
    cornerMotif: "none",
    frameMode: "flush_grid",
    isLightCanvas: true,
    defaultEyebrow: "COLLECTION",
    sealCaption: "CLASSIC • PRINT •",
    matchProfile: { brightness: "balanced", warmth: "neutral", vibrancy: "classic" },
  },
];

export const PRO_ART_STYLES_BY_ID: Record<string, ProArtStyleSpec> =
  Object.fromEntries(PRO_ART_STYLES.map((s) => [s.id, s]));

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
      return "ps_pastel_storybook";
    case "Birthday":
      return "ps_confetti_gold_party";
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
      return { eyebrow: "BABY BLESSINGS", seal: "WELCOME • LITTLE •" };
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
