import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type PosterCategory = "quote" | "lyric" | "quran";
type PaletteId =
  | "calm_blue"
  | "joy_yellow"
  | "nostalgia_red"
  | "reverence_dark"
  | "olive_sage"
  | "sand_terracotta";
type MotifId = "circle_horizon" | "bauhaus_arch" | "minimal_waves" | "geometric_frame";
type FontFamilyId =
  | "Amiri"
  | "Noto Naskh Arabic"
  | "Cairo"
  | "Readex Pro"
  | "Playpen Sans Arabic";
type LayoutStyleId = "centered_classic" | "editorial_modern" | "framed_card" | "bold_editorial";
type SurfaceStyleId =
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

type AspectRatioId = "1:1" | "4:5" | "5:4";
type VisualEffectId = "none" | "film_grain" | "vintage_noise" | "gold_leaf";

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

interface ServerTemplateSpec {
  id: string;
  labelAr: string;
  descriptionForAi: string;
  quranSafe: boolean;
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

const TEMPLATE_CATALOG: ServerTemplateSpec[] = [
  {
    id: "kurasah_classic",
    labelAr: "كراسة عتيقة",
    descriptionForAi: "حنين قرمزي، كراسة مسطرة، تحريري حديث، خط أميري، تشويش عتيق (يناسب الشعر والحنين)",
    quranSafe: false,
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
    descriptionForAi: "وقار ليلي داكن، إطار هندسي، زخرفة إسلامية، توسيط كلاسيكي، خط أميري (ممتاز للقرآن والحكم الجليلة)",
    quranSafe: true,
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
    descriptionForAi: "إشراق ذهبي، أقواس باوهاوس، شبكة معمارية، خط القاهرة، حبيبات سينمائية (للعبارات الحديثة الحيوية)",
    quranSafe: false,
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
    descriptionForAi: "سكينة زرقاء، بطاقة معمارية، توهج حديث، أفق دائري، ريدكس برو (للحكم الهادئة والأمل)",
    quranSafe: false,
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
    descriptionForAi: "رمال دافئة، رقّ تراثي، إطار هندسي، توسيط كلاسيكي، خط أميري (للأصالة والتراث والآيات)",
    quranSafe: true,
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
    descriptionForAi: "زيتون هادئ، نقاط منظمة، تحريري حديث، أفق دائري، ريدكس برو (للطبيعة والتوازن)",
    quranSafe: false,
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
    descriptionForAi: "سكينة زرقاء، خط النسخ الكلاسيكي، إطار هندسي، شرائط أفقية (مثالي للنصوص الطويلة والرصينة)",
    quranSafe: false,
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
    descriptionForAi: "رمال دافئة، نسخ يدوي، أمواج هادئة، بطاقة معمارية، تدرج لوني (للخواطر الوجدانية والرسائل)",
    quranSafe: false,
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
    descriptionForAi: "سكينة زرقاء، توهج حديث، أفق دائري، توسيط كلاسيكي، خط أميري (مناسب لآيات الرحمة والسكينة)",
    quranSafe: true,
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
    descriptionForAi: "وقار ليلي داكن، أفقي، أقواس باوهاوس، تحريري حديث، خط القاهرة (للمقولات الجريئة المعاصرة)",
    quranSafe: false,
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

interface AnalyzeResponse {
  category: PosterCategory;
  mood: string;
  templateId: string;
  templateLabelAr: string;
  paletteId: PaletteId;
  aspectRatio: AspectRatioId;
  motif: MotifId;
  suggestedFont: FontFamilyId;
  fontScale: number;
  layoutStyle: LayoutStyleId;
  surfaceStyle: SurfaceStyleId;
  vignette: boolean;
  visualEffect: VisualEffectId;
  illustration: AiIllustrationSpec;
}

const VALID_CATEGORIES = new Set<PosterCategory>(["quote", "lyric", "quran"]);
const VALID_PALETTES = new Set<PaletteId>([
  "calm_blue",
  "joy_yellow",
  "nostalgia_red",
  "reverence_dark",
  "olive_sage",
  "sand_terracotta",
]);
const VALID_MOTIFS = new Set<MotifId>([
  "circle_horizon",
  "bauhaus_arch",
  "minimal_waves",
  "geometric_frame",
]);
const VALID_FONTS = new Set<FontFamilyId>([
  "Amiri",
  "Noto Naskh Arabic",
  "Cairo",
  "Readex Pro",
  "Playpen Sans Arabic",
]);
const VALID_LAYOUTS = new Set<LayoutStyleId>([
  "centered_classic",
  "editorial_modern",
  "framed_card",
  "bold_editorial",
]);
const VALID_SURFACES = new Set<SurfaceStyleId>([
  "clean_matte",
  "vintage_notebook",
  "graph_paper",
  "dotted_journal",
  "architectural_grid",
  "radial_halo",
  "sunset_wash",
  "archival_parchment",
  "horizon_stripes",
  "islamic_lattice",
]);

const modelCooldownUntil = new Map<string, number>();

const shortUrlCache = new Map<string, string>();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.post("/api/shorten", async (req, res) => {
    const rawUrl = typeof req.body?.url === "string" ? req.body.url.trim() : "";
    if (!rawUrl || !/^https?:\/\//i.test(rawUrl)) {
      return res.status(400).json({ error: "رابط غير صالح." });
    }

    const cached = shortUrlCache.get(rawUrl);
    if (cached) {
      return res.json({ shortUrl: cached, displayLink: cached.replace(/^https?:\/\//, "") });
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const response = await fetch(
        `https://tinyurl.com/api-create.php?url=${encodeURIComponent(rawUrl)}`,
        { signal: controller.signal }
      );
      clearTimeout(timeout);

      if (response.ok) {
        const text = (await response.text()).trim();
        if (/^https?:\/\/tinyurl\.com\/[A-Za-z0-9_-]+$/i.test(text)) {
          shortUrlCache.set(rawUrl, text);
          return res.json({
            shortUrl: text,
            displayLink: text.replace(/^https?:\/\//, ""),
          });
        }
      }
    } catch {
      // Fall back cleanly if outbound shortening is unavailable
    }

    return res.json({
      shortUrl: rawUrl,
      displayLink: rawUrl.replace(/^https?:\/\//, "").replace(/\/$/, ""),
    });
  });

const VALID_COLOR_ROLES = new Set<AiIllustrationColorRole>(["primary", "secondary", "text"]);
const VALID_PLACEMENTS = new Set<AiIllustrationPlacement>([
  "top_corner",
  "bottom_corner",
  "top_and_bottom",
]);
const SAFE_SVG_PATH_RE = /^[MmLlHhVvCcSsQqTtAaZz0-9.,\s-]+$/;

function getFallbackIllustration(category: PosterCategory): AiIllustrationSpec {
  if (category === "quran") {
    return {
      titleAr: "هلال ونجمة هادئة",
      placement: "top_corner",
      paths: [
        {
          d: "M 58 22 A 24 24 0 1 0 78 58 A 19 19 0 1 1 58 22 Z",
          colorRole: "primary",
          strokeWidth: 1.5,
          opacity: 0.72,
          filled: false,
        },
        {
          d: "M 68 30 L 70 35 L 75 37 L 70 39 L 68 44 L 66 39 L 61 37 L 66 35 Z",
          colorRole: "primary",
          strokeWidth: 1.2,
          opacity: 0.65,
          filled: false,
        },
      ],
    };
  }
  if (category === "lyric") {
    return {
      titleAr: "موجة وورقة ناعمة",
      placement: "top_and_bottom",
      paths: [
        {
          d: "M 18 66 C 32 52, 48 52, 62 36 C 72 25, 80 20, 84 18",
          colorRole: "primary",
          strokeWidth: 1.6,
          opacity: 0.75,
          filled: false,
        },
        {
          d: "M 54 44 C 54 30, 68 24, 78 26 C 74 38, 64 46, 54 44 Z",
          colorRole: "primary",
          strokeWidth: 1.35,
          opacity: 0.65,
          filled: false,
        },
        {
          d: "M 24 78 Q 46 68, 74 76",
          colorRole: "text",
          strokeWidth: 1.2,
          opacity: 0.45,
          filled: false,
        },
      ],
    };
  }
  return {
    titleAr: "غصن زيتون رقيق",
    placement: "bottom_corner",
    paths: [
      {
        d: "M 22 80 Q 48 56, 78 24",
        colorRole: "primary",
        strokeWidth: 1.5,
        opacity: 0.78,
        filled: false,
      },
      {
        d: "M 42 60 C 34 52, 36 42, 46 42 C 48 50, 46 56, 42 60 Z",
        colorRole: "primary",
        strokeWidth: 1.3,
        opacity: 0.65,
        filled: false,
      },
      {
        d: "M 58 44 C 66 42, 74 48, 72 56 C 64 56, 58 50, 58 44 Z",
        colorRole: "text",
        strokeWidth: 1.3,
        opacity: 0.55,
        filled: false,
      },
      {
        d: "M 68 33 C 62 25, 65 18, 74 18 C 75 25, 72 30, 68 33 Z",
        colorRole: "primary",
        strokeWidth: 1.3,
        opacity: 0.65,
        filled: false,
      },
    ],
  };
}

function sanitizeAiIllustration(
  raw: unknown,
  category: PosterCategory
): AiIllustrationSpec {
  const fallback = getFallbackIllustration(category);
  if (!raw || typeof raw !== "object") {
    return fallback;
  }

  const obj = raw as Record<string, unknown>;
  const titleAr =
    typeof obj.titleAr === "string" && obj.titleAr.trim().length > 0
      ? obj.titleAr.trim().slice(0, 40)
      : fallback.titleAr;

  const placement: AiIllustrationPlacement = VALID_PLACEMENTS.has(
    obj.placement as AiIllustrationPlacement
  )
    ? (obj.placement as AiIllustrationPlacement)
    : fallback.placement;

  if (!Array.isArray(obj.paths)) {
    return fallback;
  }

  const cleanPaths: AiIllustrationPath[] = [];
  for (const item of obj.paths.slice(0, 6)) {
    if (!item || typeof item !== "object") continue;
    const p = item as Record<string, unknown>;
    const d = typeof p.d === "string" ? p.d.trim() : "";
    if (!d || d.length > 600 || !SAFE_SVG_PATH_RE.test(d)) {
      continue;
    }
    const colorRole: AiIllustrationColorRole = VALID_COLOR_ROLES.has(
      p.colorRole as AiIllustrationColorRole
    )
      ? (p.colorRole as AiIllustrationColorRole)
      : "primary";

    const rawStroke = typeof p.strokeWidth === "number" ? p.strokeWidth : 1.5;
    const strokeWidth = Math.min(2.6, Math.max(1.0, Number.isFinite(rawStroke) ? rawStroke : 1.5));

    const rawOpacity = typeof p.opacity === "number" ? p.opacity : 0.72;
    const opacity = Math.min(0.9, Math.max(0.3, Number.isFinite(rawOpacity) ? rawOpacity : 0.72));

    const filled = typeof p.filled === "boolean" ? p.filled : false;

    cleanPaths.push({
      d,
      colorRole,
      strokeWidth,
      opacity,
      filled,
    });
  }

  if (cleanPaths.length === 0) {
    return fallback;
  }

  return {
    titleAr,
    placement,
    paths: cleanPaths,
  };
}

  app.post("/api/analyze", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error: "مفتاح Gemini API غير متوفر في إعدادات الخادم.",
        });
      }

      const rawText = typeof req.body?.text === "string" ? req.body.text.trim() : "";
      const rawAttribution =
        typeof req.body?.attribution === "string" ? req.body.attribution.trim() : "";
      const requestedSurface =
        typeof req.body?.surfaceStyle === "string" &&
        VALID_SURFACES.has(req.body.surfaceStyle as SurfaceStyleId)
          ? (req.body.surfaceStyle as SurfaceStyleId)
          : null;

      if (!rawText) {
        return res.status(400).json({
          error: "يرجى إدخال نص عربي أو آية قرآنية قبل التحليل.",
        });
      }

      const rawExcluded = Array.isArray(req.body?.excludedTemplateIds)
        ? (req.body.excludedTemplateIds as unknown[])
            .filter((id): id is string => typeof id === "string")
        : [];
      const lastExcludedId = rawExcluded[rawExcluded.length - 1];
      const excludedSet = new Set(rawExcluded);

      let availableTemplates = TEMPLATE_CATALOG.filter((t) => !excludedSet.has(t.id));
      if (availableTemplates.length === 0) {
        // User cycled through all templates: reset pool while still avoiding an immediate back-to-back repeat
        availableTemplates = TEMPLATE_CATALOG.filter((t) => t.id !== lastExcludedId);
        if (availableTemplates.length === 0) {
          availableTemplates = [...TEMPLATE_CATALOG];
        }
      }
      const availableTemplateIds = availableTemplates.map((t) => t.id);
      const templatesListPrompt = availableTemplates
        .map((t) => `- "${t.id}" (${t.labelAr}): ${t.descriptionForAi}`)
        .join("\n");

      const systemInstruction = `أنت مصمم جرافيك وخطاط عربي متخصص في فن الملصقات البسيطة الحديثة (Modern Minimalist Arabic Poster Design).
مهمتك تحليل النص العربي المُدخل وتصنيفه واختيار أنسب قالب جاهز غير مكرر من القائمة المتاحة، مع ابتكار رسم خطي رقيق وبسيط جداً (Minimalist Fine-Line Vector Illustration) يناسب المعنى والقالب المختار بصيغة JSON دقيقة فقط:
1. category:
   - "quran" إذا كان آية قرآنية أو جزءاً من آية قرآنية.
   - "lyric" إذا كان بيتاً شعرياً أو مقطعاً غنائياً أو أدبياً موزوناً.
   - "quote" إذا كان حكمة أو مقولة نثرية أو عبارة ملهمة.
2. mood: صف الشعور العام للنص بكلمتين أو ثلاث كلمات عربية أنيقة.
3. templateId: اختر أنسب معرف قالب واحد فقط من قائمة القوالب المتاحة أدناه (لا تكرر القوالب المستبعدة):
${templatesListPrompt}
4. paletteId, motif, suggestedFont, layoutStyle, surfaceStyle: طابقها مع القالب المختار ومع حس النص.
5. illustration: رسم فيكتور خطي رقيق وواضح (Minimalist Fine-Line Art) يتناغم مع معنى النص ومع خلفية القالب بحضور متوازن غير مخل:
   - titleAr: وصف عربي رقيق ومختصر للرسم من 2 إلى 4 كلمات (مثل: "غصن زيتون رقيق"، "هلال ونجوم هادئة"، "موجة بحر ناعمة"، "زهرة بسيطة"، "طيور في الأفق"، "قنديل تراثي ناعم").
   - placement: موضع الرسم في زوايا آمنة بعيداً عن النص ("top_corner" أو "bottom_corner" أو "top_and_bottom" — وفضّل "top_and_bottom" لإضافة حضور رقيق ومتزن في الخلفية).
   - paths: مصفوفة من 3 إلى 6 مسارات SVG واضحة ومنسجمة داخل مربع إحداثيات [0..100] (حافظ على الإحداثيات بين 10 و 90 لكي لا تنقص الحواف):
     * d: مسار SVG نقي وناعم (استخدم أوامر M, C, Q, L, A, Z فقط بأرقام بين 10 و 90).
     * colorRole: "primary" أو "text" أو "secondary" (فضّل "primary" أو "text" ليكون واضحاً فوق الخلفية).
     * strokeWidth: رقم رقيق وواضح بين 1.5 و 2.4.
     * opacity: رقم بين 0.65 و 0.92.
     * filled: يفضل false للخطوط الرقيقة (ويمكن true لنقطة صغيرة أو ورقة أو تفصيل بسيط لتعزيز الوضوح).

قواعد صارمة للقرآن الكريم:
- إذا كان النص آية قرآنية (category === "quran"): يجب اختيار templateId من القوالب المناسبة للقرآن فقط إذا كانت متاحة ("quran_reverence" أو "desert_parchment" أو "quran_dawn")، ويجب دائماً اختيار suggestedFont: "Amiri"، وmotif: "geometric_frame" أو "circle_horizon"، وlayoutStyle: "centered_classic"، وsurfaceStyle: "clean_matte" أو "radial_halo" أو "archival_parchment" أو "islamic_lattice" احتراماً لبساطة ووقار النص القرآني.
- في الآيات القرآنية: يجب أن يكون الرسم (illustration) رمزاً غير تشخيصي هادئاً تماماً مثل هلال رقيق أو نجمة هندسية أو غصن زيتون أو قنديل خطي بسيط، ويُمنع رسم أي كائنات حية أو أشخاص.
- لا تقم بإعادة كتابة النص أو اقتراح نصوص بديلة أبداً.`;

      const surfaceHint = requestedSurface
        ? `\n\nالخلفية الحالية المختارة من المستخدم: ${requestedSurface} (راعِ التناغم مع المعنى واختر أفضل قالب متاح غير مكرر).`
        : "";

      const userPrompt = rawAttribution
        ? `النص:\n${rawText}\n\nالمصدر أو القائل:\n${rawAttribution}${surfaceHint}`
        : `النص:\n${rawText}${surfaceHint}`;

      const PRIMARY_MODEL = "gemini-3.5-flash-lite";
      const FALLBACK_MODEL = "gemini-4-hydrogen";

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          category: {
            type: Type.STRING,
            enum: ["quote", "lyric", "quran"],
          },
          mood: {
            type: Type.STRING,
          },
          templateId: {
            type: Type.STRING,
            enum: availableTemplateIds,
          },
          paletteId: {
            type: Type.STRING,
            enum: [
              "calm_blue",
              "joy_yellow",
              "nostalgia_red",
              "reverence_dark",
              "olive_sage",
              "sand_terracotta",
            ],
          },
          motif: {
            type: Type.STRING,
            enum: ["circle_horizon", "bauhaus_arch", "minimal_waves", "geometric_frame"],
          },
          suggestedFont: {
            type: Type.STRING,
            enum: ["Amiri", "Noto Naskh Arabic", "Cairo", "Readex Pro", "Playpen Sans Arabic"],
          },
          layoutStyle: {
            type: Type.STRING,
            enum: ["centered_classic", "editorial_modern", "framed_card", "bold_editorial"],
          },
          surfaceStyle: {
            type: Type.STRING,
            enum: [
              "clean_matte",
              "vintage_notebook",
              "graph_paper",
              "dotted_journal",
              "architectural_grid",
              "radial_halo",
              "sunset_wash",
              "archival_parchment",
              "horizon_stripes",
              "islamic_lattice",
            ],
          },
          illustration: {
            type: Type.OBJECT,
            properties: {
              titleAr: { type: Type.STRING },
              placement: {
                type: Type.STRING,
                enum: ["top_corner", "bottom_corner", "top_and_bottom"],
              },
              paths: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    d: { type: Type.STRING },
                    colorRole: {
                      type: Type.STRING,
                      enum: ["primary", "secondary", "text"],
                    },
                    strokeWidth: { type: Type.NUMBER },
                    opacity: { type: Type.NUMBER },
                    filled: { type: Type.BOOLEAN },
                  },
                  required: ["d", "colorRole", "strokeWidth", "opacity", "filled"],
                },
              },
            },
            required: ["titleAr", "placement", "paths"],
          },
        },
        required: [
          "category",
          "mood",
          "templateId",
          "paletteId",
          "motif",
          "suggestedFont",
          "layoutStyle",
          "surfaceStyle",
          "illustration",
        ],
      };

      const isQuotaExceededError = (err: unknown): boolean => {
        const text =
          err instanceof Error ? err.message : typeof err === "string" ? err : JSON.stringify(err);
        return /\b429\b|RESOURCE_EXHAUSTED|Quota exceeded/i.test(text);
      };

      const isTransientError = (err: unknown): boolean => {
        const text =
          err instanceof Error ? err.message : typeof err === "string" ? err : JSON.stringify(err);
        return (
          /\b(503|502|504)\b/.test(text) ||
          /UNAVAILABLE|high demand|overloaded|ECONNRESET|ETIMEDOUT/i.test(text)
        );
      };

      const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

      const now = Date.now();
      const candidateModels = [PRIMARY_MODEL, FALLBACK_MODEL].filter((modelName) => {
        const until = modelCooldownUntil.get(modelName) ?? 0;
        return until <= now;
      });
      const modelsToTry =
        candidateModels.length > 0 ? candidateModels : [PRIMARY_MODEL, FALLBACK_MODEL];

      let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
      let lastError: unknown = null;

      for (const modelName of modelsToTry) {
        for (let retry = 0; retry < 2; retry++) {
          if (retry > 0) {
            await sleep(650);
          }
          try {
            response = await ai.models.generateContent({
              model: modelName,
              contents: userPrompt,
              config: {
                systemInstruction,
                responseMimeType: "application/json",
                responseSchema,
                ...(modelName === "gemini-4-hydrogen"
                  ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                  : {}),
              },
            });
            break;
          } catch (err) {
            lastError = err;
            if (isQuotaExceededError(err)) {
              // Put quota-exhausted model on a 10-minute cooldown and move immediately to next model
              modelCooldownUntil.set(modelName, Date.now() + 10 * 60 * 1000);
              break;
            }
            if (!isTransientError(err)) {
              throw err;
            }
            if (retry === 1) {
              modelCooldownUntil.set(modelName, Date.now() + 60 * 1000);
            }
          }
        }
        if (response) break;
      }

      if (!response) {
        throw lastError ?? new Error("تعذّر الحصول على استجابة من خدمة التحليل.");
      }

      const rawJson = (response.text ?? "{}").trim();
      const cleanedJson = rawJson.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
      const parsed = JSON.parse(cleanedJson) as Partial<AnalyzeResponse>;

      const category: PosterCategory = VALID_CATEGORIES.has(parsed.category as PosterCategory)
        ? (parsed.category as PosterCategory)
        : "quote";

      // Resolve selected template strictly from the non-repeated pool
      let poolForCategory =
        category === "quran"
          ? availableTemplates.filter((t) => t.quranSafe)
          : availableTemplates;
      if (poolForCategory.length === 0) {
        const allCategoryTemplates =
          category === "quran"
            ? TEMPLATE_CATALOG.filter((t) => t.quranSafe)
            : TEMPLATE_CATALOG;
        const nonImmediate = allCategoryTemplates.filter((t) => t.id !== lastExcludedId);
        poolForCategory = nonImmediate.length > 0 ? nonImmediate : allCategoryTemplates;
      }

      const selectedTemplate =
        poolForCategory.find((t) => t.id === parsed.templateId) ?? poolForCategory[0];

      let paletteId: PaletteId = selectedTemplate.settings.paletteId;
      let aspectRatio: AspectRatioId = selectedTemplate.settings.aspectRatio;
      let motif: MotifId = selectedTemplate.settings.motif;
      let suggestedFont: FontFamilyId = selectedTemplate.settings.fontFamily;
      let fontScale: number = selectedTemplate.settings.fontScale;
      let layoutStyle: LayoutStyleId = selectedTemplate.settings.layoutStyle;
      let surfaceStyle: SurfaceStyleId = selectedTemplate.settings.surfaceStyle;
      let vignette: boolean = selectedTemplate.settings.vignette;
      let visualEffect: VisualEffectId = selectedTemplate.settings.visualEffect;

      const mood =
        typeof parsed.mood === "string" && parsed.mood.trim().length > 0
          ? parsed.mood.trim()
          : "تأمل وهدوء";

      if (category === "quran") {
        suggestedFont = "Amiri";
        layoutStyle = "centered_classic";
        if (motif !== "geometric_frame" && motif !== "circle_horizon") {
          motif = "geometric_frame";
        }
        if (
          surfaceStyle !== "clean_matte" &&
          surfaceStyle !== "radial_halo" &&
          surfaceStyle !== "archival_parchment" &&
          surfaceStyle !== "islamic_lattice"
        ) {
          surfaceStyle = "clean_matte";
        }
        if (!VALID_PALETTES.has(paletteId)) {
          paletteId = "reverence_dark";
        }
      }

      const illustration = sanitizeAiIllustration(parsed.illustration, category);

      const result: AnalyzeResponse = {
        category,
        mood,
        templateId: selectedTemplate.id,
        templateLabelAr: selectedTemplate.labelAr,
        paletteId,
        aspectRatio,
        motif,
        suggestedFont,
        fontScale,
        layoutStyle,
        surfaceStyle,
        vignette,
        visualEffect,
        illustration,
      };

      return res.json(result);
    } catch (err) {
      console.error("Error in /api/analyze:", err);
      const rawMessage =
        err instanceof Error ? err.message : "حدث خطأ غير متوقع أثناء تحليل النص.";

      if (
        /\b503\b|UNAVAILABLE|high demand|overloaded/i.test(rawMessage)
      ) {
        return res.status(503).json({
          error: "تشهد خدمة الذكاء الاصطناعي ضغطاً مؤقتاً حالياً، يرجى المحاولة مرة أخرى بعد لحظات.",
        });
      }

      if (/\b429\b|RESOURCE_EXHAUSTED|Quota exceeded/i.test(rawMessage)) {
        return res.status(429).json({
          error:
            "تم بلوغ الحد اليومي المؤقت لطلبات الذكاء الاصطناعي المجانية، يرجى الانتظار قليلاً أو تفعيل مفتاح مدفوع من إعدادات المشروع (Settings > Secrets).",
        });
      }

      return res.status(500).json({
        error: `تعذّر تحليل النص عبر Gemini: ${rawMessage}`,
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*path}", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
