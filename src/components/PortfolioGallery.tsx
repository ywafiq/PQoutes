import React from "react";
import { ArrowUpLeft, Bookmark, Check, Trash2 } from "lucide-react";
import {
  ASPECT_RATIOS,
  CATEGORY_LABELS_AR,
  LAYOUT_STYLES,
  SavedUserArtwork,
  SURFACE_STYLES,
} from "../lib/posterConfig";
import { PosterState } from "../lib/posterRenderer";
import { PosterSvg } from "./PosterSvg";

interface PortfolioGalleryProps {
  works: SavedUserArtwork[];
  activeWorkId: string | null;
  defaultShortLink: string;
  onSelectWork: (artwork: SavedUserArtwork) => void;
  onDeleteWork: (id: string) => void;
}

export const PortfolioGallery: React.FC<PortfolioGalleryProps> = ({
  works,
  activeWorkId,
  defaultShortLink,
  onSelectWork,
  onDeleteWork,
}) => {
  return (
    <section
      aria-labelledby="portfolio-gallery-heading"
      className="mt-12 sm:mt-16 pt-10 border-t border-[#E5E2D9]"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
        <div>
          <h2
            id="portfolio-gallery-heading"
            className="text-xl sm:text-2xl font-bold text-stone-900 font-amiri"
          >
            أعمالي المحفوظة
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            تُحفظ هنا تصاميمك التي أنشأتها فقط على صفحتك — اضغط «استعراض» لتحميل التصميم وتعديله في أي وقت.
          </p>
        </div>
        <span className="text-xs text-stone-500 tabular-nums shrink-0">
          {works.length} {works.length === 1 ? "تصميم محفوظ" : "تصاميم محفوظة"}
        </span>
      </div>

      {works.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-[#FAF9F6] px-6 py-12 text-center">
          <div className="w-10 h-10 rounded-full bg-white border border-stone-200 flex items-center justify-center mx-auto mb-3 text-stone-500">
            <Bookmark className="w-4 h-4" />
          </div>
          <p className="text-sm font-semibold text-stone-800">
            لا توجد تصاميم محفوظة في صفحتك بعد
          </p>
          <p className="mt-1 text-xs text-stone-500 max-w-md mx-auto leading-relaxed">
            اكتب نصك الخاص في لوحة التحكم واختر الخلفية والتنسيق المناسبين، ثم اضغط «حفظ التصميم في صفحتي» ليظهر هنا.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {works.map((item) => {
            const isActive = activeWorkId === item.id;
            const ratio = ASPECT_RATIOS[item.aspectRatio];
            const layoutSpec = LAYOUT_STYLES.find((l) => l.id === item.layoutStyle);
            const surfaceSpec = SURFACE_STYLES.find((s) => s.id === item.surfaceStyle);

            const posterPreviewState: PosterState = {
              text: item.text,
              attribution: item.attribution,
              paletteId: item.paletteId,
              aspectRatio: item.aspectRatio,
              motif: item.motif,
              fontFamily: item.fontFamily,
              fontScale: item.fontScale,
              layoutStyle: item.layoutStyle,
              surfaceStyle: item.surfaceStyle,
              vignette: item.vignette,
              visualEffect: item.visualEffect ?? "none",
              aiIllustration: item.aiIllustration ?? null,
              showAppLink: item.showAppLink,
              shortLinkText: item.shortLinkText ?? defaultShortLink,
            };

            const thumbSizeClass =
              item.aspectRatio === "4:5"
                ? "h-full w-auto"
                : item.aspectRatio === "5:4"
                ? "w-full max-w-[260px] h-auto"
                : "h-full max-h-[225px] w-auto";

            const trimmedTitle = item.text.trim();
            const cardTitle =
              trimmedTitle.length > 42
                ? `${trimmedTitle.slice(0, 42)}...`
                : trimmedTitle;

            return (
              <article
                key={item.id}
                className={`group rounded-2xl bg-white border transition-colors overflow-hidden flex flex-col ${
                  isActive
                    ? "border-stone-900 ring-1 ring-stone-900"
                    : "border-[#E5E2D9] hover:border-stone-300"
                }`}
              >
                {/* Neutral Gallery Thumbnail Mat */}
                <div className="bg-[#ECE8DF] px-6 py-6 h-[270px] flex items-center justify-center border-b border-[#E5E2D9]">
                  <div
                    className={`${thumbSizeClass} shadow-[0_14px_34px_-10px_rgba(24,24,27,0.22)] ring-1 ring-black/5 bg-white transition-transform duration-200 ease-out group-hover:scale-[1.02]`}
                    style={{ aspectRatio: `${ratio.width} / ${ratio.height}` }}
                  >
                    <PosterSvg state={posterPreviewState} className="w-full h-full" />
                  </div>
                </div>

                {/* Clean Editorial Card Footer */}
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <h3 className="text-base font-bold text-stone-900 leading-snug">
                      {cardTitle}
                    </h3>
                    {item.attribution.trim() && (
                      <p className="mt-1 text-xs text-stone-600 truncate">
                        {item.attribution.trim()}
                      </p>
                    )}
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-stone-500">
                      {item.category && (
                        <>
                          <span>{CATEGORY_LABELS_AR[item.category]}</span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      {layoutSpec && (
                        <>
                          <span>{layoutSpec.labelAr}</span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      {surfaceSpec && (
                        <>
                          <span>{surfaceSpec.labelAr}</span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span className="tabular-nums" dir="ltr">
                        {ratio.ratioLabel}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectWork(item)}
                      className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                        isActive
                          ? "bg-stone-900 text-white hover:bg-stone-800"
                          : "border border-stone-300 bg-white text-stone-900 hover:bg-stone-50 hover:border-stone-400"
                      }`}
                    >
                      {isActive ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>قيد الاستعراض</span>
                        </>
                      ) : (
                        <>
                          <ArrowUpLeft className="w-4 h-4" />
                          <span>استعراض</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteWork(item.id)}
                      aria-label="حذف هذا التصميم من صفحتي"
                      title="حذف التصميم"
                      className="inline-flex items-center justify-center rounded-xl border border-stone-200 bg-white p-2.5 text-stone-500 hover:text-red-700 hover:border-red-200 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
