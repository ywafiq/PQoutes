import React, { useEffect, useRef, useState } from "react";
import {
  BookmarkPlus,
  Check,
  Download,
  FileCode2,
  LayoutTemplate,
  Link2,
  Loader2,
  Minus,
  Plus,
  Share2,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { countArabicWords } from "../lib/arabicBalance";
import {
  ASPECT_RATIO_LIST,
  AspectRatioId,
  COLOR_PALETTES,
  FONT_LIST,
  FontFamilyId,
  LAYOUT_STYLES,
  LayoutStyleId,
  MOTIFS,
  MotifId,
  PALETTE_LIST,
  PaletteId,
  POSTER_TEMPLATES,
  PosterTemplate,
  SURFACE_STYLES,
  SurfaceStyleId,
  VISUAL_EFFECTS,
  VisualEffectId,
} from "../lib/posterConfig";
import { getDefaultShortDisplayLink, PosterState } from "../lib/posterRenderer";

interface ControlsPanelProps {
  state: PosterState;
  onChange: (patch: Partial<PosterState>) => void;
  onTemplateApplied?: (templateId: string) => void;
  aiSelectedTemplateLabel?: string | null;
  onAnalyze: () => void;
  isAnalyzing: boolean;
  onGenerateIllustrationOnly: () => void;
  isGeneratingIllustration: boolean;
  onRemoveIllustration: () => void;
  analyzeError: string | null;
  onSaveToPage: () => void;
  saveFeedback: string | null;
  onExportSvg: () => void;
  onExportPng: () => void;
  isExportingPng: boolean;
  onSharePoster: () => void;
  isSharingPng: boolean;
  shareFeedback: string | null;
  exportError: string | null;
}

const TemplateThumbnail: React.FC<{ template: PosterTemplate }> = ({ template }) => {
  const { settings } = template;
  const palette = COLOR_PALETTES[settings.paletteId];

  return (
    <svg
      viewBox="0 0 36 36"
      className="w-9 h-9 shrink-0 rounded-lg border border-black/10"
      aria-hidden="true"
    >
      <rect width="36" height="36" fill={palette.background} />
      {settings.surfaceStyle === "vintage_notebook" && (
        <>
          <line x1="0" y1="11" x2="36" y2="11" stroke={palette.primaryAccent} strokeWidth="0.6" opacity="0.25" />
          <line x1="0" y1="18" x2="36" y2="18" stroke={palette.primaryAccent} strokeWidth="0.6" opacity="0.25" />
          <line x1="0" y1="25" x2="36" y2="25" stroke={palette.primaryAccent} strokeWidth="0.6" opacity="0.25" />
          <line x1="29" y1="0" x2="29" y2="36" stroke="#B91C1C" strokeWidth="1" opacity="0.45" />
        </>
      )}
      {settings.surfaceStyle === "architectural_grid" && (
        <>
          <line x1="12" y1="0" x2="12" y2="36" stroke={palette.text} strokeWidth="0.5" opacity="0.14" />
          <line x1="24" y1="0" x2="24" y2="36" stroke={palette.text} strokeWidth="0.5" opacity="0.14" />
          <line x1="0" y1="12" x2="36" y2="12" stroke={palette.text} strokeWidth="0.5" opacity="0.14" />
          <line x1="0" y1="24" x2="36" y2="24" stroke={palette.text} strokeWidth="0.5" opacity="0.14" />
        </>
      )}
      {settings.surfaceStyle === "dotted_journal" && (
        <>
          {[10, 18, 26].map((x) =>
            [10, 18, 26].map((y) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="0.9" fill={palette.text} opacity="0.25" />
            ))
          )}
        </>
      )}
      {settings.surfaceStyle === "radial_halo" && (
        <circle cx="18" cy="18" r="11" fill={palette.secondaryAccent} opacity={palette.isDark ? "0.28" : "0.7"} />
      )}
      {settings.surfaceStyle === "sunset_wash" && (
        <circle cx="28" cy="28" r="16" fill={palette.secondaryAccent} opacity={palette.isDark ? "0.28" : "0.65"} />
      )}
      {settings.surfaceStyle === "horizon_stripes" && (
        <>
          <rect x="0" y="6" width="36" height="4" fill={palette.text} opacity="0.06" />
          <rect x="0" y="16" width="36" height="4" fill={palette.text} opacity="0.06" />
          <rect x="0" y="26" width="36" height="4" fill={palette.text} opacity="0.06" />
        </>
      )}
      {settings.surfaceStyle === "islamic_lattice" && (
        <polygon points="18,6 30,18 18,30 6,18" fill="none" stroke={palette.primaryAccent} strokeWidth="0.7" opacity="0.35" />
      )}
      {settings.surfaceStyle === "archival_parchment" && (
        <rect x="3" y="3" width="30" height="30" fill="none" stroke={palette.primaryAccent} strokeWidth="0.6" strokeDasharray="2 2" opacity="0.4" />
      )}
      {settings.motif === "geometric_frame" && (
        <rect
          x="3.5"
          y="3.5"
          width="29"
          height="29"
          fill="none"
          stroke={palette.primaryAccent}
          strokeWidth="1.2"
          opacity="0.7"
        />
      )}
      {settings.motif === "bauhaus_arch" && (
        <>
          <path d="M 0 36 L 0 24 A 12 12 0 0 1 12 36 Z" fill={palette.primaryAccent} />
          <path d="M 36 0 L 26 0 A 10 10 0 0 0 36 10 Z" fill={palette.secondaryAccent} />
        </>
      )}
      {settings.motif === "circle_horizon" && (
        <circle cx="18" cy="34" r="7" fill={palette.primaryAccent} />
      )}
      {settings.motif === "minimal_waves" && (
        <path
          d="M 0 29 C 12 25, 24 33, 36 29 L 36 36 L 0 36 Z"
          fill={palette.primaryAccent}
          opacity="0.8"
        />
      )}
      {settings.layoutStyle === "framed_card" ? (
        <>
          <rect x="7" y="7" width="22" height="22" rx="2" fill={palette.isDark ? "#1B1E23" : "#FFFFFF"} stroke={palette.text} strokeOpacity="0.2" strokeWidth="0.8" />
          <line x1="12" y1="16" x2="24" y2="16" stroke={palette.text} strokeWidth="1.6" strokeLinecap="round" />
          <line x1="14" y1="20" x2="22" y2="20" stroke={palette.primaryAccent} strokeWidth="1.4" strokeLinecap="round" />
        </>
      ) : settings.layoutStyle === "editorial_modern" ? (
        <>
          <rect x="25" y="11" width="2" height="14" rx="1" fill={palette.primaryAccent} />
          <line x1="10" y1="14" x2="22" y2="14" stroke={palette.text} strokeWidth="1.8" strokeLinecap="round" />
          <line x1="13" y1="19" x2="22" y2="19" stroke={palette.text} strokeWidth="1.8" strokeLinecap="round" />
        </>
      ) : settings.layoutStyle === "bold_editorial" ? (
        <>
          <line x1="13" y1="11" x2="23" y2="11" stroke={palette.primaryAccent} strokeWidth="1.6" strokeLinecap="round" />
          <line x1="10" y1="17" x2="26" y2="17" stroke={palette.text} strokeWidth="1.8" strokeLinecap="round" />
          <line x1="12" y1="22" x2="24" y2="22" stroke={palette.text} strokeWidth="1.8" strokeLinecap="round" />
        </>
      ) : (
        <>
          <line x1="10" y1="15" x2="26" y2="15" stroke={palette.text} strokeWidth="1.8" strokeLinecap="round" />
          <line x1="13" y1="20" x2="23" y2="20" stroke={palette.primaryAccent} strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
};

const LayoutThumbnail: React.FC<{ layout: LayoutStyleId; active: boolean }> = ({
  layout,
  active,
}) => {
  const stroke = active ? "#18181B" : "#78716C";
  const accent = active ? "#1D4ED8" : "#A8A29E";

  return (
    <svg viewBox="0 0 36 36" className="w-7 h-7 shrink-0" aria-hidden="true">
      <rect
        x="1"
        y="1"
        width="34"
        height="34"
        rx="4"
        fill="none"
        stroke={active ? "#D6D3CD" : "#E7E5E4"}
        strokeWidth="1.2"
      />
      {layout === "editorial_modern" && (
        <>
          <rect x="27" y="10" width="2.2" height="16" rx="1" fill={accent} />
          <line x1="11" y1="13" x2="24" y2="13" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <line x1="14" y1="18" x2="24" y2="18" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <line x1="18" y1="24" x2="24" y2="24" stroke={accent} strokeWidth="1.4" strokeLinecap="round" />
        </>
      )}
      {layout === "centered_classic" && (
        <>
          <line x1="9" y1="14" x2="27" y2="14" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <line x1="12" y1="19" x2="24" y2="19" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <line x1="15" y1="24" x2="21" y2="24" stroke={accent} strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}
      {layout === "framed_card" && (
        <>
          <rect x="6" y="8" width="21" height="21" rx="2.5" fill={accent} opacity="0.22" />
          <rect x="8" y="6" width="21" height="21" rx="2.5" fill="#FFFFFF" stroke={stroke} strokeWidth="1.2" />
          <line x1="12" y1="14" x2="25" y2="14" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
          <line x1="14" y1="19" x2="23" y2="19" stroke={accent} strokeWidth="1.4" strokeLinecap="round" />
        </>
      )}
      {layout === "bold_editorial" && (
        <>
          <line x1="14" y1="9" x2="22" y2="9" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <line x1="10" y1="16" x2="26" y2="16" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <line x1="12" y1="21" x2="24" y2="21" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <circle cx="28" cy="11" r="1.5" fill={accent} />
          <circle cx="8" cy="25" r="1.5" fill={accent} />
        </>
      )}
    </svg>
  );
};

const SurfaceThumbnail: React.FC<{ surface: SurfaceStyleId; active: boolean }> = ({
  surface,
  active,
}) => {
  const stroke = active ? "#18181B" : "#78716C";
  const accent = active ? "#1D4ED8" : "#94A3B8";

  const bgFill =
    surface === "vintage_notebook"
      ? "#FBF7EE"
      : surface === "archival_parchment"
      ? "#F3EAD8"
      : "#FFFFFF";

  return (
    <svg viewBox="0 0 36 36" className="w-7 h-7 shrink-0" aria-hidden="true">
      <rect
        x="1"
        y="1"
        width="34"
        height="34"
        rx="4"
        fill={bgFill}
        stroke={active ? "#D6D3CD" : "#E7E5E4"}
        strokeWidth="1.2"
      />
      {surface === "vintage_notebook" && (
        <>
          <line x1="2" y1="9" x2="34" y2="9" stroke={stroke} strokeWidth="1" opacity="0.45" />
          <line x1="2" y1="14" x2="34" y2="14" stroke={accent} strokeWidth="0.9" opacity="0.45" />
          <line x1="2" y1="19" x2="34" y2="19" stroke={accent} strokeWidth="0.9" opacity="0.45" />
          <line x1="2" y1="24" x2="34" y2="24" stroke={accent} strokeWidth="0.9" opacity="0.45" />
          <line x1="2" y1="29" x2="34" y2="29" stroke={accent} strokeWidth="0.9" opacity="0.45" />
          <line x1="28" y1="2" x2="28" y2="34" stroke="#DC2626" strokeWidth="1.2" opacity="0.65" />
        </>
      )}
      {surface === "graph_paper" && (
        <>
          <line x1="9" y1="2" x2="9" y2="34" stroke={accent} strokeWidth="0.6" opacity="0.3" />
          <line x1="18" y1="2" x2="18" y2="34" stroke={accent} strokeWidth="1" opacity="0.55" />
          <line x1="27" y1="2" x2="27" y2="34" stroke={accent} strokeWidth="0.6" opacity="0.3" />
          <line x1="2" y1="9" x2="34" y2="9" stroke={accent} strokeWidth="0.6" opacity="0.3" />
          <line x1="2" y1="18" x2="34" y2="18" stroke={accent} strokeWidth="1" opacity="0.55" />
          <line x1="2" y1="27" x2="34" y2="27" stroke={accent} strokeWidth="0.6" opacity="0.3" />
        </>
      )}
      {surface === "dotted_journal" && (
        <>
          {[10, 18, 26].map((x) =>
            [10, 18, 26].map((y) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="1.2" fill={stroke} opacity="0.45" />
            ))
          )}
        </>
      )}
      {surface === "clean_matte" && (
        <circle cx="18" cy="18" r="4" fill={stroke} opacity="0.12" />
      )}
      {surface === "architectural_grid" && (
        <>
          <line x1="12" y1="2" x2="12" y2="34" stroke={stroke} strokeWidth="0.7" opacity="0.28" />
          <line x1="24" y1="2" x2="24" y2="34" stroke={stroke} strokeWidth="0.7" opacity="0.28" />
          <line x1="2" y1="12" x2="34" y2="12" stroke={stroke} strokeWidth="0.7" opacity="0.28" />
          <line x1="2" y1="24" x2="34" y2="24" stroke={stroke} strokeWidth="0.7" opacity="0.28" />
        </>
      )}
      {surface === "radial_halo" && (
        <circle cx="18" cy="18" r="10" fill={accent} opacity="0.28" />
      )}
      {surface === "sunset_wash" && (
        <>
          <rect x="2" y="2" width="32" height="32" rx="3" fill={accent} opacity="0.18" />
          <circle cx="26" cy="26" r="8" fill="#F59E0B" opacity="0.28" />
        </>
      )}
      {surface === "archival_parchment" && (
        <rect
          x="5"
          y="5"
          width="26"
          height="26"
          fill="none"
          stroke="#92400E"
          strokeWidth="0.9"
          strokeDasharray="2 2"
          opacity="0.45"
        />
      )}
      {surface === "horizon_stripes" && (
        <>
          <rect x="2" y="6" width="32" height="4" fill={stroke} opacity="0.12" />
          <rect x="2" y="16" width="32" height="4" fill={stroke} opacity="0.12" />
          <rect x="2" y="26" width="32" height="4" fill={stroke} opacity="0.12" />
        </>
      )}
      {surface === "islamic_lattice" && (
        <>
          <polygon
            points="18,6 30,18 18,30 6,18"
            fill="none"
            stroke={stroke}
            strokeWidth="0.9"
            opacity="0.4"
          />
          <rect
            x="10"
            y="10"
            width="16"
            height="16"
            fill="none"
            stroke={accent}
            strokeWidth="0.8"
            opacity="0.45"
          />
        </>
      )}
    </svg>
  );
};

const MotifThumbnail: React.FC<{ motif: MotifId; active: boolean }> = ({ motif, active }) => {
  const stroke = active ? "#18181B" : "#78716C";
  const accent = active ? "#1D4ED8" : "#A8A29E";

  return (
    <svg viewBox="0 0 36 36" className="w-7 h-7 shrink-0" aria-hidden="true">
      <rect
        x="1"
        y="1"
        width="34"
        height="34"
        rx="4"
        fill="none"
        stroke={active ? "#D6D3CD" : "#E7E5E4"}
        strokeWidth="1.2"
      />
      {motif === "circle_horizon" && (
        <>
          <circle cx="26" cy="9" r="3" fill={accent} />
          <line x1="5" y1="28" x2="31" y2="28" stroke={stroke} strokeWidth="1.4" />
          <path d="M 11 35 A 7 7 0 0 1 25 35 Z" fill={accent} />
        </>
      )}
      {motif === "bauhaus_arch" && (
        <>
          <path d="M 35 1 L 23 1 A 12 12 0 0 0 35 13 Z" fill={stroke} opacity="0.25" />
          <path d="M 1 35 L 1 22 A 13 13 0 0 1 14 35 Z" fill={accent} />
          <circle cx="9" cy="9" r="2.2" fill={stroke} />
        </>
      )}
      {motif === "minimal_waves" && (
        <>
          <path
            d="M 5 9 C 13 6, 23 12, 31 9"
            fill="none"
            stroke={stroke}
            strokeWidth="1.4"
          />
          <path
            d="M 1 26 C 12 22, 24 30, 35 26 L 35 35 L 1 35 Z"
            fill={accent}
            opacity="0.8"
          />
        </>
      )}
      {motif === "geometric_frame" && (
        <>
          <rect
            x="5"
            y="5"
            width="26"
            height="26"
            fill="none"
            stroke={stroke}
            strokeWidth="1.2"
            opacity="0.6"
          />
          <path d="M 5 11 L 5 5 L 11 5" fill="none" stroke={accent} strokeWidth="2" />
          <path d="M 25 5 L 31 5 L 31 11" fill="none" stroke={accent} strokeWidth="2" />
          <path d="M 5 25 L 5 31 L 11 31" fill="none" stroke={accent} strokeWidth="2" />
          <path d="M 25 31 L 31 31 L 31 25" fill="none" stroke={accent} strokeWidth="2" />
        </>
      )}
    </svg>
  );
};

export const ControlsPanel: React.FC<ControlsPanelProps> = ({
  state,
  onChange,
  onTemplateApplied,
  aiSelectedTemplateLabel = null,
  onAnalyze,
  isAnalyzing,
  onGenerateIllustrationOnly,
  isGeneratingIllustration,
  onRemoveIllustration,
  analyzeError,
  onSaveToPage,
  saveFeedback,
  onExportSvg,
  onExportPng,
  isExportingPng,
  onSharePoster,
  isSharingPng,
  shareFeedback,
  exportError,
}) => {
  const [appliedTemplateLabel, setAppliedTemplateLabel] = useState<string | null>(null);
  const templateTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (templateTimerRef.current !== null) {
        window.clearTimeout(templateTimerRef.current);
      }
    };
  }, []);

  const handleApplyTemplate = (template: PosterTemplate) => {
    onChange({ ...template.settings });
    onTemplateApplied?.(template.id);
    setAppliedTemplateLabel(template.labelAr);
    if (templateTimerRef.current !== null) {
      window.clearTimeout(templateTimerRef.current);
    }
    templateTimerRef.current = window.setTimeout(() => {
      setAppliedTemplateLabel(null);
    }, 3200);
  };

  const wordCount = countArabicWords(state.text);
  const isRecommendedCount = wordCount >= 3 && wordCount <= 18;
  const isOverLimit = wordCount > 18;
  const hasText = state.text.trim().length > 0;

  return (
    <aside
      aria-label="أدوات تخصيص الملصق"
      className="bg-white border border-[#E5E2D9] rounded-2xl p-5 sm:p-6 flex flex-col gap-5"
    >
      {/* 1. Text & Attribution */}
      <div className="flex flex-col gap-3.5">
        <div>
          <div className="flex items-baseline justify-between gap-2 mb-2">
            <label
              htmlFor="poster-text"
              className="text-sm font-semibold text-stone-900"
            >
              النص العربي أو الآية القرآنية
            </label>
            <span
              className={`text-xs tabular-nums ${
                wordCount === 0
                  ? "text-stone-400"
                  : isRecommendedCount
                  ? "text-stone-500"
                  : isOverLimit
                  ? "text-amber-700 font-medium"
                  : "text-stone-500"
              }`}
            >
              {wordCount} كلمة · الموصى به ٣–١٨
            </span>
          </div>

          <textarea
            id="poster-text"
            dir="rtl"
            rows={3}
            value={state.text}
            onChange={(e) => onChange({ text: e.target.value })}
            placeholder="اكتب هنا..."
            className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-3 text-base leading-relaxed text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:bg-white focus:outline-none transition-colors resize-none"
          />
          {isOverLimit && (
            <p className="mt-1.5 text-xs text-amber-700">
              النص طويل نسبياً؛ يُفضّل اختصاره أو تصغير حجم الخط للحفاظ على المساحة البيضاء.
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="poster-attribution"
            className="block text-xs font-medium text-stone-600 mb-1.5"
          >
            القائل / الشاعر / اسم السورة (اختياري)
          </label>
          <input
            id="poster-attribution"
            type="text"
            dir="rtl"
            value={state.attribution}
            onChange={(e) => onChange({ attribution: e.target.value })}
            placeholder="اكتب القائل أو اسم السورة..."
            className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:bg-white focus:outline-none transition-colors"
          />
        </div>

        <button
          type="button"
          onClick={onAnalyze}
          disabled={isAnalyzing || isGeneratingIllustration || !hasText}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-3 text-sm font-semibold text-white hover:bg-stone-800 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>جارٍ تحليل المعنى...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>توليد تلقائي حسب المعنى ✨</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onGenerateIllustrationOnly}
          disabled={isAnalyzing || isGeneratingIllustration || !hasText}
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-[#FAF9F6] px-4 py-2.5 text-xs font-semibold text-stone-800 hover:bg-stone-100 hover:border-stone-400 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap"
        >
          {isGeneratingIllustration ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>جارٍ ابتكار رسم رقيق يناسب الخلفية...</span>
            </>
          ) : (
            <>
              <Wand2 className="w-3.5 h-3.5 text-amber-700" />
              <span>توليد رسم رقيق يناسب الخلفية والكلام</span>
            </>
          )}
        </button>

        {state.aiIllustration && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-xs">
            <span className="text-stone-700 truncate">
              الرسم الرقيق:{" "}
              <strong className="font-semibold text-stone-900">
                {state.aiIllustration.titleAr}
              </strong>
            </span>
            <button
              type="button"
              onClick={onRemoveIllustration}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-3 h-3" />
              <span>إلغاء الرسم</span>
            </button>
          </div>
        )}

        {analyzeError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 leading-relaxed"
          >
            {analyzeError}
          </div>
        )}
      </div>

      <hr className="border-stone-200/80" />

      {/* 1.5. Ready-made Templates (قوالب جاهزة) */}
      <div>
        <div className="flex items-baseline justify-between mb-2.5">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-900">
            <LayoutTemplate className="w-4 h-4 text-stone-700" />
            <span>قوالب جاهزة</span>
          </span>
          <span className="text-[11px] text-stone-500">
            تنسيقات متكاملة تملأ الإعدادات تلقائياً
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {POSTER_TEMPLATES.map((template) => {
            const s = template.settings;
            const active =
              state.paletteId === s.paletteId &&
              state.aspectRatio === s.aspectRatio &&
              state.motif === s.motif &&
              state.fontFamily === s.fontFamily &&
              Math.abs(state.fontScale - s.fontScale) < 0.01 &&
              state.layoutStyle === s.layoutStyle &&
              state.surfaceStyle === s.surfaceStyle &&
              state.vignette === s.vignette &&
              (state.visualEffect ?? "none") === s.visualEffect;
            return (
              <button
                key={template.id}
                type="button"
                onClick={() => handleApplyTemplate(template)}
                aria-pressed={active}
                title={template.subtitleAr}
                className={`relative flex items-center gap-2.5 rounded-xl border px-2.5 py-2 text-right transition-all cursor-pointer ${
                  active
                    ? "border-stone-900 bg-stone-50 ring-1 ring-stone-900"
                    : "border-stone-200 bg-white hover:border-stone-300"
                }`}
              >
                <TemplateThumbnail template={template} />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold text-stone-900 truncate">
                    {template.labelAr}
                  </span>
                  <span className="block text-[10px] text-stone-500 truncate mt-0.5">
                    {template.subtitleAr}
                  </span>
                </span>
                {active && (
                  <Check
                    className="w-3.5 h-3.5 text-stone-900 shrink-0"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
        {(appliedTemplateLabel || aiSelectedTemplateLabel) && (
          <p
            role="status"
            className="mt-2 text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5 flex items-center gap-1.5"
          >
            <Check className="w-3.5 h-3.5 shrink-0 text-emerald-700" />
            <span>
              {appliedTemplateLabel
                ? `تم تطبيق قالب «${appliedTemplateLabel}» وتعبئة إعدادات التصميم تلقائياً.`
                : `اختار الذكاء الاصطناعي قالب «${aiSelectedTemplateLabel}» بشكل متنوع بدون تكرار.`}
            </span>
          </p>
        )}
      </div>

      {/* 2. Layout Style */}
      <div>
        <span className="block text-sm font-semibold text-stone-900 mb-2.5">
          شكل العرض
        </span>
        <div className="grid grid-cols-2 gap-2.5">
          {LAYOUT_STYLES.map((layout) => {
            const active = state.layoutStyle === layout.id;
            return (
              <button
                key={layout.id}
                type="button"
                onClick={() => onChange({ layoutStyle: layout.id as LayoutStyleId })}
                aria-pressed={active}
                className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-right transition-all cursor-pointer ${
                  active
                    ? "border-stone-900 bg-stone-50 ring-1 ring-stone-900"
                    : "border-stone-200 bg-white hover:border-stone-300"
                }`}
              >
                <LayoutThumbnail layout={layout.id} active={active} />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold text-stone-900 truncate">
                    {layout.labelAr}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Surface / Paper Style (10 backgrounds) */}
      <div>
        <div className="flex items-baseline justify-between mb-2.5">
          <span className="text-sm font-semibold text-stone-900">
            خلفية الورق والتسطير
          </span>
          <span className="text-[11px] text-stone-500 tabular-nums">
            {SURFACE_STYLES.length} خلفيات متنوعة
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {SURFACE_STYLES.map((surface) => {
            const active = state.surfaceStyle === surface.id;
            return (
              <button
                key={surface.id}
                type="button"
                onClick={() => onChange({ surfaceStyle: surface.id as SurfaceStyleId })}
                aria-pressed={active}
                title={surface.descAr}
                className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-right transition-all cursor-pointer ${
                  active
                    ? "border-stone-900 bg-stone-50 ring-1 ring-stone-900"
                    : "border-stone-200 bg-white hover:border-stone-300"
                }`}
              >
                <SurfaceThumbnail surface={surface.id} active={active} />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold text-stone-900 truncate">
                    {surface.labelAr}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Color Palette (6 palettes) */}
      <div>
        <span className="block text-sm font-semibold text-stone-900 mb-2.5">
          لوحة الألوان
        </span>
        <div className="grid grid-cols-2 gap-2">
          {PALETTE_LIST.map((palette) => {
            const active = state.paletteId === palette.id;
            return (
              <button
                key={palette.id}
                type="button"
                onClick={() => onChange({ paletteId: palette.id as PaletteId })}
                aria-pressed={active}
                className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-right transition-all cursor-pointer ${
                  active
                    ? "border-stone-900 bg-stone-50 ring-1 ring-stone-900"
                    : "border-stone-200 bg-white hover:border-stone-300"
                }`}
              >
                <span className="flex items-center -space-x-1 space-x-reverse shrink-0">
                  <span
                    className="w-4 h-4 rounded-full border border-black/15"
                    style={{ backgroundColor: palette.background }}
                  />
                  <span
                    className="w-4 h-4 rounded-full border border-black/10"
                    style={{ backgroundColor: palette.primaryAccent }}
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold text-stone-900 truncate">
                    {palette.nameAr}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Aspect Ratio */}
      <div>
        <span className="block text-sm font-semibold text-stone-900 mb-2.5">
          أبعاد الملصق
        </span>
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F3F1EC] rounded-xl">
          {ASPECT_RATIO_LIST.map((ratio) => {
            const active = state.aspectRatio === ratio.id;
            return (
              <button
                key={ratio.id}
                type="button"
                onClick={() => onChange({ aspectRatio: ratio.id as AspectRatioId })}
                aria-pressed={active}
                className={`py-2 px-2 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-white text-stone-900 shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                <span>{ratio.labelAr}</span>
                <span className="mr-1 text-[11px] opacity-70 tabular-nums">
                  ({ratio.ratioLabel})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 6. Geometric Motif */}
      <div>
        <span className="block text-sm font-semibold text-stone-900 mb-2.5">
          الشكل الهندسي
        </span>
        <div className="grid grid-cols-2 gap-2.5">
          {MOTIFS.map((motif) => {
            const active = state.motif === motif.id;
            return (
              <button
                key={motif.id}
                type="button"
                onClick={() => onChange({ motif: motif.id as MotifId })}
                aria-pressed={active}
                className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-right transition-all cursor-pointer ${
                  active
                    ? "border-stone-900 bg-stone-50 ring-1 ring-stone-900"
                    : "border-stone-200 bg-white hover:border-stone-300"
                }`}
              >
                <MotifThumbnail motif={motif.id} active={active} />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold text-stone-900 truncate">
                    {motif.labelAr}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 7. Font Family */}
      <div>
        <span className="block text-sm font-semibold text-stone-900 mb-2.5">
          الخط العربي
        </span>
        <div className="grid grid-cols-2 gap-2">
          {FONT_LIST.map((font, index) => {
            const active = state.fontFamily === font.id;
            const isOddLast =
              FONT_LIST.length % 2 === 1 && index === FONT_LIST.length - 1;
            return (
              <button
                key={font.id}
                type="button"
                onClick={() => onChange({ fontFamily: font.id as FontFamilyId })}
                aria-pressed={active}
                className={`rounded-xl border px-3 py-2.5 text-center transition-all cursor-pointer ${
                  isOddLast ? "col-span-2" : ""
                } ${
                  active
                    ? "border-stone-900 bg-stone-50 ring-1 ring-stone-900"
                    : "border-stone-200 bg-white hover:border-stone-300"
                }`}
              >
                <span
                  className="block text-base text-stone-900 leading-tight"
                  style={{ fontFamily: font.cssFamily, fontWeight: font.weight }}
                >
                  {font.labelAr}
                </span>
                <span className="block text-[11px] text-stone-500 mt-1 truncate">
                  {font.styleNoteAr}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 8. Font Scale Slider */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label
            htmlFor="font-scale-slider"
            className="text-sm font-semibold text-stone-900"
          >
            مقياس حجم الخط
          </label>
          <div className="flex items-center gap-2">
            {Math.abs(state.fontScale - 1) > 0.01 && (
              <button
                type="button"
                onClick={() => onChange({ fontScale: 1.0 })}
                className="text-[11px] font-medium text-stone-500 hover:text-stone-900 underline cursor-pointer"
              >
                الافتراضي
              </button>
            )}
            <span className="text-xs font-semibold text-stone-800 tabular-nums" dir="ltr">
              {Math.round(state.fontScale * 100)}% ({state.fontScale.toFixed(2)}x)
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5" dir="ltr">
          <button
            type="button"
            aria-label="تصغير حجم الخط"
            onClick={() =>
              onChange({
                fontScale: Math.max(
                  0.55,
                  Math.round((state.fontScale - 0.05) * 100) / 100
                ),
              })
            }
            disabled={state.fontScale <= 0.55}
            className="w-7 h-7 rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 hover:text-stone-900 disabled:opacity-40 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>

          <input
            id="font-scale-slider"
            type="range"
            dir="ltr"
            min={0.55}
            max={1.6}
            step={0.05}
            value={Math.min(1.6, Math.max(0.55, state.fontScale))}
            onChange={(e) => onChange({ fontScale: parseFloat(e.target.value) })}
            className="studio-slider flex-1 cursor-pointer"
          />

          <button
            type="button"
            aria-label="تكبير حجم الخط"
            onClick={() =>
              onChange({
                fontScale: Math.min(
                  1.6,
                  Math.round((state.fontScale + 0.05) * 100) / 100
                ),
              })
            }
            disabled={state.fontScale >= 1.6}
            className="w-7 h-7 rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 hover:text-stone-900 disabled:opacity-40 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex justify-between text-[11px] text-stone-400 mt-1.5 px-9 tabular-nums" dir="ltr">
          <span>0.55x</span>
          <span>1.0x</span>
          <span>1.60x</span>
        </div>
      </div>

      {/* 8.5. Vignette Effect Toggle */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2.5">
        <div className="min-w-0">
          <span className="block text-sm font-semibold text-stone-900">
            تأثير تدرج ضوئي (Vignette)
          </span>
          <span className="block text-[11px] text-stone-500 mt-0.5">
            إطار ظلي خفيف حول الحواف لتعزيز التركيز
          </span>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={state.vignette}
          aria-label="تفعيل تأثير تدرج ضوئي"
          onClick={() => onChange({ vignette: !state.vignette })}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900 ${
            state.vignette ? "bg-stone-900" : "bg-stone-300"
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
              state.vignette ? "-translate-x-6" : "-translate-x-1"
            }`}
          />
        </button>
      </div>

      {/* 8.6. Visual Effects (تأثيرات بصرية) */}
      <div>
        <div className="flex items-baseline justify-between mb-2">
          <span className="text-sm font-semibold text-stone-900">
            تأثيرات بصرية
          </span>
          <span className="text-[11px] text-stone-500">
            ملمس طباعة فني فوق الملصق
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {VISUAL_EFFECTS.map((effect) => {
            const active = (state.visualEffect ?? "none") === effect.id;
            return (
              <button
                key={effect.id}
                type="button"
                onClick={() => onChange({ visualEffect: effect.id as VisualEffectId })}
                aria-pressed={active}
                title={effect.descAr}
                className={`rounded-xl border px-3 py-2.5 text-center transition-all cursor-pointer ${
                  active
                    ? "border-stone-900 bg-stone-50 ring-1 ring-stone-900"
                    : "border-stone-200 bg-white hover:border-stone-300"
                }`}
              >
                <span className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-stone-900 leading-tight">
                  {effect.id === "gold_leaf" && (
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 border border-amber-700/40"
                      style={{
                        background:
                          "linear-gradient(135deg, #9E711E 0%, #FFF3B0 50%, #C9982E 100%)",
                      }}
                      aria-hidden="true"
                    />
                  )}
                  <span>{effect.labelAr}</span>
                </span>
                <span className="block text-[10px] text-stone-500 mt-1 truncate">
                  {effect.descAr}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 8.7. App Short Link Signature Toggle & Editable Short Link */}
      <div className="rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2.5 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="block text-sm font-semibold text-stone-900">
              رابط التطبيق القصير أسفل التصميم
            </span>
            <span className="block text-[11px] text-stone-500 mt-0.5">
              يظهر بوضوح في الركن السفلي بعيداً عن الوسط
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={state.showAppLink}
            aria-label="إظهار رابط التطبيق أسفل التصميم"
            onClick={() => onChange({ showAppLink: !state.showAppLink })}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900 ${
              state.showAppLink ? "bg-stone-900" : "bg-stone-300"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                state.showAppLink ? "-translate-x-6" : "-translate-x-1"
              }`}
            />
          </button>
        </div>

        {state.showAppLink && (
          <div className="relative">
            <label htmlFor="poster-short-link" className="sr-only">
              نص الرابط القصير أسفل التصميم
            </label>
            <Link2 className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="poster-short-link"
              type="text"
              dir="ltr"
              value={state.shortLinkText}
              onChange={(e) => onChange({ shortLinkText: e.target.value })}
              placeholder={getDefaultShortDisplayLink()}
              className="w-full rounded-lg border border-stone-200 bg-white pl-8 pr-3 py-1.5 text-xs font-medium text-stone-800 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none"
            />
          </div>
        )}
      </div>

      <hr className="border-stone-200/80" />

      {/* 9. Save, Export & Share Actions */}
      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onSaveToPage}
          disabled={!hasText}
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-stone-900 bg-stone-900/5 px-4 py-2.5 text-sm font-semibold text-stone-900 hover:bg-stone-900/10 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap"
        >
          <BookmarkPlus className="w-4 h-4" />
          <span>حفظ التصميم في صفحتي</span>
        </button>

        {saveFeedback && (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-900 flex items-center gap-2"
          >
            <Check className="w-3.5 h-3.5 shrink-0 text-emerald-700" />
            <span>{saveFeedback}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onExportPng}
            disabled={isExportingPng || !hasText}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap"
          >
            {isExportingPng ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جارٍ التصدير...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>تحميل PNG عالي الدقة</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onExportSvg}
            disabled={!hasText}
            className="flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm font-semibold text-stone-900 hover:bg-stone-50 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap"
          >
            <FileCode2 className="w-4 h-4" />
            <span>تحميل SVG</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onSharePoster}
          disabled={isSharingPng || !hasText}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-800 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap"
        >
          {isSharingPng ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>جارٍ فتح المشاركة...</span>
            </>
          ) : (
            <>
              <Share2 className="w-4 h-4" />
              <span>مشاركة الصورة</span>
            </>
          )}
        </button>

        {shareFeedback && (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 flex items-center gap-2"
          >
            <Check className="w-3.5 h-3.5 shrink-0 text-emerald-700" />
            <span>{shareFeedback}</span>
          </div>
        )}

        {exportError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
          >
            {exportError}
          </div>
        )}
      </div>
    </aside>
  );
};
