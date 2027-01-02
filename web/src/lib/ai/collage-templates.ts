/**
 * 106 Original Event-Specific Editorial Collage Templates
 * --------------------------------------------------------
 * 100% original procedural Canvas 2D designs — zero copyrighted downloads, $0 free tier.
 * Categories:
 *  - Wedding (12)
 *  - Engagement (10)
 *  - Birthday (12)
 *  - Baby Shower (10)
 *  - Anniversary (10)
 *  - Graduation (10)
 *  - Sports & Cricket (12)
 *  - Haldi / Mehendi / Sangeet (10)
 *  - Festivals & Special Events (10)
 *  - Film Strip / Magazine / Editorial (10)
 *  TOTAL = 106 templates
 */

export type CollageCategory =
  | "wedding"
  | "engagement"
  | "birthday"
  | "baby_shower"
  | "anniversary"
  | "graduation"
  | "sports"
  | "haldi_mehendi"
  | "festivals"
  | "editorial";

export type CollageEngineId =
  | "scrapbook_kraft"
  | "torn_paper"
  | "polaroid_tape"
  | "story_mosaic"
  | "film_strip"
  | "magazine_cover"
  | "gold_editorial";

export type CollageDecorId =
  | "bunting"
  | "confetti"
  | "botanical"
  | "stars"
  | "hearts"
  | "foil"
  | "stadium"
  | "minimal"
  | "film";

export interface CollagePaletteSpec {
  bg: string;
  bgDeep: string;
  paper: string;
  frame: string;
  text: string;
  accent: string;
  tape: string;
  isDark: boolean;
}

export interface CollageTemplateDef {
  id: string;
  name: string;
  category: CollageCategory;
  categoryLabel: string;
  engine: CollageEngineId;
  decor: CollageDecorId;
  slots: number;
  palette: CollagePaletteSpec;
  quoteSeed: number;
  subtitleTag: string;
}

export const COLLAGE_CATEGORIES: { id: CollageCategory; label: string; count: number }[] = [
  { id: "wedding", label: "Wedding", count: 12 },
  { id: "engagement", label: "Engagement", count: 10 },
  { id: "birthday", label: "Birthday", count: 12 },
  { id: "baby_shower", label: "Baby Shower", count: 10 },
  { id: "anniversary", label: "Anniversary", count: 10 },
  { id: "graduation", label: "Graduation", count: 10 },
  { id: "sports", label: "Sports & Cricket", count: 12 },
  { id: "haldi_mehendi", label: "Haldi & Mehendi", count: 10 },
  { id: "festivals", label: "Festivals & Events", count: 10 },
  { id: "editorial", label: "Film & Editorial", count: 10 },
];

const P = (
  bg: string,
  bgDeep: string,
  paper: string,
  frame: string,
  text: string,
  accent: string,
  tape: string,
  isDark: boolean
): CollagePaletteSpec => ({ bg, bgDeep, paper, frame, text, accent, tape, isDark });

function makeCat(
  category: CollageCategory,
  categoryLabel: string,
  specs: [string, CollageEngineId, CollageDecorId, number, CollagePaletteSpec, string][]
): CollageTemplateDef[] {
  return specs.map(([name, engine, decor, slots, palette, subtitleTag], idx) => ({
    id: `${category}_${String(idx + 1).padStart(2, "0")}`,
    name,
    category,
    categoryLabel,
    engine,
    decor,
    slots,
    palette,
    quoteSeed: idx,
    subtitleTag,
  }));
}

export const ALL_COLLAGE_TEMPLATES: CollageTemplateDef[] = [
  /* 1. WEDDING (12) */
  ...makeCat("wedding", "Wedding", [
    ["Royal Ivory Vows", "polaroid_tape", "botanical", 3, P("#F7F2EA", "#E4D7C5", "#D4C0A6", "#FFFFFF", "#2B211A", "#A87E46", "#D9A89B", false), "Forever Begins"],
    ["Velvet Maroon Heirloom", "gold_editorial", "foil", 5, P("#3A0F18", "#22080E", "#4E1622", "#FFF8F0", "#FFF3DB", "#E2B86B", "#C99648", true), "Royal Union"],
    ["Champagne Silk Scrapbook", "scrapbook_kraft", "stars", 6, P("#EADBC8", "#CEB596", "#F7F0E6", "#FFFDF9", "#34261B", "#B88948", "#D4B08A", false), "Two Souls"],
    ["Torn Rose Romance", "torn_paper", "hearts", 4, P("#F4E7E4", "#DFC6C0", "#FFF7F5", "#FFFFFF", "#3B2424", "#C26D6D", "#DDA3A3", false), "Always Yours"],
    ["Vogue Bridal Cover", "magazine_cover", "foil", 4, P("#F9F6F1", "#E7DFD3", "#EFE8DC", "#FFFFFF", "#1F1A17", "#B88E4A", "#D4AF6A", false), "Bridal Issue"],
    ["Temple Gold Keepsake", "story_mosaic", "foil", 5, P("#2C190E", "#190D07", "#422514", "#FFF9F0", "#FFEFD0", "#E4B85F", "#C8953E", true), "Sacred Vows"],
    ["Eucalyptus Garden", "polaroid_tape", "botanical", 3, P("#EEF2EC", "#D5E0D2", "#CBD7C6", "#FFFFFF", "#223026", "#5E7B62", "#9AB29D", false), "Garden Love"],
    ["Classic Cinema Strip", "film_strip", "film", 4, P("#141416", "#0A0A0C", "#242429", "#FAF7F2", "#FAF6EF", "#E0B66E", "#C99A4E", true), "Our Story"],
    ["Midnight Starlight", "story_mosaic", "stars", 5, P("#0E1528", "#070B16", "#1A2542", "#FBF8F3", "#F6F0E6", "#E8C478", "#9DB2DF", true), "Starlit Vows"],
    ["Blush Pearl Torn", "torn_paper", "botanical", 4, P("#F8EDF0", "#E7D2D8", "#FFFFFF", "#FFFDFB", "#3A252C", "#C57A8E", "#E5B3C0", false), "Soft Promise"],
    ["Vintage Kraft Shaadi", "scrapbook_kraft", "bunting", 6, P("#DEC6A6", "#B99770", "#F3EADB", "#FFFDF9", "#2C2017", "#AD7136", "#C96A5B", false), "Shaadi Days"],
    ["Editorial Gold Crest", "gold_editorial", "foil", 5, P("#1E1A16", "#100E0B", "#2F2821", "#FFFBF4", "#FFF4DE", "#D9B262", "#B88E40", true), "Timeless Love"],
  ]),

  /* 2. ENGAGEMENT (10) */
  ...makeCat("engagement", "Engagement", [
    ["Rose Gold Promise", "polaroid_tape", "hearts", 3, P("#F6E9E4", "#E2C8BE", "#FBF4F1", "#FFFFFF", "#3B2622", "#C48472", "#DFABA0", false), "She Said Yes"],
    ["Roka Blush Scrapbook", "scrapbook_kraft", "bunting", 6, P("#EFDCD5", "#D4B6AB", "#FAF2EE", "#FFFFFF", "#3A2622", "#B96C5E", "#DE9588", false), "Roka Glow"],
    ["Emerald Ring Night", "gold_editorial", "foil", 5, P("#0E2822", "#071713", "#183C33", "#F9F7F2", "#F6EBD4", "#DFB86B", "#B89146", true), "Forever Ring"],
    ["Torn Whisper Notes", "torn_paper", "hearts", 4, P("#F2ECE3", "#DACDBE", "#FFFDF8", "#FFFFFF", "#2D231C", "#C76B5E", "#E5A59A", false), "Our Promise"],
    ["Save The Date Issue", "magazine_cover", "minimal", 4, P("#FAF7F2", "#E8DFD2", "#EDE4D7", "#FFFFFF", "#211C18", "#9F7B4E", "#C9B08E", false), "Save The Date"],
    ["Champagne Film Reel", "film_strip", "film", 4, P("#1A1714", "#0E0C0A", "#2C2621", "#FFF9F2", "#FFF1DC", "#D9AE68", "#B38A48", true), "Just Engaged"],
    ["Lavender Mist Polaroid", "polaroid_tape", "botanical", 3, P("#EEEBF4", "#D8D0E4", "#E4DFF0", "#FFFFFF", "#2A2438", "#7E6BA8", "#B7A6D8", false), "Sweet Yes"],
    ["Copper Foil Story", "story_mosaic", "foil", 5, P("#2B1B15", "#180F0B", "#40281E", "#FFF8F0", "#FFEAD3", "#D88E5E", "#BA7448", true), "Golden Hour"],
    ["Sage Minimal Keepsake", "torn_paper", "botanical", 4, P("#EAEFE9", "#CFD9CD", "#F6F9F5", "#FFFFFF", "#223023", "#648267", "#9DB59F", false), "Two Hearts"],
    ["Obsidian Sparkle", "gold_editorial", "stars", 5, P("#11131C", "#08090F", "#1E2231", "#FBF9F5", "#F9F3E7", "#E5C170", "#B89344", true), "Written Stars"],
  ]),

  /* 3. BIRTHDAY (12) */
  ...makeCat("birthday", "Birthday", [
    ["Kraft Confetti Party", "scrapbook_kraft", "bunting", 6, P("#DEC6A6", "#BA9872", "#EFE6D8", "#FFFDF9", "#2A2018", "#B87A3C", "#D97C73", false), "Happy Birthday"],
    ["Torn Party Scrapbook", "torn_paper", "bunting", 4, P("#E8DFD2", "#CFC0AC", "#F5EFE6", "#FFFFFF", "#2B221B", "#D16658", "#E69B8E", false), "Make A Wish"],
    ["Gingham Polaroid Joy", "polaroid_tape", "botanical", 3, P("#F5F0E8", "#E2D5C2", "#CBB69B", "#FFFFFF", "#2D241E", "#9E7652", "#E68D84", false), "Celebrate You"],
    ["Confetti Pop Magazine", "magazine_cover", "confetti", 4, P("#FFF6EA", "#F2DFC6", "#FFEBD4", "#FFFFFF", "#2C1D14", "#E26A4F", "#F2A56B", false), "Birthday Edition"],
    ["Golden Candlelight", "gold_editorial", "stars", 5, P("#1F1812", "#120D09", "#30241A", "#FFF9F0", "#FFEFC9", "#F0BE5C", "#CC9438", true), "Golden Year"],
    ["Pastel Peach Fiesta", "torn_paper", "confetti", 4, P("#FCECE6", "#EBCFC4", "#FFF7F4", "#FFFFFF", "#3B241E", "#E07A62", "#F2ACA0", false), "Cheers Today"],
    ["Retro Birthday Film", "film_strip", "film", 4, P("#181617", "#0C0B0C", "#2B2628", "#FAF6F0", "#FFEED6", "#F29D6B", "#D87948", true), "Another Year"],
    ["Sky Blue Celebration", "scrapbook_kraft", "stars", 6, P("#E4EDF4", "#C6D8E7", "#F2F7FB", "#FFFFFF", "#1D2C3A", "#4A80B0", "#7BA8CE", false), "Bright Ahead"],
    ["Midnight Bash Gold", "story_mosaic", "confetti", 5, P("#12151F", "#0A0C12", "#1F2433", "#FBF8F3", "#F9F5EE", "#F5B84B", "#D4AF6A", true), "Party Night"],
    ["Terracotta Sun Wish", "polaroid_tape", "stars", 3, P("#F4E1D6", "#DFBFB0", "#FBF0E9", "#FFFFFF", "#38211A", "#C46245", "#DF8A70", false), "Warm Wishes"],
    ["Mint Confetti Fun", "torn_paper", "confetti", 4, P("#E6F2EE", "#C9DFD8", "#F4FAF8", "#FFFFFF", "#1C322B", "#3C9076", "#7AC2AB", false), "Best Day"],
    ["Sweet Lilac Polaroid", "polaroid_tape", "hearts", 3, P("#F1E9F6", "#DBCBE6", "#FAF5FD", "#FFFFFF", "#31203B", "#9A67B8", "#C8A0DE", false), "Shine Bright"],
  ]),

  /* 4. BABY SHOWER (10) */
  ...makeCat("baby_shower", "Baby Shower", [
    ["Cloud Nine Pastel", "polaroid_tape", "stars", 3, P("#EAF2F8", "#D0E2F0", "#F5FAFD", "#FFFFFF", "#233444", "#6B9EC4", "#A4CAE6", false), "Baby Blessings"],
    ["Warm Teddy Kraft", "scrapbook_kraft", "stars", 6, P("#EBDAC6", "#D2B89A", "#F6EEE3", "#FFFDF9", "#3B2C20", "#B98D60", "#DEB993", false), "Sweet Little One"],
    ["Blush Cradle Torn", "torn_paper", "hearts", 4, P("#F8EBEF", "#E7CFD7", "#FFF7F9", "#FFFFFF", "#3D262D", "#D1869A", "#E9B3C1", false), "Tiny Miracle"],
    ["Sage Nursery Polaroid", "polaroid_tape", "botanical", 3, P("#ECF1EB", "#D4DFD2", "#F5F8F4", "#FFFFFF", "#253326", "#718E70", "#ABC0AA", false), "Little Sprout"],
    ["Buttercream Wish", "scrapbook_kraft", "bunting", 6, P("#FAF1DA", "#E7D7B0", "#FFF9EC", "#FFFFFF", "#3C321A", "#C99F40", "#E8C87A", false), "Sunshine Baby"],
    ["Moonbeam Editorial", "magazine_cover", "stars", 4, P("#EEF1F7", "#D5DCE9", "#F7F9FC", "#FFFFFF", "#232B3C", "#667CA8", "#A3B3D2", false), "First Chapter"],
    ["Soft Peach Cradle", "torn_paper", "bunting", 4, P("#FAEEE6", "#E8D2C4", "#FFF8F3", "#FFFFFF", "#3B2A20", "#D68E68", "#EBB699", false), "Oh Baby"],
    ["Lavender Lullaby", "polaroid_tape", "hearts", 3, P("#EFEBF7", "#D8D0E8", "#F9F7FD", "#FFFFFF", "#2C253B", "#8972B3", "#BFAEE0", false), "Dream Big"],
    ["Little Film Story", "film_strip", "film", 4, P("#28262B", "#18171B", "#3A3740", "#FFFDF9", "#F8F3EC", "#E8B9C8", "#C895A8", true), "Waiting For You"],
    ["Ivory Linen Blessing", "gold_editorial", "botanical", 5, P("#F6F1E9", "#E2D6C5", "#ECE3D5", "#FFFFFF", "#302820", "#AD8A58", "#D4BA93", false), "Pure Joy"],
  ]),

  /* 5. ANNIVERSARY (10) */
  ...makeCat("anniversary", "Anniversary", [
    ["Golden Jubilee Foil", "gold_editorial", "foil", 5, P("#1F1810", "#120D08", "#302418", "#FFF9F0", "#FFEFC9", "#E5B95C", "#C2913A", true), "Years Of Love"],
    ["Vintage Love Letters", "scrapbook_kraft", "hearts", 6, P("#DECAB0", "#C0A27E", "#F4EBDD", "#FFFDF9", "#2E2218", "#A86352", "#CC897A", false), "Still Us"],
    ["Burgundy Rose Keepsake", "story_mosaic", "foil", 5, P("#32121A", "#1C080D", "#481A25", "#FFF7F4", "#FFEBEC", "#D99A8C", "#BA7668", true), "Forever More"],
    ["Silver Mist Polaroid", "polaroid_tape", "botanical", 3, P("#ECEEF0", "#D3D8DC", "#F5F7F8", "#FFFFFF", "#252C32", "#75838F", "#AAB5BE", false), "Silver Glow"],
    ["Torn Timeless Story", "torn_paper", "hearts", 4, P("#F1E9DF", "#D9CBB9", "#FAF5EE", "#FFFFFF", "#30251C", "#B86E5C", "#D99E90", false), "Side By Side"],
    ["Anniversary Issue", "magazine_cover", "foil", 4, P("#F9F5EE", "#E5DBCB", "#EFE8DC", "#FFFFFF", "#241D17", "#B88A44", "#D4AE70", false), "Love Issue"],
    ["Cinema Of Years", "film_strip", "film", 4, P("#161414", "#0B0A0A", "#262222", "#FAF6F0", "#F7EBD8", "#D9A86A", "#B28448", true), "Our Chapters"],
    ["Olive Grove Romance", "polaroid_tape", "botanical", 3, P("#EAEEE6", "#CED7C6", "#F3F6F0", "#FFFFFF", "#283022", "#6F7F5B", "#A7B694", false), "Growing Together"],
    ["Midnight Champagne", "story_mosaic", "stars", 5, P("#111622", "#080B12", "#1D263A", "#FAF8F4", "#F8F0E2", "#E2BC72", "#9DAEC9", true), "Toast To Us"],
    ["Warm Sepia Scrapbook", "scrapbook_kraft", "stars", 6, P("#E0CEB8", "#C2A98C", "#F4ECE0", "#FFFDF9", "#33251B", "#9A6B42", "#C99A72", false), "Golden Bond"],
  ]),

  /* 6. GRADUATION (10) */
  ...makeCat("graduation", "Graduation", [
    ["Varsity Gold Crest", "gold_editorial", "foil", 5, P("#131D30", "#0A101C", "#1F2E4A", "#FBF9F5", "#F7EED7", "#E4B858", "#BC9138", true), "Class Of Glory"],
    ["Campus Kraft Scrapbook", "scrapbook_kraft", "stars", 6, P("#DFCBAE", "#C0A37E", "#F4ECDF", "#FFFDF9", "#282018", "#3F587A", "#C48A45", false), "We Made It"],
    ["Torn Yearbook Memories", "torn_paper", "stars", 4, P("#E9E6DF", "#CFCAC0", "#F6F4EF", "#FFFFFF", "#222428", "#4A6080", "#8DA2C0", false), "Next Chapter"],
    ["Graduate Magazine", "magazine_cover", "minimal", 4, P("#F9F8F5", "#E4E1DA", "#EEEBE4", "#FFFFFF", "#19202B", "#B88E40", "#4F6485", false), "The Graduate"],
    ["Emerald Alumni Story", "story_mosaic", "foil", 5, P("#0F241D", "#081410", "#18382D", "#FBF9F5", "#F3EBD6", "#DCB562", "#7DA894", true), "Proud Moment"],
    ["Throwback Film Strip", "film_strip", "film", 4, P("#15171C", "#0A0B0E", "#242832", "#FAF8F5", "#F6F0E4", "#E0B660", "#7F94B8", true), "Senior Years"],
    ["Minimal Ivory Cap", "polaroid_tape", "botanical", 3, P("#F3F1EC", "#DDD8CE", "#FAF8F4", "#FFFFFF", "#23252A", "#68707D", "#A8B0BC", false), "Bold Future"],
    ["Confetti Toss Torn", "torn_paper", "confetti", 4, P("#ECF0F6", "#D2DAE8", "#F7F9FC", "#FFFFFF", "#1D2638", "#D9A441", "#7892C2", false), "Hats Off"],
    ["Crimson Honor Roll", "gold_editorial", "stars", 5, P("#2C1216", "#18080A", "#421B21", "#FFF8F5", "#FFEED9", "#E2B55E", "#B5873A", true), "Honors Night"],
    ["Farewell Polaroid Wall", "polaroid_tape", "hearts", 3, P("#F5EDE4", "#E0D1C0", "#FBF6F0", "#FFFFFF", "#33261C", "#B07C4F", "#D9A87E", false), "Friends Forever"],
  ]),

  /* 7. SPORTS & CRICKET (12) */
  ...makeCat("sports", "Sports & Cricket", [
    ["Stadium Floodlight Glory", "story_mosaic", "stadium", 5, P("#0B1424", "#060B14", "#152540", "#F8FAFC", "#FFFFFF", "#38BDF8", "#F59E0B", true), "Match Highlights"],
    ["Championship Gold Cover", "magazine_cover", "foil", 4, P("#121214", "#08080A", "#222226", "#FFFFFF", "#FFF8EB", "#F5B83D", "#D4982A", true), "Champions"],
    ["Turf Green Action Strip", "film_strip", "stadium", 4, P("#0C2016", "#06120C", "#163626", "#F8FAFC", "#FFFFFF", "#4ADE80", "#EAB308", true), "Pitch Chronicles"],
    ["Cricket Scrapbook Kraft", "scrapbook_kraft", "stars", 6, P("#D9C4A4", "#B89A72", "#F1E8D8", "#FFFDF9", "#241D14", "#1E5631", "#C88A3B", false), "Game Day"],
    ["Torn Action Collage", "torn_paper", "stars", 4, P("#E5E8EC", "#C8CFD8", "#F4F6F8", "#FFFFFF", "#152030", "#2563EB", "#F59E0B", false), "Team Spirit"],
    ["Trophy Night Obsidian", "gold_editorial", "foil", 5, P("#101218", "#07080C", "#1D212B", "#FFFDF9", "#FFF3D9", "#F2BE4E", "#C4912F", true), "Victory Night"],
    ["Electric Blue Arena", "story_mosaic", "stadium", 5, P("#0A1A36", "#050E1E", "#132D5A", "#F8FAFC", "#FFFFFF", "#60A5FA", "#FBBF24", true), "Under Lights"],
    ["Victory Polaroid Wall", "polaroid_tape", "confetti", 3, P("#F2EFEA", "#DBD4C8", "#FAF8F4", "#FFFFFF", "#1F242D", "#D97706", "#2563EB", false), "Winning Squad"],
    ["Jersey Red Fierce", "gold_editorial", "stadium", 5, P("#2B0E12", "#170709", "#42151B", "#FFFDF9", "#FFFFFF", "#F87171", "#F59E0B", true), "Play Bold"],
    ["Cricket Match Magazine", "magazine_cover", "stadium", 4, P("#0F1B2E", "#070E18", "#1A2E4D", "#FFFFFF", "#FFFFFF", "#34D399", "#FBBF24", true), "Sports Issue"],
    ["Dugout Film Roll", "film_strip", "film", 4, P("#141619", "#0A0B0D", "#24282E", "#FAF8F5", "#F8FAFC", "#FBBF24", "#60A5FA", true), "Innings Reel"],
    ["Golden Bat Heritage", "scrapbook_kraft", "bunting", 6, P("#E2CFAF", "#C2A67D", "#F5ECE0", "#FFFDF9", "#2B2014", "#9A6224", "#1F4D2E", false), "Final Over"],
  ]),

  /* 8. HALDI & MEHENDI (10) */
  ...makeCat("haldi_mehendi", "Haldi & Mehendi", [
    ["Marigold Haldi Scrapbook", "scrapbook_kraft", "bunting", 6, P("#F5DE9E", "#DFBD64", "#FFF6DC", "#FFFDF9", "#3B2808", "#D97706", "#EA580C", false), "Haldi Glow"],
    ["Henna Green Botanical", "polaroid_tape", "botanical", 3, P("#E5EFE3", "#C6DAC2", "#F2F7F1", "#FFFFFF", "#1F331E", "#4A7A46", "#8CB088", false), "Mehendi Hues"],
    ["Turmeric Torn Fiesta", "torn_paper", "confetti", 4, P("#FCE8B2", "#E8CA7A", "#FFF7DF", "#FFFFFF", "#3D290A", "#DC6803", "#F59E0B", false), "Golden Haldi"],
    ["Sangeet Starlight Gold", "story_mosaic", "stars", 5, P("#1B1230", "#0E091A", "#2C1D4E", "#FFFDF9", "#FFEFC9", "#F5B84B", "#C084FC", true), "Sangeet Night"],
    ["Saffron Royal Editorial", "gold_editorial", "foil", 5, P("#3B1C0A", "#220E04", "#54280E", "#FFFBF4", "#FFEED1", "#F59E0B", "#DC6803", true), "Saffron Charm"],
    ["Mango Leaf Polaroid", "polaroid_tape", "bunting", 3, P("#F4EBD6", "#E0CFA9", "#FBF6EA", "#FFFFFF", "#2E2614", "#557A46", "#E29B3B", false), "Festive Joy"],
    ["Peacock Teal Sangeet", "gold_editorial", "stars", 5, P("#0C2830", "#06161B", "#153D49", "#FFFDF9", "#F6EED8", "#EAB308", "#2DD4BF", true), "Dance Floor"],
    ["Boho Henna Film", "film_strip", "film", 4, P("#1C1A12", "#0F0D09", "#2E2B1E", "#FFFDF9", "#FFF1C9", "#F5B84B", "#86EFAC", true), "Mehendi Magic"],
    ["Sunlit Marigold Issue", "magazine_cover", "confetti", 4, P("#FFF4D8", "#ECD8A6", "#FFF9EA", "#FFFFFF", "#36250B", "#D97706", "#F59E0B", false), "Haldi Special"],
    ["Emerald Mehendi Kraft", "scrapbook_kraft", "botanical", 6, P("#DCE6D5", "#BACBA8", "#F1F5EE", "#FFFFFF", "#1E2E1A", "#3F6B35", "#D97706", false), "Henna Tales"],
  ]),

  /* 9. FESTIVALS & EVENTS (10) */
  ...makeCat("festivals", "Festivals & Events", [
    ["Diwali Sparkle Gold", "gold_editorial", "stars", 5, P("#1C1024", "#0E0713", "#2E1A3B", "#FFFDF9", "#FFF1CF", "#FBBF24", "#E879F9", true), "Festival Lights"],
    ["Festive Kraft Moments", "scrapbook_kraft", "bunting", 6, P("#E2C9A8", "#C29F74", "#F5ECE0", "#FFFDF9", "#2B1E14", "#B45309", "#DC2626", false), "Celebrations"],
    ["Torn Celebration Notes", "torn_paper", "confetti", 4, P("#F2EAE2", "#DBCEC0", "#FAF6F1", "#FFFFFF", "#2C221A", "#C2410C", "#F59E0B", false), "Joyful Days"],
    ["Housewarming Warmth", "polaroid_tape", "botanical", 3, P("#F4EDE3", "#DFD2BF", "#FBF7F1", "#FFFFFF", "#2E251B", "#7C6447", "#B69975", false), "New Home"],
    ["Lantern Night Story", "story_mosaic", "stars", 5, P("#121728", "#090B14", "#1E2742", "#FFFDF9", "#FFF0CC", "#F59E0B", "#FB7185", true), "Warm Glow"],
    ["Cultural Gala Issue", "magazine_cover", "foil", 4, P("#FAF5EC", "#E6DBC8", "#F1E9DC", "#FFFFFF", "#221A14", "#B45309", "#D97706", false), "Gala Edition"],
    ["Pongal Sunlit Kraft", "scrapbook_kraft", "botanical", 6, P("#F0DFB8", "#D4BB85", "#FAF3E2", "#FFFDF9", "#332510", "#3F704D", "#D97706", false), "Harvest Joy"],
    ["Crimson Festive Foil", "gold_editorial", "foil", 5, P("#300E14", "#1A070A", "#46151E", "#FFFDF9", "#FFEFC9", "#F2BE4E", "#DC2626", true), "Grand Feast"],
    ["Celebration Film Strip", "film_strip", "film", 4, P("#16151A", "#0B0A0D", "#25232C", "#FAF8F5", "#F9F3E6", "#F5B84B", "#C084FC", true), "Good Times"],
    ["Evening Soiree Polaroid", "polaroid_tape", "hearts", 3, P("#EFEAE6", "#D9CFC8", "#F8F5F2", "#FFFFFF", "#2C2420", "#9A6B5C", "#CFA798", false), "Cheers"],
  ]),

  /* 10. FILM & EDITORIAL (10) */
  ...makeCat("editorial", "Film & Editorial", [
    ["Classic 35mm Film", "film_strip", "film", 4, P("#121214", "#08080A", "#222226", "#FAF8F5", "#FFFFFF", "#E2B86B", "#B88E40", true), "Analog Reel"],
    ["Minimalist Ivory Print", "polaroid_tape", "minimal", 3, P("#F6F4F0", "#E2DDD4", "#EFECE6", "#FFFFFF", "#1E1E1E", "#6E6A63", "#B8B2A6", false), "Editorial"],
    ["Magazine Noir Cover", "magazine_cover", "minimal", 4, P("#0F1012", "#070709", "#1E2024", "#FFFFFF", "#F8FAFC", "#E5C170", "#94A3B8", true), "The Issue"],
    ["Vintage Sepia Diary", "scrapbook_kraft", "stars", 6, P("#DCC8AD", "#BC9F7B", "#F3EADE", "#FFFDF9", "#2C2117", "#7A5B3E", "#B89A74", false), "Archival"],
    ["Torn Street Journal", "torn_paper", "minimal", 4, P("#EAE7E1", "#CFCAC0", "#F7F5F1", "#FFFFFF", "#1F1F22", "#52525B", "#A1A1AA", false), "Daily Frame"],
    ["Monochrome Gallery", "gold_editorial", "minimal", 5, P("#141416", "#09090B", "#242428", "#FFFFFF", "#F4F4F5", "#D4D4D8", "#71717A", true), "Monochrome"],
    ["Warm Kodak Strip", "film_strip", "stars", 4, P("#221C16", "#130F0C", "#362C22", "#FFFDF9", "#FFF3DE", "#F5B84B", "#DC8C3C", true), "Kodak Gold"],
    ["Studio Lookbook", "magazine_cover", "foil", 4, P("#FAF8F5", "#E7E1D8", "#F1ECE4", "#FFFFFF", "#1B1917", "#A88248", "#CBB082", false), "Lookbook"],
    ["Artisan Torn Print", "torn_paper", "botanical", 4, P("#ECE8E0", "#D3CCC0", "#F6F3EE", "#FFFFFF", "#2B2620", "#6B6052", "#ABA090", false), "Crafted"],
    ["Luxury Obsidian Grid", "story_mosaic", "foil", 5, P("#0E1016", "#07080B", "#1A1E28", "#FBF9F5", "#F8F4EC", "#E0B660", "#B08A3C", true), "Signature"],
  ]),
];

export function detectCollageCategory(eventName: string, eventType?: string): CollageCategory {
  const hay = `${eventName} ${eventType ?? ""}`.toLowerCase();
  if (/cricket|match|sport|tournament|football|trophy|cup|team|game|stadium/.test(hay)) {
    return "sports";
  }
  if (/haldi|mehendi|mehndi|sangeet|turmeric|henna/.test(hay)) return "haldi_mehendi";
  if (/baby|shower|cradle|naming|maternity|newborn/.test(hay)) return "baby_shower";
  if (/birth|bday|cake/.test(hay)) return "birthday";
  if (/engage|ring|roka|sagai/.test(hay)) return "engagement";
  if (/annivers|jubilee/.test(hay)) return "anniversary";
  if (/grad|convoc|farewell|alumni|college|school/.test(hay)) return "graduation";
  if (/wed|marriage|nikah|shaadi|bride|groom|reception/.test(hay)) return "wedding";
  if (/diwali|pongal|fest|housewarm|party|gala|event|celebrat|onam|christmas/.test(hay)) {
    return "festivals";
  }
  return "editorial";
}

/** Returns AI-matched templates for the event (primary category + editorial cross-matches). */
export function getMatchedCollageTemplates(
  eventName: string,
  eventType?: string
): { primaryCategory: CollageCategory; templates: CollageTemplateDef[] } {
  const primary = detectCollageCategory(eventName, eventType);
  const primaryItems = ALL_COLLAGE_TEMPLATES.filter((t) => t.category === primary);
  const editorialItems =
    primary === "editorial"
      ? []
      : ALL_COLLAGE_TEMPLATES.filter((t) => t.category === "editorial").slice(0, 6);
  return {
    primaryCategory: primary,
    templates: [...primaryItems, ...editorialItems],
  };
}
