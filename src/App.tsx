import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { ControlsPanel } from "./components/ControlsPanel";
import { PortfolioGallery } from "./components/PortfolioGallery";
import { PosterPreview } from "./components/PosterPreview";
import { ShareModal } from "./components/ShareModal";
import {
  AiIllustrationSpec,
  AspectRatioId,
  FontFamilyId,
  LayoutStyleId,
  MotifId,
  PaletteId,
  POSTER_TEMPLATES,
  PosterCategory,
  SavedUserArtwork,
  SurfaceStyleId,
  VisualEffectId,
} from "./lib/posterConfig";
import {
  exportPosterPng,
  exportPosterSvg,
  getDefaultShortDisplayLink,
  getPublicAppUrl,
  PosterState,
  tryNativeSharePoster,
} from "./lib/posterRenderer";

interface AnalyzeApiResponse {
  category: PosterCategory;
  mood: string;
  templateId?: string;
  templateLabelAr?: string;
  paletteId: PaletteId;
  aspectRatio?: AspectRatioId;
  motif: MotifId;
  suggestedFont: FontFamilyId;
  fontScale?: number;
  layoutStyle?: LayoutStyleId;
  surfaceStyle?: SurfaceStyleId;
  vignette?: boolean;
  visualEffect?: VisualEffectId;
  illustration?: AiIllustrationSpec;
  error?: string;
}

const SAVED_WORKS_STORAGE_KEY = "arabic_poster_saved_works_v1";

function createBlankState(shortLinkText = ""): PosterState {
  return {
    text: "",
    attribution: "",
    paletteId: "calm_blue",
    aspectRatio: "1:1",
    motif: "circle_horizon",
    fontFamily: "Amiri",
    fontScale: 1.0,
    layoutStyle: "editorial_modern",
    surfaceStyle: "vintage_notebook",
    vignette: false,
    visualEffect: "none",
    aiIllustration: null,
    showAppLink: true,
    shortLinkText,
  };
}

function loadSavedWorks(): SavedUserArtwork[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SAVED_WORKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedUserArtwork[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [posterState, setPosterState] = useState<PosterState>(() => createBlankState(""));
  const [savedWorks, setSavedWorks] = useState<SavedUserArtwork[]>(loadSavedWorks);
  const [activeWorkId, setActiveWorkId] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<{
    category: PosterCategory;
    mood: string;
  } | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGeneratingIllustration, setIsGeneratingIllustration] = useState(false);
  const [illustrationPromptPending, setIllustrationPromptPending] = useState(false);
  const [usedTemplateIds, setUsedTemplateIds] = useState<string[]>([]);
  const [aiSelectedTemplateLabel, setAiSelectedTemplateLabel] = useState<string | null>(null);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [isSharingPng, setIsSharingPng] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [resolvedShortLink, setResolvedShortLink] = useState<string>(
    getDefaultShortDisplayLink
  );

  const feedbackTimerRef = useRef<number | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  // Persist user's saved artworks in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_WORKS_STORAGE_KEY, JSON.stringify(savedWorks));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedWorks]);

  // Fetch a real short URL once on mount so the bottom-corner link is crisp and short
  useEffect(() => {
    let cancelled = false;
    const publicUrl = getPublicAppUrl();

    fetch("/api/shorten", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: publicUrl }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { displayLink?: string } | null) => {
        if (cancelled || !data?.displayLink) return;
        setResolvedShortLink(data.displayLink);
        setPosterState((prev) =>
          prev.shortLinkText.trim()
            ? prev
            : { ...prev, shortLinkText: data.displayLink! }
        );
      })
      .catch(() => {
        // Fallback already handled via getDefaultShortDisplayLink()
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const showShareFeedback = (message: string) => {
    setShareFeedback(message);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setShareFeedback(null);
    }, 4500);
  };

  const showSaveFeedback = (message: string) => {
    setSaveFeedback(message);
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      setSaveFeedback(null);
    }, 3500);
  };

  const recordUsedTemplateId = (templateId: string) => {
    setUsedTemplateIds((prev) => {
      const next = prev.includes(templateId) ? prev : [...prev, templateId];
      return next.length >= POSTER_TEMPLATES.length ? [templateId] : next;
    });
  };

  const handlePatchState = (patch: Partial<PosterState>) => {
    setPosterState((prev) => ({ ...prev, ...patch }));
    setActiveWorkId(null);
    setAiSelectedTemplateLabel(null);
    if (patch.text !== undefined) {
      setAnalyzeError(null);
    }
  };

  const handleSaveToPage = () => {
    const trimmed = posterState.text.trim();
    if (!trimmed) return;

    const newWork: SavedUserArtwork = {
      id: `work-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
      text: posterState.text,
      attribution: posterState.attribution,
      paletteId: posterState.paletteId,
      aspectRatio: posterState.aspectRatio,
      motif: posterState.motif,
      fontFamily: posterState.fontFamily,
      fontScale: posterState.fontScale,
      layoutStyle: posterState.layoutStyle,
      surfaceStyle: posterState.surfaceStyle,
      vignette: posterState.vignette,
      visualEffect: posterState.visualEffect,
      aiIllustration: posterState.aiIllustration,
      showAppLink: posterState.showAppLink,
      shortLinkText: posterState.shortLinkText,
      category: analysis?.category,
      mood: analysis?.mood,
    };

    setSavedWorks((prev) => [newWork, ...prev]);
    setActiveWorkId(newWork.id);
    showSaveFeedback("تم حفظ تصميمك في قسم «أعمالي المحفوظة» أسفل الصفحة.");
  };

  const handleSelectWork = (artwork: SavedUserArtwork) => {
    setPosterState({
      text: artwork.text,
      attribution: artwork.attribution,
      paletteId: artwork.paletteId,
      aspectRatio: artwork.aspectRatio,
      motif: artwork.motif,
      fontFamily: artwork.fontFamily,
      fontScale: artwork.fontScale,
      layoutStyle: artwork.layoutStyle,
      surfaceStyle: artwork.surfaceStyle,
      vignette: artwork.vignette,
      visualEffect: artwork.visualEffect ?? "none",
      aiIllustration: artwork.aiIllustration ?? null,
      showAppLink: artwork.showAppLink,
      shortLinkText: artwork.shortLinkText ?? resolvedShortLink,
    });
    setActiveWorkId(artwork.id);
    setIllustrationPromptPending(false);
    setAnalysis(
      artwork.category && artwork.mood
        ? { category: artwork.category, mood: artwork.mood }
        : null
    );
    setAnalyzeError(null);
    setExportError(null);
    setShareFeedback(null);

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  const handleDeleteWork = (id: string) => {
    setSavedWorks((prev) => prev.filter((item) => item.id !== id));
    if (activeWorkId === id) {
      setActiveWorkId(null);
    }
  };

  const handleReset = () => {
    setPosterState(createBlankState(posterState.shortLinkText || resolvedShortLink));
    setActiveWorkId(null);
    setAnalysis(null);
    setAiSelectedTemplateLabel(null);
    setIllustrationPromptPending(false);
    setAnalyzeError(null);
    setExportError(null);
    setShareFeedback(null);
    setSaveFeedback(null);
  };

  const handleKeepIllustration = () => {
    setIllustrationPromptPending(false);
  };

  const handleRemoveIllustration = () => {
    setPosterState((prev) => ({ ...prev, aiIllustration: null }));
    setIllustrationPromptPending(false);
    setActiveWorkId(null);
  };

  const handleAnalyze = async () => {
    const trimmed = posterState.text.trim();
    if (!trimmed) return;

    setIsAnalyzing(true);
    setAnalyzeError(null);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: posterState.text,
          attribution: posterState.attribution,
          surfaceStyle: posterState.surfaceStyle,
          excludedTemplateIds: usedTemplateIds,
        }),
      });

      const data = (await response.json()) as AnalyzeApiResponse;

      if (!response.ok) {
        throw new Error(data.error || "تعذّر الاتصال بخدمة التحليل.");
      }

      // Client-side Quran guardrail reinforcement (never alters user's text/diacritics)
      const isQuran = data.category === "quran";
      const safeFont: FontFamilyId = isQuran ? "Amiri" : data.suggestedFont;
      const safeMotif: MotifId =
        isQuran && data.motif !== "geometric_frame" && data.motif !== "circle_horizon"
          ? "geometric_frame"
          : data.motif;
      const safeLayout: LayoutStyleId = isQuran
        ? "centered_classic"
        : data.layoutStyle ?? posterState.layoutStyle;
      const allowedQuranSurfaces: SurfaceStyleId[] = [
        "clean_matte",
        "radial_halo",
        "archival_parchment",
        "islamic_lattice",
      ];
      const safeSurface: SurfaceStyleId =
        isQuran && (!data.surfaceStyle || !allowedQuranSurfaces.includes(data.surfaceStyle))
          ? "clean_matte"
          : data.surfaceStyle ?? posterState.surfaceStyle;

      setPosterState((prev) => ({
        ...prev,
        paletteId: data.paletteId,
        aspectRatio: data.aspectRatio ?? prev.aspectRatio,
        motif: safeMotif,
        fontFamily: safeFont,
        fontScale: data.fontScale ?? prev.fontScale,
        layoutStyle: safeLayout,
        surfaceStyle: safeSurface,
        vignette: data.vignette ?? prev.vignette,
        visualEffect: data.visualEffect ?? prev.visualEffect,
        aiIllustration: data.illustration ?? null,
      }));
      if (data.templateId) {
        recordUsedTemplateId(data.templateId);
      }
      setAiSelectedTemplateLabel(data.templateLabelAr ?? null);
      setIllustrationPromptPending(Boolean(data.illustration));
      setAnalysis({
        category: data.category,
        mood: data.mood,
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "حدث خطأ غير متوقع أثناء التحليل.";
      setAnalyzeError(msg);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGenerateIllustrationOnly = async () => {
    const trimmed = posterState.text.trim();
    if (!trimmed) return;

    setIsGeneratingIllustration(true);
    setAnalyzeError(null);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: posterState.text,
          attribution: posterState.attribution,
          surfaceStyle: posterState.surfaceStyle,
        }),
      });

      const data = (await response.json()) as AnalyzeApiResponse;

      if (!response.ok) {
        throw new Error(data.error || "تعذّر الاتصال بخدمة التحليل.");
      }

      setPosterState((prev) => ({
        ...prev,
        aiIllustration: data.illustration ?? null,
      }));
      setActiveWorkId(null);
      setIllustrationPromptPending(Boolean(data.illustration));
      setAnalysis({
        category: data.category,
        mood: data.mood,
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "حدث خطأ غير متوقع أثناء توليد الرسم.";
      setAnalyzeError(msg);
    } finally {
      setIsGeneratingIllustration(false);
    }
  };

  const handleExportSvg = () => {
    setExportError(null);
    try {
      exportPosterSvg(posterState);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : "تعذّر تصدير ملف SVG."
      );
    }
  };

  const handleExportPng = async () => {
    setExportError(null);
    setShareFeedback(null);
    setIsExportingPng(true);
    try {
      await exportPosterPng(posterState);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : "تعذّر تصدير صورة PNG."
      );
    } finally {
      setIsExportingPng(false);
    }
  };

  const handleSharePoster = async () => {
    setExportError(null);
    setShareFeedback(null);
    setIsSharingPng(true);
    try {
      const result = await tryNativeSharePoster(posterState);
      if (result === "shared") {
        showShareFeedback("تمت مشاركة الملصق بنجاح.");
      } else if (result === "unsupported") {
        setIsShareModalOpen(true);
      }
    } catch {
      setIsShareModalOpen(true);
    } finally {
      setIsSharingPng(false);
    }
  };

  return (
    <div dir="rtl" className="min-h-screen flex flex-col bg-[#F6F4EF] text-stone-900">
      {/* Top Bar */}
      <header className="border-b border-[#E5E2D9] bg-[#F6F4EF]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-4 flex items-center justify-between gap-6">
          <a
            href="/"
            className="text-lg sm:text-xl font-bold tracking-tight text-stone-900 whitespace-nowrap shrink-0 font-amiri"
          >
            استوديو الملصق العربي
          </a>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-stone-700 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>مسح وبدء جديد</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Studio Workspace */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-8 py-6 sm:py-8">
        {/* In RTL: Column 1 (Preview) renders on the RIGHT; Column 2 (Controls) renders on the LEFT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <div className="lg:col-span-7 xl:col-span-8 lg:sticky lg:top-6">
            <PosterPreview
              state={posterState}
              analysis={analysis}
              illustrationPromptPending={illustrationPromptPending}
              onKeepIllustration={handleKeepIllustration}
              onRemoveIllustration={handleRemoveIllustration}
            />
          </div>
          <div className="lg:col-span-5 xl:col-span-4">
            <ControlsPanel
              state={posterState}
              onChange={handlePatchState}
              onTemplateApplied={recordUsedTemplateId}
              aiSelectedTemplateLabel={aiSelectedTemplateLabel}
              onAnalyze={handleAnalyze}
              isAnalyzing={isAnalyzing}
              onGenerateIllustrationOnly={handleGenerateIllustrationOnly}
              isGeneratingIllustration={isGeneratingIllustration}
              onRemoveIllustration={handleRemoveIllustration}
              analyzeError={analyzeError}
              onSaveToPage={handleSaveToPage}
              saveFeedback={saveFeedback}
              onExportSvg={handleExportSvg}
              onExportPng={handleExportPng}
              isExportingPng={isExportingPng}
              onSharePoster={handleSharePoster}
              isSharingPng={isSharingPng}
              shareFeedback={shareFeedback}
              exportError={exportError}
            />
          </div>
        </div>

        <PortfolioGallery
          works={savedWorks}
          activeWorkId={activeWorkId}
          defaultShortLink={resolvedShortLink}
          onSelectWork={handleSelectWork}
          onDeleteWork={handleDeleteWork}
        />
      </main>

      <ShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        state={posterState}
      />

      <footer className="border-t border-[#E5E2D9] bg-[#F6F4EF]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-stone-600">
          <span>بتصميم: <strong className="font-semibold text-stone-900">ياسر مصطفي وفيق</strong></span>
          <span aria-hidden="true">·</span>
          <a
            href="tel:01500028904"
            className="tabular-nums font-medium text-stone-700 hover:text-stone-900 hover:underline transition-colors"
            dir="ltr"
          >
            ٠١٥٠٠٠٢٨٩٠٤
          </a>
        </div>
      </footer>
    </div>
  );
}
