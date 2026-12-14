export type PosterCategory = "quote" | "lyric" | "quran";
export type PaletteId =
  | "calm_blue"
  | "joy_yellow"
  | "nostalgia_red"
  | "reverence_dark"
  | "olive_sage"
  | "sand_terracotta";
export type MotifId = "circle_horizon" | "bauhaus_arch" | "minimal_waves" | "geometric_frame";
export type FontFamilyId =
  | "Amiri"
  | "Noto Naskh Arabic"
  | "Cairo"
  | "Readex Pro"
  | "Playpen Sans Arabic";
export type AspectRatioId = "1:1" | "4:5" | "5:4";
export type LayoutStyleId =
  | "centered_classic"
  | "editorial_modern"
  | "framed_card"
  | "bold_editorial";
export type SurfaceStyleId =
  | "clean_matte"
  | "vintage_notebook"
  | "graph_paper"
  | "dotted_journal"
  | "architectural_grid"
  | "radial_halo"
  | "sunset_wash"
  | "archival_parchment"
  | "horizon_stripes"
  | "islamic_lattice";
export type VisualEffectId = "none" | "film_grain" | "vintage_noise" | "gold_leaf";

export type AiIllustrationColorRole = "primary" | "secondary" | "text";
export type AiIllustrationPlacement = "top_corner" | "bottom_corner" | "top_and_bottom";

export interface AiIllustrationPath {
  d: string;
  colorRole: AiIllustrationColorRole;
  strokeWidth: number;
  opacity: number;
  filled: boolean;
}

export interface AiIllustrationSpec {
  titleAr: string;
  placement: AiIllustrationPlacement;
  paths: AiIllustrationPath[];
}

export interface ColorPalette {
  id: PaletteId;
  nameAr: string;
  subtitleAr: string;
  background: string;
  text: string;
  primaryAccent: string;
  secondaryAccent: string;
  isDark: boolean;
}

export const COLOR_PALETTES: Record<PaletteId, ColorPalette> = {
  calm_blue: {
    id: "calm_blue",
    nameAr: "سكينة زرقاء",
    subtitleAr: "ورق دافئ وأزرق عميق",
    background: "#FAF8F5",
    text: "#111827",
    primaryAccent: "#1D4ED8",
    secondaryAccent: "#DBEAFE",
    isDark: false,
  },
  joy_yellow: {
    id: "joy_yellow",
    nameAr: "إشراق ذهبي",
    subtitleAr: "عاجي وأصفر مشرق",
    background: "#FFFDF7",
    text: "#18181B",
    primaryAccent: "#EAB308",
    secondaryAccent: "#DC2626",
    isDark: false,
  },
  nostalgia_red: {
    id: "nostalgia_red",
    nameAr: "حنين قرمزي",
    subtitleAr: "كريمي عتيق وأحمر داكن",
    background: "#F4EFE6",
    text: "#1C1917",
    primaryAccent: "#B91C1C",
    secondaryAccent: "#1E3A8A",
    isDark: false,
  },
  reverence_dark: {
    id: "reverence_dark",
    nameAr: "وقار ليلي",
    subtitleAr: "فحمي عميق وذهب هادئ",
    background: "#141619",
    text: "#F9FAFB",
    primaryAccent: "#CA8A04",
    secondaryAccent: "#2563EB",
    isDark: true,
  },
  olive_sage: {
    id: "olive_sage",
    nameAr: "زيتون هادئ",
    subtitleAr: "عشبي فاتح وأخضر عميق",
    background: "#F5F7F2",
    text: "#182218",
    primaryAccent: "#2E5A36",
    secondaryAccent: "#D8E4D4",
    isDark: false,
  },
  sand_terracotta: {
    id: "sand_terracotta",
    nameAr: "رمال دافئة",
    subtitleAr: "رملي ناعم وبرتقالي ترابي",
    background: "#FBF6F0",
    text: "#231915",
    primaryAccent: "#C2410C",
    secondaryAccent: "#FDE4D2",
    isDark: false,
  },
};

export const PALETTE_LIST: ColorPalette[] = [
  COLOR_PALETTES.calm_blue,
  COLOR_PALETTES.joy_yellow,
  COLOR_PALETTES.nostalgia_red,
  COLOR_PALETTES.reverence_dark,
  COLOR_PALETTES.olive_sage,
  COLOR_PALETTES.sand_terracotta,
];

export interface AspectRatioSpec {
  id: AspectRatioId;
  labelAr: string;
  ratioLabel: string;
  width: number;
  height: number;
  maxCharsPerLine: number;
}

export const ASPECT_RATIOS: Record<AspectRatioId, AspectRatioSpec> = {
  "1:1": {
    id: "1:1",
    labelAr: "مربع",
    ratioLabel: "1:1",
    width: 1080,
    height: 1080,
    maxCharsPerLine: 22,
  },
  "4:5": {
    id: "4:5",
    labelAr: "عمودي",
    ratioLabel: "4:5",
    width: 1080,
    height: 1350,
    maxCharsPerLine: 19,
  },
  "5:4": {
    id: "5:4",
    labelAr: "أفقي",
    ratioLabel: "5:4",
    width: 1350,
    height: 1080,
    maxCharsPerLine: 27,
  },
};

export const ASPECT_RATIO_LIST: AspectRatioSpec[] = [
  ASPECT_RATIOS["1:1"],
  ASPECT_RATIOS["4:5"],
  ASPECT_RATIOS["5:4"],
];

export interface LayoutStyleSpec {
  id: LayoutStyleId;
  labelAr: string;
  descAr: string;
}

export const LAYOUT_STYLES: LayoutStyleSpec[] = [
  {
    id: "editorial_modern",
    labelAr: "تحريري حديث",
    descAr: "محاذاة معاصرة وخط جانبي",
  },
  {
    id: "centered_classic",
    labelAr: "توسيط كلاسيكي",
    descAr: "توازن وسط اللوحة",
  },
  {
    id: "framed_card",
    labelAr: "بطاقة معمارية",
    descAr: "لوح عائم بظل هندسي",
  },
  {
    id: "bold_editorial",
    labelAr: "لمسة باوهاوس",
    descAr: "أقواس اقتباس جريئة",
  },
];

export interface SurfaceStyleSpec {
  id: SurfaceStyleId;
  labelAr: string;
  descAr: string;
}

export const SURFACE_STYLES: SurfaceStyleSpec[] = [
  {
    id: "vintage_notebook",
    labelAr: "كراسة مسطرة",
    descAr: "تسطير وهامش كراسات زمان",
  },
  {
    id: "graph_paper",
    labelAr: "ورق مربعات",
    descAr: "مربعات رسم بياني تراثية",
  },
  {
    id: "dotted_journal",
    labelAr: "نقاط منظمة",
    descAr: "شبكة نقاط هادئة",
  },
  {
    id: "clean_matte",
    labelAr: "ورق ناعم",
    descAr: "خلفية صافية هادئة",
  },
  {
    id: "architectural_grid",
    labelAr: "شبكة معمارية",
    descAr: "تخطيط هندسي دقيق",
  },
  {
    id: "radial_halo",
    labelAr: "توهج حديث",
    descAr: "إضاءة وسطية ناعمة",
  },
  {
    id: "sunset_wash",
    labelAr: "تدرج لوني",
    descAr: "تدرج قطري عصري ناعم",
  },
  {
    id: "archival_parchment",
    labelAr: "رقّ تراثي",
    descAr: "مظهر مخطوطة عتيقة",
  },
  {
    id: "horizon_stripes",
    labelAr: "خطوط عصرية",
    descAr: "شرائط أفقية خفيفة",
  },
  {
    id: "islamic_lattice",
    labelAr: "زخرفة هندسية",
    descAr: "نسيج هندسي إسلامي لطيف",
  },
];

export interface MotifSpec {
  id: MotifId;
  labelAr: string;
  descAr: string;
}

export const MOTIFS: MotifSpec[] = [
  {
    id: "circle_horizon",
    labelAr: "أفق دائري",
    descAr: "قرص هندسي وخط أفق هادئ",
  },
  {
    id: "bauhaus_arch",
    labelAr: "قوس باوهاوس",
    descAr: "أقواس ركنية متوازنة",
  },
  {
    id: "minimal_waves",
    labelAr: "أمواج هادئة",
    descAr: "خطوط انسيابية في الحواف",
  },
  {
    id: "geometric_frame",
    labelAr: "إطار هندسي",
    descAr: "برواز خطي وزوايا متناظرة",
  },
];

export interface FontSpec {
  id: FontFamilyId;
  labelAr: string;
  styleNoteAr: string;
  cssFamily: string;
  weight: number;
  lineHeightMultiplier: number;
  sizeAdjust: number;
  baseExAspect: number;
}

export const FONTS: Record<FontFamilyId, FontSpec> = {
  Amiri: {
    id: "Amiri",
    labelAr: "أميري",
    styleNoteAr: "نسخ كلاسيكي أصيل",
    cssFamily: '"Amiri", serif',
    weight: 700,
    lineHeightMultiplier: 1.68,
    sizeAdjust: 0.5,
    baseExAspect: 0.43,
  },
  Cairo: {
    id: "Cairo",
    labelAr: "القاهرة",
    styleNoteAr: "هندسي معاصر متين",
    cssFamily: '"Cairo", sans-serif',
    weight: 700,
    lineHeightMultiplier: 1.48,
    sizeAdjust: 0.5,
    baseExAspect: 0.53,
  },
  "Readex Pro": {
    id: "Readex Pro",
    labelAr: "ريدكس برو",
    styleNoteAr: "بسيط حديث وواضح",
    cssFamily: '"Readex Pro", sans-serif',
    weight: 500,
    lineHeightMultiplier: 1.52,
    sizeAdjust: 0.5,
    baseExAspect: 0.52,
  },
  "Noto Naskh Arabic": {
    id: "Noto Naskh Arabic",
    labelAr: "النسخ",
    styleNoteAr: "نسخ كلاسيكي رصين للنصوص الطويلة",
    cssFamily: '"Noto Naskh Arabic", serif',
    weight: 600,
    lineHeightMultiplier: 1.56,
    sizeAdjust: 0.5,
    baseExAspect: 0.46,
  },
  "Playpen Sans Arabic": {
    id: "Playpen Sans Arabic",
    labelAr: "نسخ يدوي",
    styleNoteAr: "كتابي بخط اليد (نسخ)",
    cssFamily: '"Playpen Sans Arabic", cursive, sans-serif',
    weight: 500,
    lineHeightMultiplier: 1.62,
    sizeAdjust: 0.5,
    baseExAspect: 0.5,
  },
};

export const FONT_LIST: FontSpec[] = [
  FONTS.Amiri,
  FONTS["Noto Naskh Arabic"],
  FONTS["Playpen Sans Arabic"],
  FONTS.Cairo,
  FONTS["Readex Pro"],
];

export const CATEGORY_LABELS_AR: Record<PosterCategory, string> = {
  quote: "حكمة ومقولة",
  lyric: "شعر وكلمات",
  quran: "آية قرآنية",
};

export interface VisualEffectSpec {
  id: VisualEffectId;
  labelAr: string;
  descAr: string;
}

export const VISUAL_EFFECTS: VisualEffectSpec[] = [
  {
    id: "none",
    labelAr: "بدون تأثير",
    descAr: "سطح صافٍ بدون حبيبات",
  },
  {
    id: "film_grain",
    labelAr: "حبيبات سينمائية",
    descAr: "ملمس فيلم دقيق وناعم",
  },
  {
    id: "vintage_noise",
    labelAr: "تشويش عتيق",
    descAr: "ملمس ورقي كلاسيكي دافئ",
  },
  {
    id: "gold_leaf",
    labelAr: "تذهيب",
    descAr: "بريق معدني ذهبي على التفاصيل",
  },
];

export interface PosterTemplate {
  id: string;
  labelAr: string;
  subtitleAr: string;
  settings: {
    paletteId: PaletteId;
    aspectRatio: AspectRatioId;
    motif: MotifId;
    fontFamily: FontFamilyId;
    fontScale: number;
    layoutStyle: LayoutStyleId;
    surfaceStyle: SurfaceStyleId;
    vignette: boolean;
    visualEffect: VisualEffectId;
  };
}

export const POSTER_TEMPLATES: PosterTemplate[] = [
  {
    id: "kurasah_classic",
    labelAr: "كراسة عتيقة",
    subtitleAr: "مسطر · تحريري · تشويش عتيق",
    settings: {
      paletteId: "nostalgia_red",
      aspectRatio: "4:5",
      motif: "minimal_waves",
      fontFamily: "Amiri",
      fontScale: 1.0,
      layoutStyle: "editorial_modern",
      surfaceStyle: "vintage_notebook",
      vignette: true,
      visualEffect: "vintage_noise",
    },
  },
  {
    id: "quran_reverence",
    labelAr: "وقار وإطار ذهبي",
    subtitleAr: "داكن · إطار هندسي · أميري",
    settings: {
      paletteId: "reverence_dark",
      aspectRatio: "1:1",
      motif: "geometric_frame",
      fontFamily: "Amiri",
      fontScale: 1.0,
      layoutStyle: "centered_classic",
      surfaceStyle: "islamic_lattice",
      vignette: true,
      visualEffect: "none",
    },
  },
  {
    id: "bauhaus_poster",
    labelAr: "باوهاوس معاصر",
    subtitleAr: "أقواس جريئة · شبكة · القاهرة",
    settings: {
      paletteId: "joy_yellow",
      aspectRatio: "1:1",
      motif: "bauhaus_arch",
      fontFamily: "Cairo",
      fontScale: 1.05,
      layoutStyle: "bold_editorial",
      surfaceStyle: "architectural_grid",
      vignette: false,
      visualEffect: "film_grain",
    },
  },
  {
    id: "museum_card",
    labelAr: "بطاقة معرض فني",
    subtitleAr: "بطاقة معمارية · توهج · أزرق",
    settings: {
      paletteId: "calm_blue",
      aspectRatio: "4:5",
      motif: "circle_horizon",
      fontFamily: "Readex Pro",
      fontScale: 0.95,
      layoutStyle: "framed_card",
      surfaceStyle: "radial_halo",
      vignette: false,
      visualEffect: "film_grain",
    },
  },
  {
    id: "desert_parchment",
    labelAr: "مخطوطة رملية",
    subtitleAr: "رقّ تراثي · أفقي · رمال دافئة",
    settings: {
      paletteId: "sand_terracotta",
      aspectRatio: "5:4",
      motif: "geometric_frame",
      fontFamily: "Amiri",
      fontScale: 1.0,
      layoutStyle: "centered_classic",
      surfaceStyle: "archival_parchment",
      vignette: true,
      visualEffect: "vintage_noise",
    },
  },
  {
    id: "sage_journal",
    labelAr: "مفكرة هادئة",
    subtitleAr: "نقاط · زيتون هادئ · ريدكس",
    settings: {
      paletteId: "olive_sage",
      aspectRatio: "1:1",
      motif: "circle_horizon",
      fontFamily: "Readex Pro",
      fontScale: 1.0,
      layoutStyle: "editorial_modern",
      surfaceStyle: "dotted_journal",
      vignette: false,
      visualEffect: "none",
    },
  },
  {
    id: "naskh_diwan",
    labelAr: "ديوان النسخ",
    subtitleAr: "النسخ الكلاسيكي · شرائط · إطار",
    settings: {
      paletteId: "calm_blue",
      aspectRatio: "4:5",
      motif: "geometric_frame",
      fontFamily: "Noto Naskh Arabic",
      fontScale: 1.0,
      layoutStyle: "centered_classic",
      surfaceStyle: "horizon_stripes",
      vignette: false,
      visualEffect: "none",
    },
  },
  {
    id: "handwritten_letter",
    labelAr: "رسالة بخط اليد",
    subtitleAr: "نسخ يدوي · تدرج · بطاقة",
    settings: {
      paletteId: "sand_terracotta",
      aspectRatio: "1:1",
      motif: "minimal_waves",
      fontFamily: "Playpen Sans Arabic",
      fontScale: 1.0,
      layoutStyle: "framed_card",
      surfaceStyle: "sunset_wash",
      vignette: true,
      visualEffect: "film_grain",
    },
  },
  {
    id: "quran_dawn",
    labelAr: "إشراق السكينة",
    subtitleAr: "توهج هادئ · أفق دائري · أميري",
    settings: {
      paletteId: "calm_blue",
      aspectRatio: "1:1",
      motif: "circle_horizon",
      fontFamily: "Amiri",
      fontScale: 1.0,
      layoutStyle: "centered_classic",
      surfaceStyle: "radial_halo",
      vignette: false,
      visualEffect: "none",
    },
  },
  {
    id: "modern_ink",
    labelAr: "حبر معاصر",
    subtitleAr: "أفقي · باوهاوس · القاهرة",
    settings: {
      paletteId: "reverence_dark",
      aspectRatio: "5:4",
      motif: "bauhaus_arch",
      fontFamily: "Cairo",
      fontScale: 1.0,
      layoutStyle: "editorial_modern",
      surfaceStyle: "horizon_stripes",
      vignette: false,
      visualEffect: "film_grain",
    },
  },
];

export interface SavedUserArtwork {
  id: string;
  createdAt: number;
  text: string;
  attribution: string;
  paletteId: PaletteId;
  aspectRatio: AspectRatioId;
  motif: MotifId;
  fontFamily: FontFamilyId;
  fontScale: number;
  layoutStyle: LayoutStyleId;
  surfaceStyle: SurfaceStyleId;
  vignette: boolean;
  visualEffect?: VisualEffectId;
  aiIllustration?: AiIllustrationSpec | null;
  showAppLink: boolean;
  shortLinkText?: string;
  category?: PosterCategory;
  mood?: string;
}
