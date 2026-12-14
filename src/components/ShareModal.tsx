import React, { useEffect, useState } from "react";
import {
  Check,
  Download,
  ExternalLink,
  Loader2,
  Mail,
  MessageCircle,
  Send,
  Share2,
  X,
} from "lucide-react";
import { ASPECT_RATIOS } from "../lib/posterConfig";
import {
  exportPosterPng,
  generateInstantPosterBlob,
  getPublicAppUrl,
  PosterState,
  resolveDisplayLinkText,
  tryNativeSharePoster,
} from "../lib/posterRenderer";
import { PosterSvg } from "./PosterSvg";

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: PosterState;
}

export const ShareModal: React.FC<ShareModalProps> = ({ isOpen, onClose, state }) => {
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<"native" | "download" | null>(null);
  const [pregeneratedBlob, setPregeneratedBlob] = useState<Blob | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setPregeneratedBlob(null);
      return;
    }
    setStatusMessage(null);
    setErrorMessage(null);

    let cancelled = false;
    generateInstantPosterBlob(state, 2)
      .then((blob) => {
        if (!cancelled) setPregeneratedBlob(blob);
      })
      .catch(() => {
        // Fallback will generate on demand
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, state]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const ratio = ASPECT_RATIOS[state.aspectRatio];
  const displayLink = resolveDisplayLinkText(state);
  const shareUrl = state.shortLinkText.trim()
    ? state.shortLinkText.trim().startsWith("http")
      ? state.shortLinkText.trim()
      : `https://${state.shortLinkText.trim()}`
    : getPublicAppUrl();

  const quoteLine = state.attribution.trim()
    ? `«${state.text.trim()}» — ${state.attribution.trim()}`
    : `«${state.text.trim()}»`;

  const fullShareText = `${quoteLine}\n\nصُمّم عبر استوديو الملصق العربي:\n${shareUrl}`;

  const encodedFullText = encodeURIComponent(fullShareText);
  const encodedQuote = encodeURIComponent(quoteLine);
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedSubject = encodeURIComponent("ملصق عربي فني");

  const platforms = [
    {
      id: "whatsapp",
      labelAr: "واتساب",
      href: `https://wa.me/?text=${encodedFullText}`,
      dotColor: "#16A34A",
      Icon: MessageCircle,
    },
    {
      id: "telegram",
      labelAr: "تيليجرام",
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedQuote}`,
      dotColor: "#0284C7",
      Icon: Send,
    },
    {
      id: "x",
      labelAr: "منصة إكس (X)",
      href: `https://twitter.com/intent/tweet?text=${encodedQuote}&url=${encodedUrl}`,
      dotColor: "#18181B",
      Icon: ExternalLink,
    },
    {
      id: "facebook",
      labelAr: "فيسبوك",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedQuote}`,
      dotColor: "#1D4ED8",
      Icon: ExternalLink,
    },
    {
      id: "linkedin",
      labelAr: "لينكدإن",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      dotColor: "#0A66C2",
      Icon: ExternalLink,
    },
    {
      id: "email",
      labelAr: "البريد الإلكتروني",
      href: `mailto:?subject=${encodedSubject}&body=${encodedFullText}`,
      dotColor: "#57534E",
      Icon: Mail,
    },
  ];

  const handleNativeShare = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setBusyAction("native");
    try {
      const result = await tryNativeSharePoster(state, pregeneratedBlob ?? undefined);
      if (result === "shared") {
        setStatusMessage("تمت مشاركة الملصق بنجاح عبر تطبيقات جهازك.");
      } else if (result === "cancelled") {
        setStatusMessage("تم إلغاء المشاركة.");
      } else {
        setStatusMessage(
          "المشاركة المباشرة كملف غير مدعومة في هذا المتصفح — يمكنك اختيار المنصة أدناه أو تنزيل الصورة."
        );
      }
    } catch {
      setErrorMessage("تعذّرت المشاركة المباشرة، يمكنك اختيار المنصة أدناه.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadPng = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setBusyAction("download");
    try {
      await exportPosterPng(state);
      setStatusMessage("تم تنزيل صورة PNG عالية الدقة وجاهزة للنشر.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "تعذّر تنزيل الصورة."
      );
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl bg-[#FAF8F5] border border-[#E5E2D9] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 bg-white border-b border-[#E5E2D9]">
          <div>
            <h2 id="share-modal-title" className="text-base sm:text-lg font-bold text-stone-900">
              مشاركة الملصق عبر المنصات
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              اختر منصة للمشاركة مباشرة أو نزّل الصورة عالية الدقة
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة المشاركة"
            className="w-9 h-9 rounded-xl border border-stone-200 bg-white text-stone-600 hover:text-stone-900 hover:bg-stone-50 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex flex-col gap-5">
          {/* Preview + Primary Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
            <div className="sm:col-span-5 flex items-center justify-center bg-[#ECE8DF] rounded-xl p-4 border border-[#E5E2D9]">
              <div
                className="w-full max-w-[180px] shadow-md ring-1 ring-black/5 bg-white"
                style={{ aspectRatio: `${ratio.width} / ${ratio.height}` }}
              >
                <PosterSvg state={state} className="w-full h-full" />
              </div>
            </div>

            <div className="sm:col-span-7 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleNativeShare}
                disabled={busyAction !== null}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                {busyAction === "native" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Share2 className="w-4 h-4" />
                )}
                <span>مشاركة عبر تطبيقات الجهاز</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={busyAction !== null}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                {busyAction === "download" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>تنزيل الصورة (PNG 3x)</span>
              </button>
            </div>
          </div>

          {statusMessage && (
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 flex items-center gap-2"
            >
              <Check className="w-4 h-4 shrink-0 text-emerald-700" />
              <span>{statusMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
            >
              {errorMessage}
            </div>
          )}

          {/* Direct Platform Share Links */}
          <div>
            <span className="block text-xs font-semibold text-stone-700 mb-2.5">
              مشاركة مباشرة على المنصات:
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {platforms.map(({ id, labelAr, href, dotColor, Icon }) => (
                <a
                  key={id}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-stone-800 hover:border-stone-400 hover:bg-stone-50 transition-colors"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: dotColor }}
                    />
                    <span className="truncate">{labelAr}</span>
                  </span>
                  <Icon className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                </a>
              ))}
            </div>
          </div>

          {/* Short Link Preview Box */}
          <div className="rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 flex items-center justify-between gap-3">
            <span className="text-xs text-stone-500 shrink-0">الرابط القصير المرفق:</span>
            <code
              dir="ltr"
              className="text-xs font-semibold text-stone-800 truncate select-all"
            >
              {displayLink}
            </code>
          </div>
        </div>
      </div>
    </div>
  );
};
