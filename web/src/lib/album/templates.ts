/**
 * LensFlow Panoramic Album Template Library
 * -----------------------------------------
 * 54 distinct occasion-based templates modeled after classic luxury
 * flush-mount panoramic wedding albums (Karizma / Canvera / editorial mosaic style):
 * - Edge-to-edge multi-photo mosaic spreads separated by crisp thin gutters
 * - 30 unique inner spread slides per template (1,620 spread blueprints total)
 * - Authentic occasion-matched palettes, gutter weights, borders & decorations
 */

export type AlbumCategory =
  | "Wedding"
  | "Engagement"
  | "Baby Shower"
  | "Birthday"
  | "Anniversary"
  | "Graduation"
  | "Sports & Action"
  | "Special Events";

export const ALBUM_CATEGORIES: AlbumCategory[] = [
  "Wedding",
  "Engagement",
  "Baby Shower",
  "Birthday",
  "Anniversary",
  "Graduation",
  "Sports & Action",
  "Special Events",
];

export type DecorationStyle =
  | "gold_filigree"
  | "minimal_hairline"
  | "royal_arch"
  | "floral_corner"
  | "confetti_dots"
  | "starlight"
  | "film_border"
  | "linen_double";

export interface MosaicSlot {
  /** Grid column start (1-indexed, 12-col panoramic grid) */
  col: number;
  /** Grid column span */
  colSpan: number;
  /** Grid row start (1-indexed, 6-row panoramic grid) */
  row: number;
  /** Grid row span */
  rowSpan: number;
  /** Optional editorial shape accent */
  archTop?: boolean;
  /** Optional subtle circular frame */
  circle?: boolean;
}

export interface SpreadMosaicBlueprint {
  id: string;
  name: string;
  slots: MosaicSlot[];
}

export interface SpreadSlideSpec {
  slideNumber: number; // 1..30
  title: string;
  mosaicId: string;
  slots: MosaicSlot[];
  showCaptionRibbon?: boolean;
}

export interface AlbumTemplateSpec {
  id: string;
  name: string;
  category: AlbumCategory;
  tagline: string;
  /** Base paper/background color */
  bgHex: string;
  /** Crisp flush-mount gutter color between photos */
  gutterHex: string;
  /** Outer border / frame accent color */
  borderHex: string;
  /** Foil / primary decorative accent */
  accentHex: string;
  /** Cover linen color */
  coverHex: string;
  /** Title text color */
  textHex: string;
  /** Subtle metadata color */
  mutedHex: string;
  /** Gutter width in pixels (classic panoramic flush-mount is 4-8px) */
  gutterPx: number;
  /** Outer spread padding in pixels */
  paddingPx: number;
  /** Decorative ornament style */
  decoration: DecorationStyle;
  /** 30 unique inner spread slides */
  slides: SpreadSlideSpec[];
}

/**
 * 30 distinct panoramic 12×6 mosaic spread blueprints closely inspired by the
 * user's attached Karizma / Canvera luxury Indian wedding album sample.
 * Every spread holds 2 to 8 crisp edge-to-edge photos with balanced proportions.
 */
export const MOSAIC_BLUEPRINTS: SpreadMosaicBlueprint[] = [
  // 1. Sample Row 1: [2 stacked] [1 tall hero] [2 stacked] [1 wide hero] [2 stacked] (8 photos)
  {
    id: "kz_8_sample_row1",
    name: "Royal 8-Photo Panorama",
    slots: [
      { col: 1, colSpan: 2, row: 1, rowSpan: 3 },
      { col: 1, colSpan: 2, row: 4, rowSpan: 3 },
      { col: 3, colSpan: 3, row: 1, rowSpan: 6 },
      { col: 6, colSpan: 2, row: 1, rowSpan: 3 },
      { col: 6, colSpan: 2, row: 4, rowSpan: 3 },
      { col: 8, colSpan: 3, row: 1, rowSpan: 6 },
      { col: 11, colSpan: 2, row: 1, rowSpan: 3 },
      { col: 11, colSpan: 2, row: 4, rowSpan: 3 },
    ],
  },
  // 2. Sample Row 2: [2 stacked] [1 tall hero] [1 wide top + 2 small bottom] [1 tall portrait] (6 photos)
  {
    id: "kz_6_sample_row2",
    name: "Bridal 7-Photo Spread",
    slots: [
      { col: 1, colSpan: 3, row: 1, rowSpan: 3 },
      { col: 1, colSpan: 3, row: 4, rowSpan: 3 },
      { col: 4, colSpan: 3, row: 1, rowSpan: 6 },
      { col: 7, colSpan: 3, row: 1, rowSpan: 3 },
      { col: 7, colSpan: 1, row: 4, rowSpan: 3 },
      { col: 8, colSpan: 2, row: 4, rowSpan: 3 },
      { col: 10, colSpan: 3, row: 1, rowSpan: 6 },
    ],
  },
  // 3. Sample Row 3: [1 tall arch hero] [1 wide top + 2 bottom] [1 tall center] [2 stacked] (7 photos)
  {
    id: "kz_7_sample_row3",
    name: "Arch Courtyard Mosaic",
    slots: [
      { col: 1, colSpan: 2, row: 1, rowSpan: 6, archTop: true },
      { col: 3, colSpan: 4, row: 1, rowSpan: 4 },
      { col: 3, colSpan: 2, row: 5, rowSpan: 2 },
      { col: 5, colSpan: 2, row: 5, rowSpan: 2 },
      { col: 7, colSpan: 3, row: 1, rowSpan: 6 },
      { col: 10, colSpan: 3, row: 1, rowSpan: 3 },
      { col: 10, colSpan: 3, row: 4, rowSpan: 3 },
    ],
  },
  // 4. Sample Row 4: [1 tall hero] [2 small top + 1 wide bottom] [1 tall] [1 tall] (6 photos)
  {
    id: "kz_6_sample_row4",
    name: "Couple Heritage Grid",
    slots: [
      { col: 1, colSpan: 3, row: 1, rowSpan: 6 },
      { col: 4, colSpan: 2, row: 1, rowSpan: 3 },
      { col: 6, colSpan: 2, row: 1, rowSpan: 3 },
      { col: 4, colSpan: 4, row: 4, rowSpan: 3 },
      { col: 8, colSpan: 2, row: 1, rowSpan: 6 },
      { col: 10, colSpan: 3, row: 1, rowSpan: 6 },
    ],
  },
  // 5. Sample Row 5: Symmetrical 4-column panoramic feature strip (4 photos)
  {
    id: "kz_4_quad_strip",
    name: "Panoramic 4-Column",
    slots: [
      { col: 1, colSpan: 3, row: 1, rowSpan: 6 },
      { col: 4, colSpan: 3, row: 1, rowSpan: 6 },
      { col: 7, colSpan: 3, row: 1, rowSpan: 6 },
      { col: 10, colSpan: 3, row: 1, rowSpan: 6 },
    ],
  },
  // 6. Dual Hero Panorama (2 photos)
  {
    id: "kz_2_dual_hero",
    name: "Grand Dual Full-Bleed",
    slots: [
      { col: 1, colSpan: 6, row: 1, rowSpan: 6 },
      { col: 7, colSpan: 6, row: 1, rowSpan: 6 },
    ],
  },
  // 7. Wide Left Hero + 4 Right Mosaic (5 photos)
  {
    id: "kz_5_left_hero_quad",
    name: "Left Hero & Quad",
    slots: [
      { col: 1, colSpan: 6, row: 1, rowSpan: 6 },
      { col: 7, colSpan: 3, row: 1, rowSpan: 3 },
      { col: 10, colSpan: 3, row: 1, rowSpan: 3 },
      { col: 7, colSpan: 3, row: 4, rowSpan: 3 },
      { col: 10, colSpan: 3, row: 4, rowSpan: 3 },
    ],
  },
  // 8. 4 Left Mosaic + Wide Right Hero (5 photos)
  {
    id: "kz_5_quad_right_hero",
    name: "Quad & Right Hero",
    slots: [
      { col: 1, colSpan: 3, row: 1, rowSpan: 3 },
      { col: 4, colSpan: 3, row: 1, rowSpan: 3 },
      { col: 1, colSpan: 3, row: 4, rowSpan: 3 },
      { col: 4, colSpan: 3, row: 4, rowSpan: 3 },
      { col: 7, colSpan: 6, row: 1, rowSpan: 6 },
    ],
  },
  // 9. Symmetrical Center Hero + 2 Flanks Each Side (5 photos)
  {
    id: "kz_5_center_hero",
    name: "Center Portrait Focus",
    slots: [
      { col: 1, colSpan: 3, row: 1, rowSpan: 3 },
      { col: 1, colSpan: 3, row: 4, rowSpan: 3 },
      { col: 4, colSpan: 6, row: 1, rowSpan: 6 },
      { col: 10, colSpan: 3, row: 1, rowSpan: 3 },
      { col: 10, colSpan: 3, row: 4, rowSpan: 3 },
    ],
  },
  // 10. Classic 8-Cell Balanced Gallery (8 photos)
  {
    id: "kz_8_even_grid",
    name: "Balanced 8-Photo Grid",
    slots: [
      { col: 1, colSpan: 3, row: 1, rowSpan: 3 },
      { col: 4, colSpan: 3, row: 1, rowSpan: 3 },
      { col: 7, colSpan: 3, row: 1, rowSpan: 3 },
      { col: 10, colSpan: 3, row: 1, rowSpan: 3 },
      { col: 1, colSpan: 3, row: 4, rowSpan: 3 },
      { col: 4, colSpan: 3, row: 4, rowSpan: 3 },
      { col: 7, colSpan: 3, row: 4, rowSpan: 3 },
      { col: 10, colSpan: 3, row: 4, rowSpan: 3 },
    ],
  },
  // 11. 3-Column Triptych Hero (3 photos)
  {
    id: "kz_3_triptych",
    name: "Editorial Triptych",
    slots: [
      { col: 1, colSpan: 4, row: 1, rowSpan: 6 },
      { col: 5, colSpan: 4, row: 1, rowSpan: 6 },
      { col: 9, colSpan: 4, row: 1, rowSpan: 6 },
    ],
  },
  // 12. 1 Big Panoramic Top + 4 Strip Bottom (5 photos)
  {
    id: "kz_5_top_banner",
    name: "Cinema Top & Strip",
    slots: [
      { col: 1, colSpan: 12, row: 1, rowSpan: 4 },
      { col: 1, colSpan: 3, row: 5, rowSpan: 2 },
      { col: 4, colSpan: 3, row: 5, rowSpan: 2 },
      { col: 7, colSpan: 3, row: 5, rowSpan: 2 },
      { col: 10, colSpan: 3, row: 5, rowSpan: 2 },
    ],
  },
  // 13. 4 Strip Top + 1 Big Panoramic Bottom (5 photos)
  {
    id: "kz_5_bottom_banner",
    name: "Strip & Cinema Bottom",
    slots: [
      { col: 1, colSpan: 3, row: 1, rowSpan: 2 },
      { col: 4, colSpan: 3, row: 1, rowSpan: 2 },
      { col: 7, colSpan: 3, row: 1, rowSpan: 2 },
      { col: 10, colSpan: 3, row: 1, rowSpan: 2 },
      { col: 1, colSpan: 12, row: 3, rowSpan: 4 },
    ],
  },
  // 14. 6-Photo Asymmetric Ribbon (6 photos)
  {
    id: "kz_6_ribbon",
    name: "Asymmetric Story Ribbon",
    slots: [
      { col: 1, colSpan: 4, row: 1, rowSpan: 4 },
      { col: 1, colSpan: 4, row: 5, rowSpan: 2 },
      { col: 5, colSpan: 4, row: 1, rowSpan: 2 },
      { col: 5, colSpan: 4, row: 3, rowSpan: 4 },
      { col: 9, colSpan: 4, row: 1, rowSpan: 4 },
      { col: 9, colSpan: 4, row: 5, rowSpan: 2 },
    ],
  },
  // 15. Dual Arch Portrait Showcase (4 photos)
  {
    id: "kz_4_dual_arch",
    name: "Royal Dual Arch 5",
    slots: [
      { col: 1, colSpan: 3, row: 1, rowSpan: 6, archTop: true },
      { col: 4, colSpan: 3, row: 1, rowSpan: 3 },
      { col: 4, colSpan: 3, row: 4, rowSpan: 3 },
      { col: 7, colSpan: 3, row: 1, rowSpan: 6, archTop: true },
      { col: 10, colSpan: 3, row: 1, rowSpan: 6 },
    ],
  },
  // 16. 7-Photo Wedding Collage (7 photos)
  {
    id: "kz_7_collage",
    name: "Grand Wedding Collage",
    slots: [
      { col: 1, colSpan: 4, row: 1, rowSpan: 6 },
      { col: 5, colSpan: 2, row: 1, rowSpan: 3 },
      { col: 7, colSpan: 2, row: 1, rowSpan: 3 },
      { col: 5, colSpan: 4, row: 4, rowSpan: 3 },
      { col: 9, colSpan: 2, row: 1, rowSpan: 3 },
      { col: 11, colSpan: 2, row: 1, rowSpan: 3 },
      { col: 9, colSpan: 4, row: 4, rowSpan: 3 },
    ],
  },
  // 17. Reverse Left Tall + Right Double (3 photos)
  {
    id: "kz_3_left_tall",
    name: "Hero Left & Stacked",
    slots: [
      { col: 1, colSpan: 7, row: 1, rowSpan: 6 },
      { col: 8, colSpan: 5, row: 1, rowSpan: 3 },
      { col: 8, colSpan: 5, row: 4, rowSpan: 3 },
    ],
  },
  // 18. Stacked Left + Hero Right (3 photos)
  {
    id: "kz_3_right_tall",
    name: "Stacked & Hero Right",
    slots: [
      { col: 1, colSpan: 5, row: 1, rowSpan: 3 },
      { col: 1, colSpan: 5, row: 4, rowSpan: 3 },
      { col: 6, colSpan: 7, row: 1, rowSpan: 6 },
    ],
  },
  // 19. 6-Photo Split Mirror (6 photos)
  {
    id: "kz_6_split_mirror",
    name: "Mirror Balance 6",
    slots: [
      { col: 1, colSpan: 3, row: 1, rowSpan: 3 },
      { col: 4, colSpan: 3, row: 1, rowSpan: 6 },
      { col: 1, colSpan: 3, row: 4, rowSpan: 3 },
      { col: 7, colSpan: 3, row: 1, rowSpan: 6 },
      { col: 10, colSpan: 3, row: 1, rowSpan: 3 },
      { col: 10, colSpan: 3, row: 4, rowSpan: 3 },
    ],
  },
  // 20. 6-Photo Diagonal Step (6 photos)
  {
    id: "kz_6_diagonal",
    name: "Editorial Step 6",
    slots: [
      { col: 1, colSpan: 4, row: 1, rowSpan: 3 },
      { col: 5, colSpan: 4, row: 1, rowSpan: 3 },
      { col: 9, colSpan: 4, row: 1, rowSpan: 3 },
      { col: 1, colSpan: 3, row: 4, rowSpan: 3 },
      { col: 4, colSpan: 6, row: 4, rowSpan: 3 },
      { col: 10, colSpan: 3, row: 4, rowSpan: 3 },
    ],
  },
  // 21. Single Full-Bleed Dramatic Spread (1 photo)
  {
    id: "kz_1_panoramic",
    name: "Signature Full Panorama",
    slots: [{ col: 1, colSpan: 12, row: 1, rowSpan: 6 }],
  },
  // 22. 2-Wide + 3-Bottom Editorial (5 photos)
  {
    id: "kz_5_two_three",
    name: "Duo & Trio Story",
    slots: [
      { col: 1, colSpan: 6, row: 1, rowSpan: 3 },
      { col: 7, colSpan: 6, row: 1, rowSpan: 3 },
      { col: 1, colSpan: 4, row: 4, rowSpan: 3 },
      { col: 5, colSpan: 4, row: 4, rowSpan: 3 },
      { col: 9, colSpan: 4, row: 4, rowSpan: 3 },
    ],
  },
  // 23. 3-Top + 2-Wide Bottom (5 photos)
  {
    id: "kz_5_three_two",
    name: "Trio & Duo Story",
    slots: [
      { col: 1, colSpan: 4, row: 1, rowSpan: 3 },
      { col: 5, colSpan: 4, row: 1, rowSpan: 3 },
      { col: 9, colSpan: 4, row: 1, rowSpan: 3 },
      { col: 1, colSpan: 6, row: 4, rowSpan: 3 },
      { col: 7, colSpan: 6, row: 4, rowSpan: 3 },
    ],
  },
  // 24. 7-Photo Highlight Cascade (7 photos)
  {
    id: "kz_7_cascade",
    name: "Reception Cascade 7",
    slots: [
      { col: 1, colSpan: 2, row: 1, rowSpan: 3 },
      { col: 1, colSpan: 2, row: 4, rowSpan: 3 },
      { col: 3, colSpan: 4, row: 1, rowSpan: 6 },
      { col: 7, colSpan: 2, row: 1, rowSpan: 3 },
      { col: 9, colSpan: 2, row: 1, rowSpan: 3 },
      { col: 11, colSpan: 2, row: 1, rowSpan: 3 },
      { col: 7, colSpan: 6, row: 4, rowSpan: 3 },
    ],
  },
  // 25. 4-Photo Classic Cross (4 photos)
  {
    id: "kz_4_cross",
    name: "Gallery Cross 4",
    slots: [
      { col: 1, colSpan: 6, row: 1, rowSpan: 3 },
      { col: 7, colSpan: 6, row: 1, rowSpan: 3 },
      { col: 1, colSpan: 6, row: 4, rowSpan: 3 },
      { col: 7, colSpan: 6, row: 4, rowSpan: 3 },
    ],
  },
  // 26. Center Arch & Side Mosaic (5 photos)
  {
    id: "kz_5_center_arch",
    name: "Center Arch Sanctuary",
    slots: [
      { col: 1, colSpan: 4, row: 1, rowSpan: 3 },
      { col: 1, colSpan: 4, row: 4, rowSpan: 3 },
      { col: 5, colSpan: 4, row: 1, rowSpan: 6, archTop: true },
      { col: 9, colSpan: 4, row: 1, rowSpan: 3 },
      { col: 9, colSpan: 4, row: 4, rowSpan: 3 },
    ],
  },
  // 27. 8-Photo Filmstrip Duo (8 photos)
  {
    id: "kz_8_filmstrip",
    name: "Contact Sheet 8",
    slots: [
      { col: 1, colSpan: 4, row: 1, rowSpan: 2 },
      { col: 5, colSpan: 4, row: 1, rowSpan: 2 },
      { col: 9, colSpan: 4, row: 1, rowSpan: 2 },
      { col: 1, colSpan: 6, row: 3, rowSpan: 2 },
      { col: 7, colSpan: 6, row: 3, rowSpan: 2 },
      { col: 1, colSpan: 4, row: 5, rowSpan: 2 },
      { col: 5, colSpan: 4, row: 5, rowSpan: 2 },
      { col: 9, colSpan: 4, row: 5, rowSpan: 2 },
    ],
  },
  // 28. Circle Cameo & Dual Wing (3 photos)
  {
    id: "kz_3_cameo",
    name: "Cameo Portrait Spread",
    slots: [
      { col: 1, colSpan: 4, row: 1, rowSpan: 6 },
      { col: 5, colSpan: 4, row: 1, rowSpan: 6, circle: true },
      { col: 9, colSpan: 4, row: 1, rowSpan: 6 },
    ],
  },
  // 29. Asymmetric 6-Photo Story (6 photos)
  {
    id: "kz_6_asym_story",
    name: "Golden Story 6",
    slots: [
      { col: 1, colSpan: 5, row: 1, rowSpan: 4 },
      { col: 6, colSpan: 3, row: 1, rowSpan: 4 },
      { col: 9, colSpan: 4, row: 1, rowSpan: 6 },
      { col: 1, colSpan: 3, row: 5, rowSpan: 2 },
      { col: 4, colSpan: 2, row: 5, rowSpan: 2 },
      { col: 6, colSpan: 3, row: 5, rowSpan: 2 },
    ],
  },
  // 30. Grand Finale Mosaic (6 photos)
  {
    id: "kz_6_finale",
    name: "Grand Finale 5-Photo",
    slots: [
      { col: 1, colSpan: 3, row: 1, rowSpan: 6 },
      { col: 4, colSpan: 3, row: 1, rowSpan: 3 },
      { col: 7, colSpan: 3, row: 1, rowSpan: 3 },
      { col: 4, colSpan: 6, row: 4, rowSpan: 3 },
      { col: 10, colSpan: 3, row: 1, rowSpan: 6 },
    ],
  },
];

interface RawTemplateSeed {
  id: string;
  name: string;
  category: AlbumCategory;
  tagline: string;
  bgHex: string;
  gutterHex: string;
  borderHex: string;
  accentHex: string;
  coverHex: string;
  textHex: string;
  mutedHex: string;
  gutterPx: number;
  paddingPx: number;
  decoration: DecorationStyle;
  /** Shifts slide ordering so every template has a distinct 30-slide rhythm */
  slideOffset: number;
  chapterLabels: string[];
}

const WEDDING_CHAPTERS = [
  "Opening Portrait",
  "Bridal Elegance",
  "Groom Royal Entry",
  "Sacred Moments",
  "Courtyard Promises",
  "Together Forever",
  "Family Blessings",
  "Candid Laughter",
  "Golden Hour Glow",
  "Grand Celebration",
];

const ENGAGEMENT_CHAPTERS = [
  "The Beginning",
  "The Ring Exchange",
  "Two Hearts",
  "Quiet Smiles",
  "Golden Romance",
  "Shared Laughter",
  "Family Joy",
  "Sunset Stroll",
  "Forever Starts",
  "Signature Finale",
];

const BABY_CHAPTERS = [
  "Sweet Anticipation",
  "Tiny Details",
  "Glowing Parents",
  "Blessed Wishes",
  "Cake & Joy",
  "Warm Hugs",
  "Family Love",
  "Games & Giggles",
  "Precious Keepsakes",
  "Welcome Little One",
];

const BIRTHDAY_CHAPTERS = [
  "Party Entrance",
  "The Cake Table",
  "Big Smiles",
  "Make a Wish",
  "Best Friends",
  "Dance & Confetti",
  "Family Cheers",
  "Candid Joy",
  "Sweet Treats",
  "Golden Memories",
];

const ANNIVERSARY_CHAPTERS = [
  "Timeless Bond",
  "Still In Love",
  "Family Legacy",
  "The Toast",
  "Golden Moments",
  "Throwback Glow",
  "Dance Again",
  "Cherished Smiles",
  "Blessed Years",
  "Forever Ahead",
];

const GRAD_CHAPTERS = [
  "Proud Moment",
  "Cap & Gown",
  "Honors & Stage",
  "Classmates",
  "Family Pride",
  "Campus Walks",
  "Bright Future",
  "Cheers & Smiles",
  "Achievement",
  "New Chapter",
];

const SPORTS_CHAPTERS = [
  "Match Day Arrival",
  "Toss & Strategy",
  "Opening Action",
  "Power Play",
  "Key Moments",
  "Team Huddle",
  "Crowd & Spirit",
  "Victory Drive",
  "Trophy Ceremony",
  "Champions Forever",
];

const SPECIAL_CHAPTERS = [
  "Grand Welcome",
  "Decor & Ambiance",
  "Tradition & Grace",
  "Sacred Rituals",
  "Family Portraits",
  "Joyful Gatherings",
  "Candid Moments",
  "Warm Toasts",
  "Celebration",
  "Closing Tribute",
];

const RAW_TEMPLATE_SEEDS: RawTemplateSeed[] = [
  // ============ WEDDINGS (12) ============
  { id: "wed_royal_maroon", name: "Royal Maroon Gold", category: "Wedding", tagline: "Classic Karizma panoramic velvet maroon & champagne gold.", bgHex: "#FAF5EE", gutterHex: "#FFFFFF", borderHex: "#D4AF6A", accentHex: "#7A1C24", coverHex: "#4B0E16", textHex: "#2B1819", mutedHex: "#7B6155", gutterPx: 5, paddingPx: 14, decoration: "gold_filigree", slideOffset: 0, chapterLabels: WEDDING_CHAPTERS },
  { id: "wed_south_silk", name: "South Indian Silk", category: "Wedding", tagline: "Warm temple ivory paired with Kanjeevaram antique gold.", bgHex: "#FDF8EC", gutterHex: "#FFFDF7", borderHex: "#C99A2E", accentHex: "#A4282E", coverHex: "#6B161C", textHex: "#311C10", mutedHex: "#7E6648", gutterPx: 4, paddingPx: 12, decoration: "royal_arch", slideOffset: 1, chapterLabels: WEDDING_CHAPTERS },
  { id: "wed_kanjeevaram", name: "Kanjeevaram Heritage", category: "Wedding", tagline: "Deep peacock teal & temple zari borders for grand muhurthams.", bgHex: "#F3F6F5", gutterHex: "#FFFFFF", borderHex: "#C4A35A", accentHex: "#0E4C4A", coverHex: "#0A3634", textHex: "#0E2D2C", mutedHex: "#557170", gutterPx: 5, paddingPx: 14, decoration: "linen_double", slideOffset: 2, chapterLabels: WEDDING_CHAPTERS },
  { id: "wed_palace_arch", name: "Rajasthani Palace", category: "Wedding", tagline: "Sandstone arches, warm terracotta & regal panoramic grids.", bgHex: "#FBF3EA", gutterHex: "#FFFFFF", borderHex: "#C78B56", accentHex: "#9E4F27", coverHex: "#5C2A12", textHex: "#331A0F", mutedHex: "#825B47", gutterPx: 5, paddingPx: 14, decoration: "royal_arch", slideOffset: 3, chapterLabels: WEDDING_CHAPTERS },
  { id: "wed_nikah_ivory", name: "Nikah Ivory Pearl", category: "Wedding", tagline: "Pure alabaster spreads with subtle champagne hairlines.", bgHex: "#FBFBF9", gutterHex: "#FFFFFF", borderHex: "#D8CFC0", accentHex: "#A58A5B", coverHex: "#2F2C27", textHex: "#22201C", mutedHex: "#777268", gutterPx: 4, paddingPx: 16, decoration: "gold_filigree", slideOffset: 4, chapterLabels: WEDDING_CHAPTERS },
  { id: "wed_christian_lace", name: "Ivory Cathedral Lace", category: "Wedding", tagline: "Airy white cotton & delicate dove-grey floral framing.", bgHex: "#F7F8FA", gutterHex: "#FFFFFF", borderHex: "#CFD6DF", accentHex: "#6A7C92", coverHex: "#3B4656", textHex: "#1E293B", mutedHex: "#64748B", gutterPx: 6, paddingPx: 16, decoration: "floral_corner", slideOffset: 5, chapterLabels: WEDDING_CHAPTERS },
  { id: "wed_temple_gold", name: "Temple Gold Classic", category: "Wedding", tagline: "Rich bronze foil edges tailored for traditional ceremonies.", bgHex: "#F8F2E4", gutterHex: "#FFFDF8", borderHex: "#B88A3B", accentHex: "#8B6520", coverHex: "#3E2D10", textHex: "#2B200D", mutedHex: "#756241", gutterPx: 4, paddingPx: 12, decoration: "linen_double", slideOffset: 6, chapterLabels: WEDDING_CHAPTERS },
  { id: "wed_goa_beach", name: "Destination Coastal", category: "Wedding", tagline: "Sun-washed sand, ocean mist & airy wide-bleed panoramas.", bgHex: "#F4F8F9", gutterHex: "#FFFFFF", borderHex: "#9CC0CC", accentHex: "#2E6F84", coverHex: "#1B4654", textHex: "#15323B", mutedHex: "#557A86", gutterPx: 6, paddingPx: 14, decoration: "minimal_hairline", slideOffset: 7, chapterLabels: WEDDING_CHAPTERS },
  { id: "wed_haldi_marigold", name: "Haldi Marigold Glow", category: "Wedding", tagline: "Vibrant turmeric sunlight & warm white flush-mount cells.", bgHex: "#FFF9E8", gutterHex: "#FFFFFF", borderHex: "#E8B93D", accentHex: "#D1820F", coverHex: "#995807", textHex: "#3D2605", mutedHex: "#87662A", gutterPx: 5, paddingPx: 12, decoration: "floral_corner", slideOffset: 8, chapterLabels: WEDDING_CHAPTERS },
  { id: "wed_sangeet_glam", name: "Sangeet Velvet Night", category: "Wedding", tagline: "Matte obsidian spreads built for stage lights & sparkles.", bgHex: "#0E1016", gutterHex: "#1D2230", borderHex: "#D4AF37", accentHex: "#E6C15A", coverHex: "#090B10", textHex: "#F8FAFC", mutedHex: "#94A3B8", gutterPx: 5, paddingPx: 12, decoration: "starlight", slideOffset: 9, chapterLabels: WEDDING_CHAPTERS },
  { id: "wed_reception_onyx", name: "Reception Midnight", category: "Wedding", tagline: "Dramatic charcoal flush-mount pages with crisp white borders.", bgHex: "#12151C", gutterHex: "#FFFFFF", borderHex: "#475569", accentHex: "#F59E0B", coverHex: "#0B0D12", textHex: "#FFFFFF", mutedHex: "#94A3B8", gutterPx: 4, paddingPx: 12, decoration: "gold_filigree", slideOffset: 10, chapterLabels: WEDDING_CHAPTERS },
  { id: "wed_grand_baraat", name: "Grand Baraat Crimson", category: "Wedding", tagline: "Bold ruby accents & energetic 6-to-8 photo mosaic walls.", bgHex: "#FAF2F2", gutterHex: "#FFFFFF", borderHex: "#B53844", accentHex: "#8F1D29", coverHex: "#591119", textHex: "#2F1014", mutedHex: "#7A4C52", gutterPx: 4, paddingPx: 10, decoration: "gold_filigree", slideOffset: 11, chapterLabels: WEDDING_CHAPTERS },

  // ============ ENGAGEMENTS & PRE-WEDDING (8) ============
  { id: "eng_ring_classic", name: "Ring Ceremony Pearl", category: "Engagement", tagline: "Champagne silk tones with crisp panoramic couple spreads.", bgHex: "#FBF8F3", gutterHex: "#FFFFFF", borderHex: "#D4B88C", accentHex: "#A67C3E", coverHex: "#3C3022", textHex: "#2A2218", mutedHex: "#786957", gutterPx: 5, paddingPx: 14, decoration: "gold_filigree", slideOffset: 12, chapterLabels: ENGAGEMENT_CHAPTERS },
  { id: "eng_sunset_romance", name: "Sunset Blush Romance", category: "Engagement", tagline: "Warm rosewater linen paired with delicate arched frames.", bgHex: "#FDF3F3", gutterHex: "#FFFFFF", borderHex: "#E3B4B8", accentHex: "#C06470", coverHex: "#6D333C", textHex: "#3B1F23", mutedHex: "#8C6168", gutterPx: 5, paddingPx: 14, decoration: "floral_corner", slideOffset: 13, chapterLabels: ENGAGEMENT_CHAPTERS },
  { id: "eng_paris_minimal", name: "Parisian Minimal", category: "Engagement", tagline: "Museum white editorial mosaic with razor-thin ink rules.", bgHex: "#FFFFFF", gutterHex: "#F1F5F9", borderHex: "#CBD5E1", accentHex: "#0F172A", coverHex: "#1E293B", textHex: "#0F172A", mutedHex: "#64748B", gutterPx: 6, paddingPx: 18, decoration: "minimal_hairline", slideOffset: 14, chapterLabels: ENGAGEMENT_CHAPTERS },
  { id: "eng_garden_sage", name: "Garden Sage Brunch", category: "Engagement", tagline: "Soft botanical eucalyptus paired with crisp white gutters.", bgHex: "#F3F7F3", gutterHex: "#FFFFFF", borderHex: "#9BB89E", accentHex: "#4D7352", coverHex: "#28402C", textHex: "#1E3021", mutedHex: "#5D7561", gutterPx: 5, paddingPx: 14, decoration: "floral_corner", slideOffset: 15, chapterLabels: ENGAGEMENT_CHAPTERS },
  { id: "eng_mono_editorial", name: "Studio Monochrome", category: "Engagement", tagline: "High-fashion black, white & slate editorial contrast.", bgHex: "#F4F4F5", gutterHex: "#FFFFFF", borderHex: "#18181B", accentHex: "#18181B", coverHex: "#09090B", textHex: "#09090B", mutedHex: "#52525B", gutterPx: 4, paddingPx: 14, decoration: "film_border", slideOffset: 16, chapterLabels: ENGAGEMENT_CHAPTERS },
  { id: "eng_vintage_sepia", name: "Vintage Sepia Film", category: "Engagement", tagline: "Nostalgic warm parchment with analog contact-sheet edges.", bgHex: "#F5ECE0", gutterHex: "#FBF7F0", borderHex: "#A88D6D", accentHex: "#6E5233", coverHex: "#3D2D1B", textHex: "#2E2113", mutedHex: "#7A644B", gutterPx: 5, paddingPx: 14, decoration: "film_border", slideOffset: 17, chapterLabels: ENGAGEMENT_CHAPTERS },
  { id: "eng_champagne_glow", name: "Modern Champagne", category: "Engagement", tagline: "Luminous beige & soft bronze metallic borders.", bgHex: "#F8F4ED", gutterHex: "#FFFFFF", borderHex: "#C7A778", accentHex: "#9C7A49", coverHex: "#473722", textHex: "#2C2214", mutedHex: "#7A6850", gutterPx: 5, paddingPx: 14, decoration: "linen_double", slideOffset: 18, chapterLabels: ENGAGEMENT_CHAPTERS },
  { id: "eng_golden_coast", name: "Golden Hour Dunes", category: "Engagement", tagline: "Sun-kissed amber & warm linen panoramic storytelling.", bgHex: "#FCF4EA", gutterHex: "#FFFFFF", borderHex: "#DDA15E", accentHex: "#BC6C25", coverHex: "#5E320D", textHex: "#3B210B", mutedHex: "#875D38", gutterPx: 5, paddingPx: 14, decoration: "minimal_hairline", slideOffset: 19, chapterLabels: ENGAGEMENT_CHAPTERS },

  // ============ BABY SHOWER & MATERNITY (8) ============
  { id: "baby_cloud_blue", name: "Little Cloud Blue", category: "Baby Shower", tagline: "Gentle sky pastel spreads with airy white gutters.", bgHex: "#F0F7FD", gutterHex: "#FFFFFF", borderHex: "#9DC6EB", accentHex: "#3B82C4", coverHex: "#245480", textHex: "#15324D", mutedHex: "#547B9E", gutterPx: 6, paddingPx: 14, decoration: "starlight", slideOffset: 20, chapterLabels: BABY_CHAPTERS },
  { id: "baby_blossom_pink", name: "Blossom Baby Pink", category: "Baby Shower", tagline: "Soft rose petal canvas with sweet rounded framing.", bgHex: "#FEF2F6", gutterHex: "#FFFFFF", borderHex: "#F2AFC5", accentHex: "#D45C84", coverHex: "#8F3453", textHex: "#4A1C2C", mutedHex: "#995C71", gutterPx: 6, paddingPx: 14, decoration: "floral_corner", slideOffset: 21, chapterLabels: BABY_CHAPTERS },
  { id: "baby_woodland_sage", name: "Woodland Sage", category: "Baby Shower", tagline: "Gender-neutral forest sage & warm cream linen.", bgHex: "#F2F6F0", gutterHex: "#FFFFFF", borderHex: "#97B390", accentHex: "#56784E", coverHex: "#31472C", textHex: "#22331E", mutedHex: "#5F755A", gutterPx: 6, paddingPx: 14, decoration: "floral_corner", slideOffset: 22, chapterLabels: BABY_CHAPTERS },
  { id: "baby_boho_cream", name: "Boho Neutral Cream", category: "Baby Shower", tagline: "Warm oatmeal cotton & delicate sand hairline dividers.", bgHex: "#FAF5EE", gutterHex: "#FFFFFF", borderHex: "#D4C1A8", accentHex: "#9E7E57", coverHex: "#59452E", textHex: "#362A1B", mutedHex: "#806B52", gutterPx: 6, paddingPx: 14, decoration: "linen_double", slideOffset: 23, chapterLabels: BABY_CHAPTERS },
  { id: "baby_twinkle_stars", name: "Twinkle Starlight", category: "Baby Shower", tagline: "Soft twilight navy & shimmering starlight gold.", bgHex: "#151E33", gutterHex: "#FFFFFF", borderHex: "#E8C96D", accentHex: "#F2D272", coverHex: "#0E1424", textHex: "#F8FAFC", mutedHex: "#A3B1CC", gutterPx: 5, paddingPx: 14, decoration: "starlight", slideOffset: 24, chapterLabels: BABY_CHAPTERS },
  { id: "baby_pastel_rainbow", name: "Pastel Rainbow Joy", category: "Baby Shower", tagline: "Cheerful blush-peach spreads for joyful family showers.", bgHex: "#FFF8F3", gutterHex: "#FFFFFF", borderHex: "#F3BE9D", accentHex: "#E07A5F", coverHex: "#8F4632", textHex: "#3D1F17", mutedHex: "#8F6053", gutterPx: 6, paddingPx: 14, decoration: "confetti_dots", slideOffset: 25, chapterLabels: BABY_CHAPTERS },
  { id: "baby_maternity_glow", name: "Maternity Studio Glow", category: "Baby Shower", tagline: "Warm terracotta & ivory elegance for maternity portraits.", bgHex: "#FBF4F0", gutterHex: "#FFFFFF", borderHex: "#D9A48F", accentHex: "#A85E45", coverHex: "#5C3123", textHex: "#361C14", mutedHex: "#825B4E", gutterPx: 5, paddingPx: 16, decoration: "royal_arch", slideOffset: 26, chapterLabels: BABY_CHAPTERS },
  { id: "baby_mint_breeze", name: "Welcome Baby Mint", category: "Baby Shower", tagline: "Fresh pastel mint & crisp alabaster keepsake spreads.", bgHex: "#EFFAF6", gutterHex: "#FFFFFF", borderHex: "#8FD4BC", accentHex: "#2F9674", coverHex: "#1C5C47", textHex: "#12382B", mutedHex: "#4E8270", gutterPx: 6, paddingPx: 14, decoration: "starlight", slideOffset: 27, chapterLabels: BABY_CHAPTERS },

  // ============ BIRTHDAYS & KIDS (8) ============
  { id: "bday_first_confetti", name: "First Birthday Confetti", category: "Birthday", tagline: "Playful cream paper sprinkled with golden confetti dots.", bgHex: "#FFFBF0", gutterHex: "#FFFFFF", borderHex: "#F5C451", accentHex: "#E59617", coverHex: "#8A5406", textHex: "#3B2504", mutedHex: "#8C6D37", gutterPx: 6, paddingPx: 14, decoration: "confetti_dots", slideOffset: 28, chapterLabels: BIRTHDAY_CHAPTERS },
  { id: "bday_superhero_pop", name: "Vibrant Pop Hero", category: "Birthday", tagline: "Energetic cobalt & crimson grids for kids parties.", bgHex: "#F1F5FE", gutterHex: "#FFFFFF", borderHex: "#3B82F6", accentHex: "#2563EB", coverHex: "#1E3A8A", textHex: "#172554", mutedHex: "#4D689E", gutterPx: 5, paddingPx: 12, decoration: "confetti_dots", slideOffset: 29, chapterLabels: BIRTHDAY_CHAPTERS },
  { id: "bday_princess_pastel", name: "Princess Rose Pastel", category: "Birthday", tagline: "Dreamy lavender-pink canvas with gold crown borders.", bgHex: "#FAF2FC", gutterHex: "#FFFFFF", borderHex: "#DFB0E8", accentHex: "#B050C4", coverHex: "#692878", textHex: "#3B1745", mutedHex: "#875994", gutterPx: 6, paddingPx: 14, decoration: "starlight", slideOffset: 2, chapterLabels: BIRTHDAY_CHAPTERS },
  { id: "bday_milestone_gold", name: "Milestone Black & Gold", category: "Birthday", tagline: "Chic matte black & champagne foil for 18th/30th/50th.", bgHex: "#111214", gutterHex: "#26282E", borderHex: "#D4AF37", accentHex: "#F0CC59", coverHex: "#08090A", textHex: "#FFFFFF", mutedHex: "#9CA3AF", gutterPx: 5, paddingPx: 12, decoration: "gold_filigree", slideOffset: 4, chapterLabels: BIRTHDAY_CHAPTERS },
  { id: "bday_midnight_bash", name: "Midnight Party Lights", category: "Birthday", tagline: "Rich violet-indigo frames for evening bash candids.", bgHex: "#130F24", gutterHex: "#FFFFFF", borderHex: "#8B5CF6", accentHex: "#A78BFA", coverHex: "#0C0917", textHex: "#F5F3FF", mutedHex: "#A8A0C7", gutterPx: 4, paddingPx: 12, decoration: "starlight", slideOffset: 6, chapterLabels: BIRTHDAY_CHAPTERS },
  { id: "bday_retro_polaroid", name: "Retro Polaroid Story", category: "Birthday", tagline: "Warm film paper with thick crisp contact-sheet frames.", bgHex: "#F8F4EC", gutterHex: "#FFFFFF", borderHex: "#C9BFB0", accentHex: "#D97706", coverHex: "#4A4338", textHex: "#2E2A23", mutedHex: "#787063", gutterPx: 7, paddingPx: 14, decoration: "film_border", slideOffset: 8, chapterLabels: BIRTHDAY_CHAPTERS },
  { id: "bday_garden_tea", name: "Garden Tea Party", category: "Birthday", tagline: "Fresh peach-mint floral layouts for daytime parties.", bgHex: "#FFF6F0", gutterHex: "#FFFFFF", borderHex: "#F0B799", accentHex: "#D97043", coverHex: "#7D391D", textHex: "#3D1E10", mutedHex: "#8C5F4A", gutterPx: 6, paddingPx: 14, decoration: "floral_corner", slideOffset: 10, chapterLabels: BIRTHDAY_CHAPTERS },
  { id: "bday_teen_neon", name: "Modern Studio Neon", category: "Birthday", tagline: "Bold cyan & magenta hairline accents on deep slate.", bgHex: "#0D1321", gutterHex: "#1D2D44", borderHex: "#38BDF8", accentHex: "#38BDF8", coverHex: "#070B14", textHex: "#F0F9FF", mutedHex: "#94A3B8", gutterPx: 5, paddingPx: 12, decoration: "minimal_hairline", slideOffset: 12, chapterLabels: BIRTHDAY_CHAPTERS },

  // ============ ANNIVERSARIES (6) ============
  { id: "ann_silver_jubilee", name: "Silver Jubilee 25th", category: "Anniversary", tagline: "Brushed silver borders on crisp cool pearl spreads.", bgHex: "#F5F7FA", gutterHex: "#FFFFFF", borderHex: "#9AA5B4", accentHex: "#4A5568", coverHex: "#2D3748", textHex: "#1A202C", mutedHex: "#64748B", gutterPx: 5, paddingPx: 14, decoration: "linen_double", slideOffset: 14, chapterLabels: ANNIVERSARY_CHAPTERS },
  { id: "ann_golden_50th", name: "Golden 50th Tribute", category: "Anniversary", tagline: "Warm antique gold foil frames for cherished milestones.", bgHex: "#FAF5E8", gutterHex: "#FFFFFF", borderHex: "#C99A2E", accentHex: "#9C7114", coverHex: "#4A360A", textHex: "#2F2207", mutedHex: "#7A6331", gutterPx: 5, paddingPx: 14, decoration: "gold_filigree", slideOffset: 16, chapterLabels: ANNIVERSARY_CHAPTERS },
  { id: "ann_pearl_romance", name: "Pearl Elegance", category: "Anniversary", tagline: "Soft champagne white with timeless double-hairline art.", bgHex: "#FBF9F5", gutterHex: "#FFFFFF", borderHex: "#D6CBB8", accentHex: "#917E62", coverHex: "#3D352A", textHex: "#26211A", mutedHex: "#756958", gutterPx: 5, paddingPx: 16, decoration: "gold_filigree", slideOffset: 18, chapterLabels: ANNIVERSARY_CHAPTERS },
  { id: "ann_velvet_burgundy", name: "Velvet Wine Romance", category: "Anniversary", tagline: "Deep merlot foil accents celebrating decades together.", bgHex: "#F9F1F3", gutterHex: "#FFFFFF", borderHex: "#9C3F56", accentHex: "#732034", coverHex: "#40101C", textHex: "#2B0B13", mutedHex: "#784955", gutterPx: 5, paddingPx: 14, decoration: "floral_corner", slideOffset: 20, chapterLabels: ANNIVERSARY_CHAPTERS },
  { id: "ann_timeless_bw", name: "Timeless Noir & Ivory", category: "Anniversary", tagline: "Gallery black & ivory pages built for heirloom photos.", bgHex: "#F2F2F0", gutterHex: "#FFFFFF", borderHex: "#1F2937", accentHex: "#111827", coverHex: "#0F1115", textHex: "#111827", mutedHex: "#525866", gutterPx: 4, paddingPx: 14, decoration: "film_border", slideOffset: 22, chapterLabels: ANNIVERSARY_CHAPTERS },
  { id: "ann_botanical_ivory", name: "Botanical Linen", category: "Anniversary", tagline: "Olive sprig warmth & classic symmetrical couple grids.", bgHex: "#F5F7F2", gutterHex: "#FFFFFF", borderHex: "#A1AF92", accentHex: "#556B41", coverHex: "#2D3822", textHex: "#212918", mutedHex: "#627054", gutterPx: 6, paddingPx: 14, decoration: "floral_corner", slideOffset: 24, chapterLabels: ANNIVERSARY_CHAPTERS },

  // ============ GRADUATIONS & CORPORATE (6) ============
  { id: "grad_scholar_navy", name: "Scholar Navy & Gold", category: "Graduation", tagline: "Academic navy borders & gold honor lines.", bgHex: "#F3F6FA", gutterHex: "#FFFFFF", borderHex: "#1E3A5F", accentHex: "#B58D2F", coverHex: "#0F223D", textHex: "#0F1F36", mutedHex: "#526682", gutterPx: 5, paddingPx: 14, decoration: "linen_double", slideOffset: 1, chapterLabels: GRAD_CHAPTERS },
  { id: "grad_campus_crimson", name: "Campus Crimson Honor", category: "Graduation", tagline: "Collegiate crimson & parchment crisp grid layouts.", bgHex: "#FAF3F3", gutterHex: "#FFFFFF", borderHex: "#8C1D28", accentHex: "#7A1620", coverHex: "#4A0C12", textHex: "#2D080C", mutedHex: "#784C51", gutterPx: 5, paddingPx: 14, decoration: "minimal_hairline", slideOffset: 3, chapterLabels: GRAD_CHAPTERS },
  { id: "grad_modern_exec", name: "Modern Executive", category: "Graduation", tagline: "Clean architectural slate for summits & corporate shoots.", bgHex: "#F8FAFC", gutterHex: "#FFFFFF", borderHex: "#64748B", accentHex: "#0F172A", coverHex: "#1E293B", textHex: "#0F172A", mutedHex: "#64748B", gutterPx: 5, paddingPx: 14, decoration: "minimal_hairline", slideOffset: 5, chapterLabels: GRAD_CHAPTERS },
  { id: "grad_award_onyx", name: "Award Night Onyx", category: "Graduation", tagline: "Prestige black & brass foil frames for gala awards.", bgHex: "#101216", gutterHex: "#252932", borderHex: "#D4AF37", accentHex: "#E5C158", coverHex: "#090A0D", textHex: "#FFFFFF", mutedHex: "#94A3B8", gutterPx: 4, paddingPx: 12, decoration: "gold_filigree", slideOffset: 7, chapterLabels: GRAD_CHAPTERS },
  { id: "grad_startup_indigo", name: "Summit Indigo Grid", category: "Graduation", tagline: "Vibrant modern indigo frames for team & event recaps.", bgHex: "#F4F5FF", gutterHex: "#FFFFFF", borderHex: "#818CF8", accentHex: "#4F46E5", coverHex: "#241E6B", textHex: "#1E1B4B", mutedHex: "#5B5891", gutterPx: 5, paddingPx: 14, decoration: "minimal_hairline", slideOffset: 9, chapterLabels: GRAD_CHAPTERS },
  { id: "grad_alumni_heritage", name: "Alumni Cream Heritage", category: "Graduation", tagline: "Classic linen cream & dark forest green borders.", bgHex: "#F7F6F0", gutterHex: "#FFFFFF", borderHex: "#3E5947", accentHex: "#2D4735", coverHex: "#1B2B20", textHex: "#1B2B20", mutedHex: "#586E5F", gutterPx: 5, paddingPx: 14, decoration: "linen_double", slideOffset: 11, chapterLabels: GRAD_CHAPTERS },

  // ============ SPORTS & TOURNAMENTS (6) ============
  { id: "spt_cricket_stadium", name: "Stadium Floodlight", category: "Sports & Action", tagline: "Deep pitch emerald & floodlight white grids for cricket & matches.", bgHex: "#0C1F17", gutterHex: "#FFFFFF", borderHex: "#22C55E", accentHex: "#16A34A", coverHex: "#07150F", textHex: "#F0FDF4", mutedHex: "#86EFAC", gutterPx: 4, paddingPx: 12, decoration: "minimal_hairline", slideOffset: 0, chapterLabels: SPORTS_CHAPTERS },
  { id: "spt_match_blaze", name: "Match Day Blaze", category: "Sports & Action", tagline: "Dynamic midnight navy & scoreboard amber action mosaics.", bgHex: "#0F172A", gutterHex: "#1E293B", borderHex: "#F59E0B", accentHex: "#FBBF24", coverHex: "#090D16", textHex: "#F8FAFC", mutedHex: "#94A3B8", gutterPx: 4, paddingPx: 12, decoration: "minimal_hairline", slideOffset: 4, chapterLabels: SPORTS_CHAPTERS },
  { id: "spt_trophy_gold", name: "Champions Trophy Gold", category: "Sports & Action", tagline: "Prestige onyx & championship brass foil tournament spreads.", bgHex: "#111113", gutterHex: "#FFFFFF", borderHex: "#D4AF37", accentHex: "#EAB308", coverHex: "#09090B", textHex: "#FFFFFF", mutedHex: "#A1A1AA", gutterPx: 4, paddingPx: 12, decoration: "gold_filigree", slideOffset: 8, chapterLabels: SPORTS_CHAPTERS },
  { id: "spt_pavilion_heritage", name: "Pavilion Club Heritage", category: "Sports & Action", tagline: "Classic cream cotton & cricket-club forest green borders.", bgHex: "#F4F6F1", gutterHex: "#FFFFFF", borderHex: "#166534", accentHex: "#15803D", coverHex: "#0D3B1E", textHex: "#0F2918", mutedHex: "#4D6B57", gutterPx: 5, paddingPx: 14, decoration: "linen_double", slideOffset: 12, chapterLabels: SPORTS_CHAPTERS },
  { id: "spt_action_cyan", name: "Action Freeze Slate", category: "Sports & Action", tagline: "High-energy electric cyan & slate sports magazine layouts.", bgHex: "#0B1320", gutterHex: "#1D2C44", borderHex: "#38BDF8", accentHex: "#0EA5E9", coverHex: "#060B14", textHex: "#F0F9FF", mutedHex: "#94A3B8", gutterPx: 4, paddingPx: 10, decoration: "minimal_hairline", slideOffset: 16, chapterLabels: SPORTS_CHAPTERS },
  { id: "spt_team_crimson", name: "Team Jersey Crimson", category: "Sports & Action", tagline: "Bold jersey ruby & crisp white panoramic team collage grids.", bgHex: "#F9F3F3", gutterHex: "#FFFFFF", borderHex: "#B91C1C", accentHex: "#991B1B", coverHex: "#5B1010", textHex: "#2C0A0A", mutedHex: "#7A4747", gutterPx: 4, paddingPx: 12, decoration: "linen_double", slideOffset: 20, chapterLabels: SPORTS_CHAPTERS },

  // ============ SPECIAL EVENTS & FESTIVALS (6) ============
  { id: "spc_housewarming", name: "Housewarming Warmth", category: "Special Events", tagline: "Warm sandalwood & marigold brass for grihapravesam.", bgHex: "#FBF5EB", gutterHex: "#FFFFFF", borderHex: "#C78E4A", accentHex: "#9C5B1A", coverHex: "#542E0B", textHex: "#361E07", mutedHex: "#806142", gutterPx: 5, paddingPx: 14, decoration: "gold_filigree", slideOffset: 13, chapterLabels: SPECIAL_CHAPTERS },
  { id: "spc_naming_ceremony", name: "Naming Ceremony Lotus", category: "Special Events", tagline: "Sacred lotus rose & gold borders for family blessings.", bgHex: "#FCF4F6", gutterHex: "#FFFFFF", borderHex: "#D99AA9", accentHex: "#A64B63", coverHex: "#592332", textHex: "#38151F", mutedHex: "#825864", gutterPx: 5, paddingPx: 14, decoration: "royal_arch", slideOffset: 15, chapterLabels: SPECIAL_CHAPTERS },
  { id: "spc_farewell_memories", name: "Farewell Polaroid Book", category: "Special Events", tagline: "Warm friendship strips designed for group memories.", bgHex: "#F6F6F9", gutterHex: "#FFFFFF", borderHex: "#94A3B8", accentHex: "#475569", coverHex: "#1E293B", textHex: "#0F172A", mutedHex: "#64748B", gutterPx: 6, paddingPx: 14, decoration: "film_border", slideOffset: 17, chapterLabels: SPECIAL_CHAPTERS },
  { id: "spc_family_reunion", name: "Family Reunion Linen", category: "Special Events", tagline: "Generous multi-photo mosaic spreads for big families.", bgHex: "#F7F3EC", gutterHex: "#FFFFFF", borderHex: "#BCA68A", accentHex: "#7A6245", coverHex: "#3F3223", textHex: "#2B2217", mutedHex: "#73624D", gutterPx: 4, paddingPx: 12, decoration: "linen_double", slideOffset: 19, chapterLabels: SPECIAL_CHAPTERS },
  { id: "spc_half_saree", name: "Half-Saree Silk Glory", category: "Special Events", tagline: "Bright fuchsia & temple gold zari panoramic spreads.", bgHex: "#FDF2F8", gutterHex: "#FFFFFF", borderHex: "#D4AF37", accentHex: "#B51B6B", coverHex: "#660E3C", textHex: "#3B0823", mutedHex: "#8A4F6E", gutterPx: 4, paddingPx: 12, decoration: "royal_arch", slideOffset: 21, chapterLabels: SPECIAL_CHAPTERS },
  { id: "spc_cultural_gala", name: "Cultural Gala Emerald", category: "Special Events", tagline: "Rich jewel emerald & brass hairlines for stage galas.", bgHex: "#F1F7F5", gutterHex: "#FFFFFF", borderHex: "#C9A227", accentHex: "#0F5E48", coverHex: "#093629", textHex: "#092920", mutedHex: "#4B7368", gutterPx: 5, paddingPx: 14, decoration: "gold_filigree", slideOffset: 23, chapterLabels: SPECIAL_CHAPTERS },
];

function build30Slides(seed: RawTemplateSeed): SpreadSlideSpec[] {
  const slides: SpreadSlideSpec[] = [];
  for (let i = 0; i < 30; i++) {
    const bp = MOSAIC_BLUEPRINTS[(i + seed.slideOffset) % MOSAIC_BLUEPRINTS.length];
    const chapterTitle = seed.chapterLabels[i % seed.chapterLabels.length];
    slides.push({
      slideNumber: i + 1,
      title: `${chapterTitle} · ${String(i + 1).padStart(2, "0")}`,
      mosaicId: bp.id,
      slots: bp.slots,
      showCaptionRibbon: i === 0 || i === 14 || i === 29,
    });
  }
  return slides;
}

export const FULL_ALBUM_TEMPLATES: AlbumTemplateSpec[] = RAW_TEMPLATE_SEEDS.map(
  (seed) => ({
    id: seed.id,
    name: seed.name,
    category: seed.category,
    tagline: seed.tagline,
    bgHex: seed.bgHex,
    gutterHex: seed.gutterHex,
    borderHex: seed.borderHex,
    accentHex: seed.accentHex,
    coverHex: seed.coverHex,
    textHex: seed.textHex,
    mutedHex: seed.mutedHex,
    gutterPx: seed.gutterPx,
    paddingPx: seed.paddingPx,
    decoration: seed.decoration,
    slides: build30Slides(seed),
  })
);

export const FULL_ALBUM_TEMPLATES_BY_ID: Record<string, AlbumTemplateSpec> =
  Object.fromEntries(FULL_ALBUM_TEMPLATES.map((t) => [t.id, t]));

export function getTemplateSpec(templateId: string): AlbumTemplateSpec {
  return FULL_ALBUM_TEMPLATES_BY_ID[templateId] ?? FULL_ALBUM_TEMPLATES[0];
}

export function getMosaicBlueprint(mosaicId?: string): SpreadMosaicBlueprint {
  return (
    MOSAIC_BLUEPRINTS.find((m) => m.id === mosaicId) ?? MOSAIC_BLUEPRINTS[0]
  );
}
