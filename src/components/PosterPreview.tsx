import React, { useEffect, useState } from "react";
import { Check, Sparkles, X } from "lucide-react";
import { visibleArabicLength } from "../lib/arabicBalance";
import {
  ASPECT_RATIOS,
  CATEGORY_LABELS_AR,
  COLOR_PALETTES,
  FONTS,
  LAYOUT_STYLES,
  PosterCategory,
  SURFACE_STYLES,
} from "../lib/posterConfig";
import {
  ComputedPosterLayout,
  computePosterLayout,
  PosterState,
  resolveEffectiveLineHeightMultiplier,
} from "../lib/posterRenderer";
import { PosterSvg } from "./PosterSvg";

interface AnalysisInfo {
  category: PosterCategory;
  mood: string;
}

interface PosterPreviewProps {
  state: PosterState;
  analysis: AnalysisInfo | null;
  illustrationPromptPending?: boolean;
  onKeepIllustration?: () => void;
  onRemoveIllustration?: () => void;
}

/**
 * Smart text distribution for PosterPreview.
 * Incorporates optical font-size-adjust consistency across font families (Amiri, Cairo, Readex Pro, Naskh)
 * and computes automatic weight-proportional + length-aware vertical line spacing.
 */
export function distributePosterTextLayout(state: PosterState): ComputedPosterLayout {
  const fontSpec = FONTS[state.fontFamily];
  const trimmed = state.text.trim() || "اكتب هنا";
  const baseMultiplier = resolveEffectiveLineHeightMultiplier(state, trimmed);
  const initialLayout = computePosterLayout(state, {
    lineHeightMultiplierOverride: baseMultiplier,
  });

  if (state.fontFamily !== "Noto Naskh Arabic") {
    // Ensure bold weights (>= 700) maintain sufficient line clearance when wrapping into many lines
    if (fontSpec.weight >= 700 && initialLayout.lines.length >= 5) {
      const boldMinMultiplier = Math.max(baseMultiplier, 1.56);
      if (boldMinMultiplier > baseMultiplier + 0.01) {
        return computePosterLayout(state, {
          lineHeightMultiplierOverride: boldMinMultiplier,
        });
      }
    }
    return initialLayout;
  }

  const totalChars = visibleArabicLength(trimmed.replace(/\s+/g, " "));
  const lineCount = initialLayout.lines.length;

  // Extra vertical breathing room when classic Naskh wraps into multiple dense lines
  let adaptiveMultiplier = baseMultiplier;
  if (lineCount >= 7 || totalChars >= 180) {
    adaptiveMultiplier = Math.max(adaptiveMultiplier, 1.88);
  } else if (lineCount >= 5 || totalChars >= 110) {
    adaptiveMultiplier = Math.max(adaptiveMultiplier, 1.8);
  } else if (lineCount >= 3 || totalChars >= 45) {
    adaptiveMultiplier = Math.max(adaptiveMultiplier, 1.7);
  }

  if (adaptiveMultiplier <= baseMultiplier + 0.01) {
    return initialLayout;
  }

  return computePosterLayout(state, {
    lineHeightMultiplierOverride: adaptiveMultiplier,
  });
}

export const PosterPreview: React.FC<PosterPreviewProps> = ({
  state,
  analysis,
  illustrationPromptPending = false,
  onKeepIllustration,
  onRemoveIllustration,
}) => {
  const [, setFontVersion] = useState(0);

  const ratio = ASPECT_RATIOS[state.aspectRatio];
  const palette = COLOR_PALETTES[state.paletteId];
  const font = FONTS[state.fontFamily];
  const layoutSpec = LAYOUT_STYLES.find((l) => l.id === state.layoutStyle);
  const surfaceSpec = SURFACE_STYLES.find((s) => s.id === state.surfaceStyle);

  useEffect(() => {
    if (typeof document === "undefined" || !("fonts" in document)) return;
    let active = true;
    const bump = () => {
      if (active) setFontVersion((v) => v + 1);
    };
    const sample = state.text.trim() || "أبجد هوز";
    document.fonts
      .load(`${font.weight} 48px "${font.id}"`, sample)
      .then(bump)
      .catch(() => {});
    document.fonts.ready.then(bump).catch(() => {});
    document.fonts.addEventListener?.("loadingdone", bump);
    return () => {
      active = false;
      document.fonts.removeEventListener?.("loadingdone", bump);
    };
  }, [font.id, font.weight, state.text]);

  const distributedLayout = distributePosterTextLayout(state);

  const exportWidth = ratio.width * 3;
  const exportHeight = ratio.height * 3;

  const frameSizeClass =
    state.aspectRatio === "4:5"
      ? "w-full max-w-[440px]"
      : state.aspectRatio === "5:4"
      ? "w-full max-w-[600px]"
      : "w-full max-w-[510px]";

  return (
    <section
      aria-label="معاينة الملصق"
      className="flex flex-col items-center justify-center rounded-2xl bg-[#ECE8DF] border border-[#DFDBD0] p-6 sm:p-10 lg:min-h-[680px]"
    >
      <div className="w-full flex flex-col items-center justify-center">
        <div
          className={`${frameSizeClass} transition-all duration-200 ease-out shadow-[0_24px_60px_-15px_rgba(24,24,27,0.18)] ring-1 ring-black/5 bg-white`}
          style={{ aspectRatio: `${ratio.width} / ${ratio.height}` }}
        >
          <PosterSvg state={state} layout={distributedLayout} className="w-full h-full" />
        </div>

        {/* Inline prompt asking the user whether to keep or cancel the AI delicate drawing */}
        {state.aiIllustration && illustrationPromptPending && (
          <div
            role="region"
            aria-label="تأكيد الرسم الرقيق بالذكاء الاصطناعي"
            className="mt-5 w-full max-w-[510px] rounded-xl border border-stone-300 bg-white/95 px-4 py-3 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 text-xs text-stone-800 leading-relaxed">
              <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                أضاف الذكاء الاصطناعي رسماً رقيقاً يناسب الكلام والخلفية (
                <strong className="font-semibold text-stone-900">
                  {state.aiIllustration.titleAr}
                </strong>
                ). هل تود الإبقاء عليه أم إلغاءه؟
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              {onKeepIllustration && (
                <button
                  type="button"
                  onClick={onKeepIllustration}
                  className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>إبقاء الرسم</span>
                </button>
              )}
              {onRemoveIllustration && (
                <button
                  type="button"
                  onClick={onRemoveIllustration}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>إلغاء الرسم</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Clean unboxed editorial metadata caption */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-stone-600 tabular-nums">
          <span>
            {ratio.width} × {ratio.height} بكسل
          </span>
          <span aria-hidden="true">·</span>
          <span>
            تصدير 3x ({exportWidth} × {exportHeight})
          </span>
          <span aria-hidden="true">·</span>
          <span>{palette.nameAr}</span>
          {layoutSpec && (
            <>
              <span aria-hidden="true">·</span>
              <span>{layoutSpec.labelAr}</span>
            </>
          )}
          {surfaceSpec && (
            <>
              <span aria-hidden="true">·</span>
              <span>{surfaceSpec.labelAr}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span
            style={{
              fontFamily: font.cssFamily,
              fontWeight: font.weight,
              fontSizeAdjust: String(font.sizeAdjust),
            }}
            className="text-stone-800"
            title={font.styleNoteAr}
          >
            خط {font.labelAr}
          </span>
          {analysis && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-stone-900 font-medium">
                {CATEGORY_LABELS_AR[analysis.category]} ({analysis.mood})
              </span>
            </>
          )}
        </div>
      </div>
    </section>
  );
};
