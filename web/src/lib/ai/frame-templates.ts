/**
 * 84 Original Event-Specific Museum Wall-Art Frame Designs
 * ---------------------------------------------------------
 * Pure procedural specs — zero copyrighted downloads, $0 free tier.
 * Paired with AI Event + Photo Mood Matching so guests ONLY see
 * the best-fitting frames for their exact event & photo palette.
 *
 * Categories (84 total):
 *  - Wedding (12)
 *  - Engagement (8)
 *  - Birthday (10)
 *  - Baby Shower (8)
 *  - Anniversary (8)
 *  - Graduation (8)
 *  - Sports & Cricket (10)
 *  - Haldi & Mehendi (8)
 *  - Festivals & Events (6)
 *  - Classic & Editorial (6)
 */

export type FrameCategory =
  | "wedding"
  | "engagement"
  | "birthday"
  | "baby_shower"
  | "anniversary"
  | "graduation"
  | "sports"
  | "haldi_mehendi"
  | "festivals"
  | "classic";

export interface FrameDesignDef {
  id: string;
  label: string;
  category: FrameCategory;
  categoryLabel: string;
  outerColor: string;
  innerBorder: string;
  matColor: string;
  textColor: string;
  accent: string;
  filigree?: boolean;
  /** Photo mood affinity for AI ranking */
  mood: "warm" | "cool" | "dark" | "bright" | "vivid";
}

export const FRAME_CATEGORIES: { id: FrameCategory; label: string; count: number }[] = [
  { id: "wedding", label: "Wedding", count: 12 },
  { id: "engagement", label: "Engagement", count: 8 },
  { id: "birthday", label: "Birthday", count: 10 },
  { id: "baby_shower", label: "Baby Shower", count: 8 },
  { id: "anniversary", label: "Anniversary", count: 8 },
  { id: "graduation", label: "Graduation", count: 8 },
  { id: "sports", label: "Sports & Cricket", count: 10 },
  { id: "haldi_mehendi", label: "Haldi & Mehendi", count: 8 },
  { id: "festivals", label: "Festivals & Events", count: 6 },
  { id: "classic", label: "Classic & Editorial", count: 6 },
];

type RawFrameSpec = [
  string, // label
  string, // outerColor
  string, // innerBorder
  string, // matColor
  string, // textColor
  string, // accent
  boolean, // filigree
  "warm" | "cool" | "dark" | "bright" | "vivid" // mood
];

function mk(
  category: FrameCategory,
  categoryLabel: string,
  specs: RawFrameSpec[]
): FrameDesignDef[] {
  return specs.map(([label, outerColor, innerBorder, matColor, textColor, accent, filigree, mood], idx) => ({
    id: `${category}_f${String(idx + 1).padStart(2, "0")}`,
    label,
    category,
    categoryLabel,
    outerColor,
    innerBorder,
    matColor,
    textColor,
    accent,
    filigree,
    mood,
  }));
}

export const ALL_FRAME_DESIGNS: FrameDesignDef[] = [
  /* 1. WEDDING (12) */
  ...mk("wedding", "Wedding", [
    ["Velvet Maroon Heirloom", "#3A0F18", "#E2B86B", "#FAF2EB", "#3A0F18", "#B8893D", true, "warm"],
    ["Royal Gold Filigree", "#B8893D", "#F4DDA1", "#FFFBF4", "#2E2216", "#B8893D", true, "warm"],
    ["Temple Bronze Crest", "#4A2E14", "#E4B85F", "#FFF9EE", "#3A220E", "#C9963A", true, "warm"],
    ["Emerald Royal Silk", "#0E2822", "#DFB86B", "#F4F7F5", "#0E2822", "#1F6E57", true, "dark"],
    ["Rosewood Heritage", "#542222", "#A35A4E", "#FDF7F2", "#3B1C19", "#A35A4E", true, "warm"],
    ["Champagne Gallery", "#2A241B", "#D4AF6A", "#171410", "#F5E6C8", "#D4AF6A", true, "dark"],
    ["Ivory Silk Vows", "#D8C8B2", "#F4ECE0", "#FFFFFF", "#2C221A", "#A88450", true, "bright"],
    ["Blush Pearl Mat", "#C48A96", "#F0D5DB", "#FDF7F9", "#3B222A", "#C48A96", true, "bright"],
    ["Sandalwood Carved", "#7D5A3B", "#D9B996", "#FBF5EC", "#362417", "#9C7148", true, "warm"],
    ["Ruby Mandap", "#5E1420", "#E8B968", "#FFF6F2", "#471019", "#B8293D", true, "vivid"],
    ["Antique Brass Lace", "#8E6E30", "#EAD29C", "#FAF6EE", "#332712", "#8E6E30", true, "warm"],
    ["Pearl Garden Arch", "#C9C0B5", "#EFEAE2", "#FFFFFF", "#332E28", "#8F8272", false, "bright"],
  ]),

  /* 2. ENGAGEMENT (8) */
  ...mk("engagement", "Engagement", [
    ["Rose Gold Promise", "#B87A72", "#ECC9C3", "#FCF6F5", "#3B2421", "#C48472", true, "bright"],
    ["Blush Velvet Ring", "#7A3B48", "#E6BAC2", "#FDF5F7", "#3D1D24", "#B86678", true, "warm"],
    ["Champagne Dusk", "#4A3A28", "#E2C38E", "#FAF5EC", "#2E2316", "#C49E5A", true, "warm"],
    ["Lavender Mist", "#5E4F7D", "#CFC4E6", "#F8F6FC", "#2C233D", "#7E6BA8", false, "cool"],
    ["Emerald Engagement", "#123A30", "#D9B66B", "#F2F7F5", "#0F2F27", "#1F6E59", true, "dark"],
    ["Copper Foil Kiss", "#8C4A2F", "#E6B498", "#FBF4EE", "#3A1E12", "#B8643E", true, "warm"],
    ["Dusty Mauve Silk", "#755A68", "#D9C4CE", "#F9F4F6", "#33242C", "#967485", false, "bright"],
    ["Obsidian Diamond", "#11131B", "#E5C170", "#171A24", "#F7F2E8", "#E5C170", true, "dark"],
  ]),

  /* 3. BIRTHDAY (10) */
  ...mk("birthday", "Birthday", [
    ["Kraft Editorial", "#8A6A46", "#D9BFA0", "#EFE6D8", "#2C2017", "#A87039", false, "warm"],
    ["Terracotta Sun", "#9A4A35", "#E8B09A", "#FBF3EE", "#3B1E16", "#B85C42", false, "warm"],
    ["Peach Confetti", "#C97C63", "#F4CEC0", "#FFF7F4", "#3B221A", "#E07A62", false, "bright"],
    ["Coastal Teal", "#2E6F7D", "#A8D4DE", "#F2F9FB", "#183940", "#3B8EA0", false, "cool"],
    ["Golden Candle", "#B5822E", "#F4D594", "#1C160E", "#FFF2D4", "#F0BE5C", true, "dark"],
    ["Sky Celebration", "#3B6B9E", "#B6D4F0", "#F3F8FD", "#1B314A", "#4B86C4", false, "bright"],
    ["Berry Party Pop", "#8C2D5E", "#E8A8C8", "#FCF4F8", "#3B1228", "#C44586", false, "vivid"],
    ["Mint Fresh Joy", "#2F7A66", "#AEDCC9", "#F2FAF7", "#15382F", "#3FA388", false, "bright"],
    ["Plum Velvet Bash", "#42214D", "#D6A8E6", "#FAF4FC", "#281230", "#8E4AA8", true, "dark"],
    ["Honey Amber Glow", "#C48B28", "#F4D89E", "#FFF9ED", "#3B280A", "#D99A2E", true, "warm"],
  ]),

  /* 4. BABY SHOWER (8) */
  ...mk("baby_shower", "Baby Shower", [
    ["Sage Botanical", "#4E634D", "#B8CCB6", "#F4F7F3", "#243023", "#5F7B5D", false, "bright"],
    ["Cloud Nine Blue", "#6B9EC4", "#CFE2F2", "#F5FAFD", "#213547", "#6B9EC4", false, "bright"],
    ["Soft Blush Cradle", "#C48A9A", "#F0D3DB", "#FDF7F9", "#3B222A", "#C48A9A", true, "bright"],
    ["Buttercream Wish", "#C9AA5E", "#F4E5B8", "#FFFBEF", "#3B3116", "#C99F40", false, "bright"],
    ["Teddy Kraft Warm", "#9C7B56", "#DFC6A6", "#F7F0E6", "#36281B", "#B58D60", false, "warm"],
    ["Lavender Lullaby", "#7B6AA6", "#D6CCE8", "#F9F7FD", "#2C253B", "#8972B3", false, "cool"],
    ["Eucalyptus Dew", "#5D7D6E", "#C4DBD0", "#F3F8F5", "#21332A", "#5D7D6E", false, "cool"],
    ["Moonbeam Ivory", "#9EAAB8", "#DCE3EB", "#F9FBFD", "#242E3A", "#7A8CA3", true, "bright"],
  ]),

  /* 5. ANNIVERSARY (8) */
  ...mk("anniversary", "Anniversary", [
    ["Golden Jubilee", "#241B11", "#E5B95C", "#16110B", "#FFEFC9", "#E5B95C", true, "dark"],
    ["Silver Mist Luxe", "#6D7882", "#CFD6DC", "#F6F8F9", "#252C32", "#75838F", true, "cool"],
    ["Burgundy Rose", "#471622", "#D99A8C", "#FDF5F4", "#3B121C", "#A84A58", true, "dark"],
    ["Olive Grove", "#4E5C3E", "#C4D1B4", "#F4F7F0", "#262E1E", "#6B7E54", false, "warm"],
    ["Midnight Champagne", "#111622", "#E2BC72", "#0C101A", "#F8F0E2", "#E2BC72", true, "dark"],
    ["Warm Sepia Bond", "#6E5238", "#D6BFA6", "#F6EFE6", "#2E2014", "#9A6B42", false, "warm"],
    ["Pearl Platinum", "#B8B4AE", "#EAE7E2", "#FFFFFF", "#2B2926", "#9A948C", true, "bright"],
    ["Copper Eternity", "#7A422B", "#E0AE94", "#FBF4F0", "#361B10", "#B56442", true, "warm"],
  ]),

  /* 6. GRADUATION (8) */
  ...mk("graduation", "Graduation", [
    ["Varsity Navy Gold", "#131D30", "#E4B858", "#F8F9FB", "#131D30", "#C49A3A", true, "dark"],
    ["Emerald Honors", "#0F2B21", "#DCB562", "#F4F8F6", "#0F2B21", "#206B50", true, "dark"],
    ["Crimson Scholar", "#42151C", "#E2B55E", "#FCF7F6", "#381117", "#A8303E", true, "dark"],
    ["Classic Charcoal", "#23262E", "#CBD5E1", "#F8FAFC", "#181B22", "#64748B", false, "cool"],
    ["Campus Walnut", "#4A3422", "#C9A678", "#F7F2E8", "#2B1D12", "#8C6842", false, "warm"],
    ["Royal Sapphire", "#162C5E", "#D9B866", "#F4F7FC", "#12234B", "#2D59B8", true, "vivid"],
    ["Alumni Bronze", "#5C4026", "#DFB880", "#FAF5EC", "#2E1E10", "#A6763C", true, "warm"],
    ["Tassel Gold Dark", "#141416", "#F2BE4E", "#1E1C18", "#FFF3D9", "#F2BE4E", true, "dark"],
  ]),

  /* 7. SPORTS & CRICKET (10) */
  ...mk("sports", "Sports & Cricket", [
    ["Champion Gold", "#121214", "#F5B83D", "#1C1A16", "#FFF3D6", "#F5B83D", true, "dark"],
    ["Stadium Spotlight", "#0B1424", "#38BDF8", "#0F1D36", "#F8FAFC", "#38BDF8", false, "dark"],
    ["Cobalt Arena", "#0A1A36", "#60A5FA", "#F8FAFC", "#0F172A", "#2563EB", false, "vivid"],
    ["Turf Emerald", "#0C291B", "#4ADE80", "#10241A", "#F0FDF4", "#22C55E", false, "vivid"],
    ["Jersey Crimson", "#3B0E14", "#F87171", "#1F0A0D", "#FFF1F2", "#EF4444", false, "vivid"],
    ["Midnight Silver", "#141824", "#CBD5E1", "#0F131D", "#F1F5F9", "#CBD5E1", false, "dark"],
    ["Electric Cyan", "#08202E", "#22D3EE", "#0B1922", "#ECFEFF", "#06B6D4", false, "cool"],
    ["Trophy Bronze", "#362412", "#F59E0B", "#1A120A", "#FFFBEB", "#F59E0B", true, "warm"],
    ["Carbon Matte", "#18181B", "#A1A1AA", "#27272A", "#F4F4F5", "#FACC15", false, "dark"],
    ["Victory Ivory", "#1E3A5F", "#EAB308", "#F8FAFC", "#0F172A", "#1E3A5F", true, "bright"],
  ]),

  /* 8. HALDI & MEHENDI (8) */
  ...mk("haldi_mehendi", "Haldi & Mehendi", [
    ["Marigold Haldi", "#C98212", "#FDE08D", "#FFFBEB", "#3B2604", "#D97706", true, "vivid"],
    ["Turmeric Glow", "#B56A0A", "#FCD34D", "#FFF8E1", "#3D2204", "#EA580C", true, "warm"],
    ["Henna Forest", "#2E522B", "#B8D8B2", "#F2F7F1", "#1C331A", "#3F733A", false, "warm"],
    ["Saffron Royal", "#5A2608", "#F59E0B", "#FFF7ED", "#3B1805", "#DC6803", true, "vivid"],
    ["Peacock Teal", "#0C3842", "#2DD4BF", "#F0FDFA", "#0C3842", "#0D9488", true, "vivid"],
    ["Sangeet Violet", "#2B164A", "#EAB308", "#1B0F2E", "#FFF7DC", "#A855F7", true, "dark"],
    ["Mango Leaf Gold", "#3B5E2E", "#E6B84C", "#F8F6EC", "#213619", "#CA8A04", false, "warm"],
    ["Mustard Heritage", "#8A620C", "#F2CF66", "#FEFCE8", "#332404", "#A16207", true, "warm"],
  ]),

  /* 9. FESTIVALS & EVENTS (6) */
  ...mk("festivals", "Festivals & Events", [
    ["Diwali Sparkle", "#2A1238", "#FBBF24", "#1A0B24", "#FFF4CC", "#FBBF24", true, "dark"],
    ["Festive Crimson", "#541118", "#F2BE4E", "#FFF5F0", "#3B0C11", "#DC2626", true, "vivid"],
    ["Pongal Harvest", "#2F5E3B", "#F59E0B", "#FFFBF0", "#1E3D26", "#D97706", false, "warm"],
    ["Lantern Night", "#121728", "#F59E0B", "#0B0E1A", "#FFF0CC", "#F59E0B", true, "dark"],
    ["Royal Gala", "#1F1810", "#D4AF6A", "#FBF7F0", "#2A1F14", "#B8893D", true, "dark"],
    ["Warm Home Wood", "#6E4B32", "#D9B996", "#FAF4EC", "#2E1F14", "#8C5F3E", false, "warm"],
  ]),

  /* 10. CLASSIC & EDITORIAL (6) */
  ...mk("classic", "Classic & Editorial", [
    ["Classic Gold", "#B8893D", "#F0D594", "#FAF6F0", "#2C221E", "#B8893D", true, "warm"],
    ["Matte Black", "#111216", "#3A3F4B", "#F8FAFC", "#0F172A", "#64748B", false, "dark"],
    ["Museum White", "#E5E7EB", "#FFFFFF", "#FFFFFF", "#334155", "#94A3B8", false, "bright"],
    ["Warm Walnut", "#4E3524", "#B68F68", "#F9F4EC", "#2E2016", "#946B45", false, "warm"],
    ["Obsidian Luxe", "#0A0C10", "#D4AF6A", "#14161D", "#FFF3D9", "#D4AF6A", true, "dark"],
    ["Coastal Ivory", "#6B8E9B", "#D6E5EA", "#F7FAFB", "#1F333B", "#557D8C", false, "cool"],
  ]),
];

export function detectFrameCategory(eventName: string, eventType?: string): FrameCategory {
  const hay = `${eventName} ${eventType ?? ""}`.toLowerCase();
  if (/cricket|match|sport|tournament|football|trophy|cup|team|game|stadium/.test(hay)) {
    return "sports";
  }
  if (/haldi|mehendi|mehndi|sangeet|turmeric|henna/.test(hay)) return "haldi_mehendi";
  if (/baby|shower|cradle|naming|maternity|newborn/.test(hay)) return "baby_shower";
  if (/birth|bday|cake|party/.test(hay)) return "birthday";
  if (/engage|ring|roka|sagai/.test(hay)) return "engagement";
  if (/annivers|jubilee/.test(hay)) return "anniversary";
  if (/grad|convoc|farewell|alumni|college|school/.test(hay)) return "graduation";
  if (/wed|marriage|nikah|shaadi|bride|groom|reception/.test(hay)) return "wedding";
  if (/diwali|pongal|fest|housewarm|gala|event|celebrat|onam|christmas/.test(hay)) {
    return "festivals";
  }
  return "classic";
}

/**
 * AI Event + Photo Mood Matcher:
 * Scores all 84 frames against BOTH the event occasion AND the selected photo mood
 * (brightness, warmth, vibrancy) — returning ONLY the best-suited frames at the top!
 */
export function matchBestFramesForEventAndPhotos(params: {
  eventName: string;
  eventType?: string;
  photoMood?: { brightness: "dark" | "balanced" | "bright"; warmth: "warm" | "neutral" | "cool"; vibrancy: "vivid" | "classic" | "muted" };
  limit?: number;
}): { primaryCategory: FrameCategory; frames: FrameDesignDef[] } {
  const { eventName, eventType, photoMood, limit = 12 } = params;
  const primary = detectFrameCategory(eventName, eventType);

  const scored = ALL_FRAME_DESIGNS.map((f) => {
    let score = 0;
    if (f.category === primary) score += 60;
    if (f.category === "classic") score += 20;

    if (photoMood) {
      if (photoMood.brightness === "dark" && f.mood === "dark") score += 18;
      if (photoMood.brightness === "bright" && f.mood === "bright") score += 18;
      if (photoMood.warmth === "warm" && f.mood === "warm") score += 16;
      if (photoMood.warmth === "cool" && f.mood === "cool") score += 16;
      if (photoMood.vibrancy === "vivid" && f.mood === "vivid") score += 14;
      if (photoMood.brightness === "balanced" && (f.mood === "warm" || f.mood === "bright")) {
        score += 8;
      }
    }
    return { f, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return {
    primaryCategory: primary,
    frames: scored.slice(0, limit).map((x) => x.f),
  };
}
