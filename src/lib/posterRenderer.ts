import { balanceArabicLines, visibleArabicLength } from "./arabicBalance";
import {
  AiIllustrationColorRole,
  AiIllustrationSpec,
  ASPECT_RATIOS,
  AspectRatioId,
  COLOR_PALETTES,
  ColorPalette,
  FONTS,
  FontFamilyId,
  FontSpec,
  LayoutStyleId,
  MotifId,
  PaletteId,
  SurfaceStyleId,
  VisualEffectId,
} from "./posterConfig";

export interface PosterState {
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
  visualEffect: VisualEffectId;
  aiIllustration: AiIllustrationSpec | null;
  showAppLink: boolean;
  shortLinkText: string;
}

const FALLBACK_SHARED_APP_URL =
  "https://ais-pre-774ngwv2daiucti5n2svtu-938036474251.europe-west2.run.app";

export function getPublicAppUrl(): string {
  if (typeof window === "undefined") {
    return FALLBACK_SHARED_APP_URL;
  }
  const { origin, hostname } = window.location;
  if (hostname.startsWith("ais-dev-")) {
    return origin.replace("https://ais-dev-", "https://ais-pre-");
  }
  return origin;
}

export function getDefaultShortDisplayLink(): string {
  const host = getPublicAppUrl().replace(/^https?:\/\//, "").replace(/\/$/, "");
  if (host.length <= 30) return host;
  // Crisp short host preview before /api/shorten resolves
  const parts = host.split(".");
  if (parts.length >= 2 && parts[0].length > 14) {
    return `${parts[0].slice(0, 12)}…${parts[parts.length - 2]}.${parts[parts.length - 1]}`;
  }
  return host;
}

export function resolveDisplayLinkText(state: PosterState): string {
  const custom = state.shortLinkText.trim();
  if (custom) {
    return custom.replace(/^https?:\/\//, "").replace(/\/$/, "");
  }
  return getDefaultShortDisplayLink();
}

/**
 * Places the app short link cleanly in a bottom corner (never in the center of the design!),
 * avoiding overlap with corner motifs or RTL notebook margin lines.
 */
export function getAppLinkBadgeLayout(
  state: PosterState,
  width: number,
  height: number
): {
  x: number;
  y: number;
  textAnchor: "start" | "end";
  canvasAlign: "left" | "right";
  color: string;
  opacity: number;
  fontSize: number;
} {
  const palette = COLOR_PALETTES[state.paletteId];
  const fontSize = 18;
  const edgePad = 48;

  // For bauhaus_arch, bottom-left has a large arch; bottom-right below the small bar is clean
  if (state.motif === "bauhaus_arch") {
    return {
      x: width - edgePad,
      y: height - 26,
      textAnchor: "end",
      canvasAlign: "right",
      color: palette.text,
      opacity: 0.72,
      fontSize,
    };
  }

  // For minimal_waves, bottom-left sits cleanly inside the solid accent wave
  if (state.motif === "minimal_waves") {
    const isYellow = state.paletteId === "joy_yellow";
    return {
      x: edgePad,
      y: height - 26,
      textAnchor: "start",
      canvasAlign: "left",
      color: isYellow ? "#18181B" : "#FFFFFF",
      opacity: isYellow ? 0.78 : 0.9,
      fontSize,
    };
  }

  // For geometric_frame, align cleanly in the bottom-left margin outside the frame
  if (state.motif === "geometric_frame") {
    const m = Math.round(Math.min(width, height) * 0.055);
    const outer = Math.round(m * 0.72);
    return {
      x: outer,
      y: height - Math.max(18, Math.round(outer * 0.48)),
      textAnchor: "start",
      canvasAlign: "left",
      color: palette.text,
      opacity: 0.72,
      fontSize: 16,
    };
  }

  // For circle_horizon, bottom-left corner is completely clear of the bottom-center sun
  return {
    x: edgePad,
    y: height - 26,
    textAnchor: "start",
    canvasAlign: "left",
    color: palette.text,
    opacity: 0.72,
    fontSize,
  };
}

export interface ComputedPosterLayout {
  width: number;
  height: number;
  lines: string[];
  isPlaceholder: boolean;
  fontSize: number;
  adjustedFontSize: number;
  lineHeightPx: number;
  attributionFontSize: number;
  textCenterY: number;
  firstLineY: number;
  textBlockTopY: number;
  textBlockHeight: number;
  dividerY: number | null;
  attributionY: number | null;
  textAnchorX: number;
  isRightAligned: boolean;
  safeBox: {
    left: number;
    right: number;
    top: number;
    bottom: number;
  };
  notebookMetrics: {
    headerY: number;
    lineStep: number;
    firstRuleY: number;
    lastRuleY: number;
    marginX: number;
  };
  cardMetrics: {
    x: number;
    y: number;
    w: number;
    h: number;
    rx: number;
    shadowOffset: number;
  };
}

let measureCanvasCtx: CanvasRenderingContext2D | null = null;

function getMeasureContext(): CanvasRenderingContext2D | null {
  if (typeof document === "undefined") return null;
  if (!measureCanvasCtx) {
    const canvas = document.createElement("canvas");
    measureCanvasCtx = canvas.getContext("2d");
  }
  return measureCanvasCtx;
}

function measureLineWidthPx(
  line: string,
  fontCssFamily: string,
  fontWeight: number,
  fontSize: number
): number {
  const ctx = getMeasureContext();
  if (ctx) {
    ctx.font = `${fontWeight} ${fontSize}px ${fontCssFamily}`;
    ctx.direction = "rtl";
    const metrics = ctx.measureText(line);
    if (metrics && Number.isFinite(metrics.width) && metrics.width > 0) {
      // Small safety buffer for SVG vs Canvas sub-pixel glyph kerning
      return metrics.width * 1.045;
    }
  }
  return visibleArabicLength(line) * fontSize * 0.56;
}

function estimateWrapChars(
  rawText: string,
  fontCssFamily: string,
  fontWeight: number,
  fontSize: number,
  targetWidthPx: number
): number {
  const singleLineSample = rawText.replace(/\s+/g, " ").trim() || rawText;
  const visibleChars = Math.max(1, visibleArabicLength(singleLineSample));
  const fullWidth = measureLineWidthPx(singleLineSample, fontCssFamily, fontWeight, fontSize);
  const avgCharPx = Math.max(fontSize * 0.28, fullWidth / visibleChars);
  return Math.max(7, Math.floor(targetWidthPx / avgCharPx));
}

function doesTextFitBox(
  rawText: string,
  lines: string[],
  fontCssFamily: string,
  fontWeight: number,
  lineHeightMultiplier: number,
  fontSize: number,
  maxWidthPx: number,
  maxHeightPx: number,
  hasAttribution: boolean,
  maxAllowedLines?: number
): boolean {
  if (maxAllowedLines !== undefined && lines.length > maxAllowedLines) {
    return false;
  }

  for (const line of lines) {
    if (measureLineWidthPx(line, fontCssFamily, fontWeight, fontSize) > maxWidthPx) {
      return false;
    }
  }

  const lineH = Math.round(fontSize * lineHeightMultiplier);
  const attrSize = Math.max(18, Math.round(fontSize * 0.38));
  const attrBlock = hasAttribution
    ? Math.round(fontSize * 0.58) + Math.round(attrSize * 1.6)
    : 0;
  const totalHeight = lines.length * lineH + attrBlock;

  if (totalHeight > maxHeightPx) {
    return false;
  }

  // Also ensure a single unbreakable long line isn't disproportionately huge
  if (!rawText.includes(" ") && lines.length === 1) {
    return measureLineWidthPx(lines[0], fontCssFamily, fontWeight, fontSize) <= maxWidthPx;
  }
  return true;
}

export function getFontSizeAdjustScale(fontSpec: FontSpec): number {
  return fontSpec.sizeAdjust / Math.max(0.3, fontSpec.baseExAspect);
}

export function getWeightLineHeightBonus(weight: number): number {
  if (weight >= 700) return 0.08;
  if (weight >= 600) return 0.05;
  if (weight >= 500) return 0.02;
  return 0;
}

export function resolveEffectiveLineHeightMultiplier(
  state: PosterState,
  rawText: string
): number {
  const fontSpec = FONTS[state.fontFamily];
  const normalized = rawText.replace(/\s+/g, " ").trim() || rawText;
  const totalLength = visibleArabicLength(normalized);
  const wordCount = normalized.split(/\s+/).filter(Boolean).length;
  const hasDiacritics = /[\u064B-\u065F\u0670\u06D6-\u06ED]/.test(rawText);
  const explicitLines = rawText.split(/\n+/).filter((p) => p.trim().length > 0).length;
  const weightBonus = getWeightLineHeightBonus(fontSpec.weight);

  if (state.fontFamily === "Noto Naskh Arabic") {
    // Classic Naskh has deep descenders, tall ascenders, and rich ligatures;
    // scale line spacing progressively with total text length and font weight so stacked lines never collide.
    let multiplier = fontSpec.lineHeightMultiplier + weightBonus;
    if (totalLength <= 28) {
      multiplier = Math.max(multiplier, 1.61);
    } else if (totalLength <= 75) {
      const t = (totalLength - 28) / (75 - 28);
      multiplier = 1.62 + t * 0.13;
    } else if (totalLength <= 160) {
      const t = (totalLength - 75) / (160 - 75);
      multiplier = 1.75 + t * 0.1;
    } else {
      const extra = Math.min(1, (totalLength - 160) / 140);
      multiplier = 1.85 + extra * 0.1;
    }

    if (explicitLines >= 3) {
      multiplier += 0.04;
    }
    if (hasDiacritics) {
      multiplier += 0.06;
    }
    return Math.min(2.02, Number(multiplier.toFixed(3)));
  }

  const weightedBase = fontSpec.lineHeightMultiplier + weightBonus;

  if (state.fontFamily === "Amiri") {
    if (hasDiacritics && totalLength > 80) {
      return Math.min(1.86, weightedBase + 0.05);
    }
    return wordCount >= 28 ? Math.max(1.62, weightedBase - 0.08) : weightedBase;
  }

  const minFloor = fontSpec.weight >= 700 ? 1.46 : 1.4;
  return wordCount >= 24
    ? Math.max(minFloor, weightedBase - 0.1)
    : wordCount >= 14
    ? Math.max(minFloor + 0.03, weightedBase - 0.05)
    : weightedBase;
}

export function computePosterLayout(
  state: PosterState,
  options?: { lineHeightMultiplierOverride?: number }
): ComputedPosterLayout {
  const ratio = ASPECT_RATIOS[state.aspectRatio];
  const fontSpec = FONTS[state.fontFamily];
  const { width, height } = ratio;
  const m = Math.round(Math.min(width, height) * 0.055);

  const isRightAligned = state.layoutStyle === "editorial_modern";
  const isFramed = state.layoutStyle === "framed_card";
  const isBoldEditorial = state.layoutStyle === "bold_editorial";

  const clampedScale = Math.min(
    1.6,
    Math.max(0.55, Number.isFinite(state.fontScale) ? state.fontScale : 1.0)
  );

  const trimmedText = state.text.trim();
  const isPlaceholder = trimmedText.length === 0;
  const rawText = trimmedText || "اكتب هنا";
  const hasAttribution = state.attribution.trim().length > 0;

  const notebookMarginX = Math.round(width * 0.135);
  const notebookHeaderY = Math.round(height * 0.148);
  const notebookLineStep = 44;
  const notebookFirstRuleY = notebookHeaderY + notebookLineStep;
  const notebookLastRuleY = height - Math.round(height * 0.09);

  const cardInsetX = Math.round(width * 0.125);
  const cardInsetY = Math.round(height * 0.15);
  const cardMetrics = {
    x: cardInsetX,
    y: cardInsetY,
    w: width - cardInsetX * 2,
    h: height - cardInsetY * 2,
    rx: 18,
    shadowOffset: 14,
  };

  // Compute unified safe content bounds respecting surface, motif, layout, and bottom link
  let safeLeft = Math.round(width * 0.09);
  let safeRight = Math.round(width * 0.91);
  let safeTop = Math.round(height * 0.105);
  let safeBottom = Math.round(height * 0.895);

  // Motif safe zones
  if (state.motif === "geometric_frame") {
    const framePad = Math.round(m * 0.72) + 56;
    safeLeft = Math.max(safeLeft, framePad);
    safeRight = Math.min(safeRight, width - framePad);
    safeTop = Math.max(safeTop, framePad);
    safeBottom = Math.min(safeBottom, height - framePad);
  } else if (state.motif === "circle_horizon") {
    const sunRadius = Math.round(Math.min(width, height) * 0.145);
    safeTop = Math.max(safeTop, Math.round(m * 2.35));
    safeBottom = Math.min(
      safeBottom,
      height - Math.max(Math.round(m * 2.25), Math.round(sunRadius * 0.98))
    );
  } else if (state.motif === "minimal_waves") {
    safeTop = Math.max(safeTop, Math.round(m * 1.9));
    safeBottom = Math.min(safeBottom, height - Math.round(m * 2.65));
  } else if (state.motif === "bauhaus_arch") {
    safeTop = Math.max(safeTop, Math.round(m * 2.15));
    safeBottom = Math.min(safeBottom, height - Math.round(m * 2.35));
  }

  // Surface safe zones
  if (state.surfaceStyle === "vintage_notebook") {
    safeTop = Math.max(safeTop, notebookHeaderY + 28);
    safeRight = Math.min(safeRight, width - notebookMarginX - 30);
    safeBottom = Math.min(safeBottom, notebookLastRuleY - 22);
  } else if (state.surfaceStyle === "archival_parchment") {
    safeLeft = Math.max(safeLeft, 68);
    safeRight = Math.min(safeRight, width - 68);
    safeTop = Math.max(safeTop, 68);
    safeBottom = Math.min(safeBottom, height - 68);
  }

  // Bottom app link clearance
  if (state.showAppLink) {
    safeBottom = Math.min(safeBottom, height - 62);
  }

  // Layout safe zones
  if (isFramed) {
    safeLeft = Math.max(safeLeft, cardMetrics.x + 52);
    safeRight = Math.min(safeRight, cardMetrics.x + cardMetrics.w - 52);
    safeTop = Math.max(safeTop, cardMetrics.y + 62);
    safeBottom = Math.min(safeBottom, cardMetrics.y + cardMetrics.h - 46);
  } else if (isBoldEditorial) {
    const quoteMargin = Math.round(width * 0.165);
    safeLeft = Math.max(safeLeft, quoteMargin);
    safeRight = Math.min(safeRight, width - quoteMargin);
    safeTop = Math.max(safeTop, Math.round(height * 0.14));
  }

  // Keep space on the right inside safeRight for the editorial vertical accent bar
  const barReserve = isRightAligned ? 34 : 0;
  const safeWidth = Math.max(240, safeRight - safeLeft - barReserve);
  const safeHeight = Math.max(220, safeBottom - safeTop);

  // Determine ideal base font size for the available safe box & text length (at scale = 1.0)
  const wordCount = rawText.split(/\s+/).filter(Boolean).length;
  const minFontSize = 14;
  const effectiveLineHeightMultiplier =
    options?.lineHeightMultiplierOverride ??
    resolveEffectiveLineHeightMultiplier(state, rawText);

  const maxComfortBase = isPlaceholder
    ? Math.round(Math.min(safeWidth * 0.085, safeHeight * 0.095))
    : wordCount <= 3
    ? Math.round(Math.min(safeWidth * 0.135, safeHeight * 0.155))
    : wordCount <= 7
    ? Math.round(Math.min(safeWidth * 0.11, safeHeight * 0.13))
    : Math.round(Math.min(safeWidth * 0.096, safeHeight * 0.115));

  const comfortWidth = wordCount >= 20 ? safeWidth * 0.94 : safeWidth * 0.90;
  const comfortHeight = wordCount >= 20 ? safeHeight * 0.84 : safeHeight * 0.72;
  const maxComfortLines = wordCount <= 3 ? 2 : wordCount <= 6 ? 3 : undefined;

  const adjustScale = getFontSizeAdjustScale(fontSpec);
  const toVisualSize = (nominalSize: number) =>
    Math.max(minFontSize, Math.round(nominalSize * adjustScale));

  let lo = minFontSize;
  let hi = Math.max(minFontSize, maxComfortBase);
  let optimalBaseSize = minFontSize;

  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const visualMid = toVisualSize(mid);
    const wrapChars = estimateWrapChars(
      rawText,
      fontSpec.cssFamily,
      fontSpec.weight,
      visualMid,
      comfortWidth * 0.96
    );
    const candidateLines = balanceArabicLines(rawText, wrapChars);
    const fits = doesTextFitBox(
      rawText,
      candidateLines,
      fontSpec.cssFamily,
      fontSpec.weight,
      effectiveLineHeightMultiplier,
      visualMid,
      comfortWidth,
      comfortHeight,
      hasAttribution,
      maxComfortLines
    );

    if (fits) {
      optimalBaseSize = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  // Apply user's fontScale slider monotonically, then clamp strictly against full safeWidth & safeHeight
  let targetSize = Math.max(minFontSize, Math.round(optimalBaseSize * clampedScale));
  const maxHardSize = Math.round(Math.min(safeWidth * 0.19, safeHeight * 0.24));
  targetSize = Math.min(targetSize, Math.max(minFontSize, maxHardSize));

  const wrapAtTarget = (fSize: number) =>
    balanceArabicLines(
      rawText,
      estimateWrapChars(
        rawText,
        fontSpec.cssFamily,
        fontSpec.weight,
        toVisualSize(fSize),
        safeWidth * 0.94
      )
    );

  let fontSize = targetSize;
  let lines = wrapAtTarget(fontSize);

  if (
    !doesTextFitBox(
      rawText,
      lines,
      fontSpec.cssFamily,
      fontSpec.weight,
      effectiveLineHeightMultiplier,
      toVisualSize(fontSize),
      safeWidth,
      safeHeight,
      hasAttribution
    )
  ) {
    let fitLo = minFontSize;
    let fitHi = fontSize;
    let bestFit = minFontSize;
    while (fitLo <= fitHi) {
      const mid = Math.floor((fitLo + fitHi) / 2);
      const candidateLines = wrapAtTarget(mid);
      const fits = doesTextFitBox(
        rawText,
        candidateLines,
        fontSpec.cssFamily,
        fontSpec.weight,
        effectiveLineHeightMultiplier,
        toVisualSize(mid),
        safeWidth,
        safeHeight,
        hasAttribution
      );
      if (fits) {
        bestFit = mid;
        fitLo = mid + 1;
      } else {
        fitHi = mid - 1;
      }
    }
    fontSize = bestFit;
    lines = wrapAtTarget(fontSize);
  }

  if (
    !options?.lineHeightMultiplierOverride &&
    state.fontFamily === "Noto Naskh Arabic"
  ) {
    const adaptiveMultiplier =
      lines.length >= 7
        ? Math.max(effectiveLineHeightMultiplier, 1.88)
        : lines.length >= 5
        ? Math.max(effectiveLineHeightMultiplier, 1.8)
        : lines.length >= 3
        ? Math.max(effectiveLineHeightMultiplier, 1.7)
        : effectiveLineHeightMultiplier;
    if (adaptiveMultiplier > effectiveLineHeightMultiplier + 0.01) {
      return computePosterLayout(state, {
        lineHeightMultiplierOverride: adaptiveMultiplier,
      });
    }
  }

  const adjustedFontSize = toVisualSize(fontSize);
  const lineHeightPx = Math.round(adjustedFontSize * effectiveLineHeightMultiplier);
  const attributionFontSize = Math.max(18, Math.round(fontSize * 0.38));
  const adjustedAttributionFontSize = Math.max(
    18,
    Math.round(adjustedFontSize * 0.38)
  );

  const textBlockHeight = lines.length * lineHeightPx;
  const dividerGap = hasAttribution ? Math.round(adjustedFontSize * 0.58) : 0;
  const attributionBlockHeight = hasAttribution
    ? dividerGap + Math.round(adjustedAttributionFontSize * 1.6)
    : 0;

  const totalContentHeight = textBlockHeight + attributionBlockHeight;
  const opticalCenterY = (safeTop + safeBottom) / 2;
  const textBlockTopY = opticalCenterY - totalContentHeight / 2;

  const firstLineY = textBlockTopY + lineHeightPx / 2;
  const lastLineBottomY = textBlockTopY + textBlockHeight;

  const dividerY = hasAttribution ? Math.round(lastLineBottomY + dividerGap * 0.48) : null;
  const attributionY = hasAttribution
    ? Math.round(lastLineBottomY + dividerGap + adjustedAttributionFontSize * 0.75)
    : null;

  const textAnchorX = isRightAligned
    ? safeRight - barReserve
    : (safeLeft + safeRight) / 2;

  return {
    width,
    height,
    lines,
    isPlaceholder,
    fontSize,
    adjustedFontSize,
    lineHeightPx,
    attributionFontSize,
    textCenterY: opticalCenterY,
    firstLineY,
    textBlockTopY,
    textBlockHeight,
    dividerY,
    attributionY,
    textAnchorX,
    isRightAligned,
    safeBox: {
      left: safeLeft,
      right: safeRight,
      top: safeTop,
      bottom: safeBottom,
    },
    notebookMetrics: {
      headerY: notebookHeaderY,
      lineStep: notebookLineStep,
      firstRuleY: notebookFirstRuleY,
      lastRuleY: notebookLastRuleY,
      marginX: notebookMarginX,
    },
    cardMetrics,
  };
}

export function getNotebookRulePositions(layout: ComputedPosterLayout): number[] {
  const { firstRuleY, lastRuleY, lineStep } = layout.notebookMetrics;
  const ys: number[] = [];
  for (let y = firstRuleY; y <= lastRuleY; y += lineStep) {
    ys.push(y);
  }
  return ys;
}

export interface AiIllustrationBox {
  x: number;
  y: number;
  size: number;
  opacityMultiplier: number;
  flipX?: boolean;
}

export function resolveIllustrationColor(
  palette: ColorPalette,
  role: AiIllustrationColorRole
): string {
  switch (role) {
    case "primary":
      return palette.primaryAccent;
    case "secondary":
      return palette.secondaryAccent;
    case "text":
      return palette.text;
  }
}

/**
 * Computes delicate, balanced corner positions for the AI vector illustration
 * so it enriches the background naturally without colliding with text, motifs, or the bottom link.
 */
export function getAiIllustrationPlacements(
  state: PosterState,
  layout: ComputedPosterLayout
): AiIllustrationBox[] {
  const illus = state.aiIllustration;
  if (!illus || illus.paths.length === 0) {
    return [];
  }

  const { width, height, cardMetrics, notebookMetrics } = layout;
  const m = Math.round(Math.min(width, height) * 0.055);
  const isFramed = state.layoutStyle === "framed_card";
  const isNotebook = state.surfaceStyle === "vintage_notebook";
  const isFrameMotif = state.motif === "geometric_frame";

  const size = isFramed
    ? Math.round(Math.min(cardMetrics.w, cardMetrics.h) * 0.165)
    : Math.round(Math.min(width, height) * 0.16);

  const secondarySize = Math.round(size * 0.78);
  const frameInset = isFrameMotif ? Math.round(m * 0.72) + 32 : 52;

  // Safe top-left box
  const topLeftX = isFramed
    ? cardMetrics.x + 24
    : Math.max(frameInset, 52);
  const topLeftY = isFramed
    ? cardMetrics.y + 42
    : isNotebook
    ? Math.max(frameInset, notebookMetrics.headerY + 14)
    : state.motif === "minimal_waves"
    ? Math.max(frameInset, Math.round(m * 1.55))
    : state.motif === "bauhaus_arch"
    ? Math.max(frameInset, Math.round(m * 1.85))
    : Math.max(frameInset, 52);

  // Safe secondary/bottom box avoiding right-side notebook margin, bottom waves, and app link
  const notebookRightBound = isNotebook
    ? width - notebookMetrics.marginX - 24
    : width - Math.max(frameInset, 52);

  let secondX: number;
  let secondY: number;

  if (isFramed) {
    secondX = cardMetrics.x + cardMetrics.w - 24 - secondarySize;
    secondY = cardMetrics.y + cardMetrics.h - 22 - secondarySize;
  } else if (state.motif === "minimal_waves") {
    // Bottom has full-width layered waves; place companion cleanly in top-right area
    secondX = notebookRightBound - secondarySize;
    secondY = topLeftY;
  } else if (state.motif === "bauhaus_arch") {
    // Bottom-right has bars & link; place companion comfortably above the bars
    secondX = notebookRightBound - secondarySize;
    secondY = height - Math.round(m * 2.45) - secondarySize;
  } else {
    secondX = notebookRightBound - secondarySize;
    secondY = height - Math.max(frameInset, 74) - secondarySize;
  }

  const primaryBottomX = isFramed
    ? cardMetrics.x + cardMetrics.w - 24 - size
    : state.motif === "minimal_waves"
    ? notebookRightBound - size
    : state.motif === "bauhaus_arch"
    ? notebookRightBound - size
    : notebookRightBound - size;

  const primaryBottomY = isFramed
    ? cardMetrics.y + cardMetrics.h - 22 - size
    : state.motif === "minimal_waves"
    ? topLeftY
    : state.motif === "bauhaus_arch"
    ? height - Math.round(m * 2.45) - size
    : height - Math.max(frameInset, 74) - size;

  if (illus.placement === "top_corner") {
    return [
      {
        x: topLeftX,
        y: topLeftY,
        size,
        opacityMultiplier: 1,
      },
      {
        x: secondX,
        y: secondY,
        size: secondarySize,
        opacityMultiplier: 0.64,
        flipX: true,
      },
    ];
  }

  if (illus.placement === "bottom_corner") {
    return [
      {
        x: primaryBottomX,
        y: primaryBottomY,
        size,
        opacityMultiplier: 1,
      },
      {
        x: topLeftX,
        y: topLeftY,
        size: secondarySize,
        opacityMultiplier: 0.64,
        flipX: true,
      },
    ];
  }

  // top_and_bottom
  return [
    {
      x: topLeftX,
      y: topLeftY,
      size,
      opacityMultiplier: 1,
    },
    {
      x: secondX,
      y: secondY,
      size: Math.round(size * 0.86),
      opacityMultiplier: 0.78,
      flipX: true,
    },
  ];
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildSurfaceSvgMarkup(
  state: PosterState,
  layout: ComputedPosterLayout
): string {
  const palette = COLOR_PALETTES[state.paletteId];
  const { width, height, notebookMetrics } = layout;
  const { isDark, primaryAccent, secondaryAccent } = palette;

  switch (state.surfaceStyle) {
    case "clean_matte":
      return "";

    case "radial_halo":
      return `
  <defs>
    <radialGradient id="poster-halo-grad" cx="50%" cy="48%" r="54%">
      <stop offset="0%" stop-color="${secondaryAccent}" stop-opacity="${isDark ? "0.24" : "0.75"}" />
      <stop offset="62%" stop-color="${primaryAccent}" stop-opacity="${isDark ? "0.08" : "0.06"}" />
      <stop offset="100%" stop-color="${palette.background}" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#poster-halo-grad)" />`;

    case "sunset_wash":
      return `
  <defs>
    <linearGradient id="poster-sunset-grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${palette.background}" stop-opacity="1" />
      <stop offset="55%" stop-color="${secondaryAccent}" stop-opacity="${isDark ? "0.22" : "0.55"}" />
      <stop offset="100%" stop-color="${primaryAccent}" stop-opacity="${isDark ? "0.18" : "0.14"}" />
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#poster-sunset-grad)" />`;

    case "architectural_grid": {
      const step = 48;
      const lineStroke = isDark ? "rgba(255,255,255,0.065)" : "rgba(24,24,27,0.055)";
      const lines: string[] = [];
      for (let x = step; x < width; x += step) {
        lines.push(`<line x1="${x}" y1="0" x2="${x}" y2="${height}" stroke="${lineStroke}" stroke-width="1" />`);
      }
      for (let y = step; y < height; y += step) {
        lines.push(`<line x1="0" y1="${y}" x2="${width}" y2="${y}" stroke="${lineStroke}" stroke-width="1" />`);
      }
      return `\n  <g id="surface-architectural-grid">\n    ${lines.join("\n    ")}\n  </g>`;
    }

    case "graph_paper": {
      const minor = 24;
      const major = 96;
      const minorStroke = isDark ? "rgba(148,163,184,0.09)" : "rgba(37,99,235,0.10)";
      const majorStroke = isDark ? "rgba(148,163,184,0.20)" : "rgba(37,99,235,0.22)";
      const lines: string[] = [];
      for (let x = minor; x < width; x += minor) {
        const isMajor = x % major === 0;
        lines.push(
          `<line x1="${x}" y1="0" x2="${x}" y2="${height}" stroke="${isMajor ? majorStroke : minorStroke}" stroke-width="${isMajor ? 1.4 : 0.8}" />`
        );
      }
      for (let y = minor; y < height; y += minor) {
        const isMajor = y % major === 0;
        lines.push(
          `<line x1="0" y1="${y}" x2="${width}" y2="${y}" stroke="${isMajor ? majorStroke : minorStroke}" stroke-width="${isMajor ? 1.4 : 0.8}" />`
        );
      }
      return `\n  <g id="surface-graph-paper">\n    ${lines.join("\n    ")}\n  </g>`;
    }

    case "dotted_journal": {
      const step = 36;
      const dotColor = isDark ? "rgba(249,250,251,0.18)" : "rgba(24,24,27,0.16)";
      const dots: string[] = [];
      for (let x = step; x < width; x += step) {
        for (let y = step; y < height; y += step) {
          dots.push(`<circle cx="${x}" cy="${y}" r="1.6" fill="${dotColor}" />`);
        }
      }
      return `\n  <g id="surface-dotted-journal">\n    ${dots.join("\n    ")}\n  </g>`;
    }

    case "archival_parchment": {
      const warmTint = isDark ? "rgba(202,138,4,0.04)" : "rgba(180,130,70,0.075)";
      const edgeTint = isDark ? "rgba(0,0,0,0.25)" : "rgba(140,100,50,0.14)";
      const ruleStroke = isDark ? "rgba(202,138,4,0.14)" : "rgba(120,80,40,0.16)";
      return `
  <defs>
    <radialGradient id="poster-parchment-grad" cx="50%" cy="50%" r="68%">
      <stop offset="0%" stop-color="${warmTint}" />
      <stop offset="100%" stop-color="${edgeTint}" />
    </radialGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#poster-parchment-grad)" />
  <rect x="28" y="28" width="${width - 56}" height="${height - 56}" fill="none" stroke="${ruleStroke}" stroke-width="1.2" stroke-dasharray="4 6" />`;
    }

    case "horizon_stripes": {
      const bandH = 38;
      const bandColor = isDark ? "rgba(255,255,255,0.03)" : "rgba(24,24,27,0.032)";
      const bands: string[] = [];
      for (let y = 0; y < height; y += bandH * 2) {
        bands.push(`<rect x="0" y="${y}" width="${width}" height="${bandH}" fill="${bandColor}" />`);
      }
      return `\n  <g id="surface-horizon-stripes">\n    ${bands.join("\n    ")}\n  </g>`;
    }

    case "islamic_lattice": {
      const cell = 72;
      const stroke = isDark ? "rgba(202,138,4,0.13)" : "rgba(24,24,27,0.075)";
      const paths: string[] = [];
      for (let x = 0; x <= width; x += cell) {
        for (let y = 0; y <= height; y += cell) {
          const cx = x + cell / 2;
          const cy = y + cell / 2;
          const r = cell * 0.42;
          paths.push(
            `<polygon points="${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}" fill="none" stroke="${stroke}" stroke-width="1" />`
          );
          paths.push(
            `<rect x="${cx - r * 0.68}" y="${cy - r * 0.68}" width="${r * 1.36}" height="${r * 1.36}" fill="none" stroke="${stroke}" stroke-width="0.8" />`
          );
        }
      }
      return `\n  <g id="surface-islamic-lattice">\n    ${paths.join("\n    ")}\n  </g>`;
    }

    case "vintage_notebook": {
      const ruleYs = getNotebookRulePositions(layout);
      const marginX = width - notebookMetrics.marginX;
      const ruleColor = isDark
        ? "rgba(148, 163, 184, 0.16)"
        : "rgba(37, 99, 235, 0.18)";
      const headerRuleColor = isDark
        ? "rgba(248, 250, 252, 0.24)"
        : "rgba(30, 58, 138, 0.28)";
      const marginColor = isDark
        ? "rgba(239, 68, 68, 0.34)"
        : "rgba(185, 28, 28, 0.34)";
      const paperTint = isDark ? "rgba(255,255,255,0.015)" : "rgba(180, 140, 80, 0.045)";

      const rulesMarkup = ruleYs
        .map(
          (y) =>
            `<line x1="0" y1="${y}" x2="${width}" y2="${y}" stroke="${ruleColor}" stroke-width="1.25" />`
        )
        .join("\n    ");

      const spineTicks: string[] = [];
      for (
        let y = notebookMetrics.firstRuleY;
        y <= notebookMetrics.lastRuleY;
        y += notebookMetrics.lineStep * 2
      ) {
        spineTicks.push(
          `<line x1="${width - 22}" y1="${y}" x2="${width - 6}" y2="${y}" stroke="${headerRuleColor}" stroke-width="1.5" opacity="0.55" />`
        );
      }

      return `
  <g id="surface-vintage-notebook">
    <rect width="${width}" height="${height}" fill="${paperTint}" />
    <line x1="0" y1="${notebookMetrics.headerY - 6}" x2="${width}" y2="${notebookMetrics.headerY - 6}" stroke="${headerRuleColor}" stroke-width="1" opacity="0.65" />
    <line x1="0" y1="${notebookMetrics.headerY}" x2="${width}" y2="${notebookMetrics.headerY}" stroke="${headerRuleColor}" stroke-width="2" />
    ${rulesMarkup}
    <line x1="${marginX}" y1="0" x2="${marginX}" y2="${height}" stroke="${marginColor}" stroke-width="2" />
    <line x1="${marginX + 6}" y1="0" x2="${marginX + 6}" y2="${height}" stroke="${marginColor}" stroke-width="1" opacity="0.55" />
    ${spineTicks.join("\n    ")}
  </g>`;
    }
  }
}

const GOLD_STROKE_GRAD_URL = "url(#poster-gold-stroke)";
const GOLD_SHEEN_GRAD_URL = "url(#poster-gold-sheen)";

function buildLayoutDecorSvgMarkup(
  state: PosterState,
  layout: ComputedPosterLayout
): string {
  const palette = COLOR_PALETTES[state.paletteId];
  const { width, textAnchorX, textBlockTopY, textBlockHeight, cardMetrics, safeBox } = layout;
  const { primaryAccent, secondaryAccent, background, isDark } = palette;
  const isGoldLeaf = (state.visualEffect ?? "none") === "gold_leaf";

  switch (state.layoutStyle) {
    case "centered_classic":
      return "";

    case "editorial_modern": {
      const barX = textAnchorX + 26;
      const barTop = Math.round(textBlockTopY + 6);
      const barH = Math.max(48, Math.round(textBlockHeight - 12));
      return `
  <g id="layout-editorial-modern">
    <rect x="${barX}" y="${barTop}" width="6" height="${barH}" rx="3" fill="${isGoldLeaf ? GOLD_STROKE_GRAD_URL : primaryAccent}"${isGoldLeaf ? ` stroke="${GOLD_STROKE_GRAD_URL}" stroke-width="1.25"` : ""} />
    <circle cx="${barX + 3}" cy="${barTop - 18}" r="4.5" fill="${secondaryAccent}"${isGoldLeaf ? ` stroke="${GOLD_STROKE_GRAD_URL}" stroke-width="1.75"` : ""} opacity="${isGoldLeaf ? "0.95" : isDark ? "0.85" : "1"}" />
  </g>`;
    }

    case "framed_card": {
      const { x, y, w, h, rx, shadowOffset } = cardMetrics;
      const cardFill = isDark ? "#1B1E23" : "#FFFFFF";
      const borderStroke = isGoldLeaf
        ? GOLD_STROKE_GRAD_URL
        : isDark
        ? "rgba(249,250,251,0.16)"
        : "rgba(24,24,27,0.12)";
      const innerRuleMarkup = isGoldLeaf
        ? `\n    <rect x="${x + 11}" y="${y + 11}" width="${w - 22}" height="${h - 22}" rx="${Math.max(2, rx - 7)}" fill="none" stroke="${GOLD_STROKE_GRAD_URL}" stroke-width="0.95" opacity="0.45" />`
        : "";
      return `
  <g id="layout-framed-card">
    <rect x="${x - shadowOffset}" y="${y + shadowOffset}" width="${w}" height="${h}" rx="${rx}" fill="${secondaryAccent}" opacity="${isDark ? "0.35" : "0.85"}" />
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${cardFill}" stroke="${borderStroke}" stroke-width="${isGoldLeaf ? "2.1" : "1.5"}" />${innerRuleMarkup}
    <line x1="${x + 36}" y1="${y + 28}" x2="${x + w - 36}" y2="${y + 28}" stroke="${isGoldLeaf ? GOLD_STROKE_GRAD_URL : primaryAccent}" stroke-width="${isGoldLeaf ? "1.8" : "1.5"}" opacity="${isGoldLeaf ? "0.85" : "0.45"}" />
    <circle cx="${x + w - 36}" cy="${y + 28}" r="4" fill="${isGoldLeaf ? GOLD_STROKE_GRAD_URL : primaryAccent}" />
  </g>`;
    }

    case "bold_editorial": {
      const pillW = 76;
      const pillY = Math.round(textBlockTopY - 38);
      const quoteTopY = Math.round(textBlockTopY - 22);
      const quoteBottomY = Math.round(textBlockTopY + textBlockHeight + 18);
      const quoteRightX = Math.min(width - 90, Math.round(safeBox.right + 16));
      const quoteLeftX = Math.max(90, Math.round(safeBox.left - 16));
      const fillPaint = isGoldLeaf ? GOLD_STROKE_GRAD_URL : primaryAccent;
      const quoteOpacity = isGoldLeaf ? "0.36" : "0.28";
      return `
  <g id="layout-bold-editorial">
    <rect x="${textAnchorX - pillW / 2}" y="${pillY}" width="${pillW}" height="5" rx="2.5" fill="${fillPaint}" />
    <text x="${quoteRightX}" y="${quoteTopY}" text-anchor="middle" dominant-baseline="central" fill="${fillPaint}" opacity="${quoteOpacity}" font-family="Amiri, serif" font-size="96" font-weight="700">«</text>
    <text x="${quoteLeftX}" y="${quoteBottomY}" text-anchor="middle" dominant-baseline="central" fill="${fillPaint}" opacity="${quoteOpacity}" font-family="Amiri, serif" font-size="96" font-weight="700">»</text>
    <rect x="0" y="0" width="0" height="0" fill="${background}" opacity="0" />
  </g>`;
    }
  }
}

function buildMotifSvgMarkup(
  motif: MotifId,
  width: number,
  height: number,
  paletteId: PaletteId,
  visualEffect: VisualEffectId = "none"
): string {
  const palette = COLOR_PALETTES[paletteId];
  const m = Math.round(Math.min(width, height) * 0.055);
  const { primaryAccent, secondaryAccent, isDark } = palette;
  const isGoldLeaf = visualEffect === "gold_leaf";

  switch (motif) {
    case "circle_horizon": {
      const r = Math.round(Math.min(width, height) * 0.145);
      const sunCx = width / 2;
      const sunCy = height + Math.round(r * 0.28);
      const lineY = height - Math.round(m * 1.05);
      const topCircleCx = width - Math.round(m * 1.45);
      const topCircleCy = Math.round(m * 1.45);
      const smallR = Math.round(m * 0.42);
      const ringR = Math.round(m * 0.72);
      return `
  <g id="motif-circle-horizon">
    <circle cx="${topCircleCx}" cy="${topCircleCy}" r="${ringR}" fill="none" stroke="${isGoldLeaf ? GOLD_STROKE_GRAD_URL : secondaryAccent}" stroke-width="${isGoldLeaf ? "2.4" : "2"}" opacity="${isGoldLeaf ? (isDark ? "0.88" : "0.96") : isDark ? "0.45" : "0.95"}" />
    <circle cx="${topCircleCx}" cy="${topCircleCy}" r="${smallR}" fill="${primaryAccent}"${isGoldLeaf ? ` stroke="${GOLD_STROKE_GRAD_URL}" stroke-width="2"` : ""} />
    <circle cx="${Math.round(m * 1.25)}" cy="${Math.round(m * 1.45)}" r="${Math.round(m * 0.14)}" fill="${primaryAccent}"${isGoldLeaf ? ` stroke="${GOLD_STROKE_GRAD_URL}" stroke-width="1.4"` : ""} opacity="${isGoldLeaf ? "0.85" : "0.55"}" />
    <line x1="${m}" y1="${lineY}" x2="${width - m}" y2="${lineY}" stroke="${isGoldLeaf ? GOLD_STROKE_GRAD_URL : secondaryAccent}" stroke-width="${isGoldLeaf ? "2.4" : "2"}" opacity="${isGoldLeaf ? (isDark ? "0.85" : "0.95") : isDark ? "0.45" : "1"}" />
    <circle cx="${sunCx}" cy="${sunCy}" r="${r}" fill="${primaryAccent}"${isGoldLeaf ? ` stroke="${GOLD_STROKE_GRAD_URL}" stroke-width="2.75"` : ""} />
  </g>`;
    }

    case "bauhaus_arch": {
      const rTop = Math.round(m * 2.5);
      const rBottom = Math.round(m * 2.75);
      const barW = Math.round(m * 1.9);
      const barH = Math.round(m * 0.24);
      const topArcRim = isGoldLeaf
        ? `\n    <path d="M ${width - rTop} 0 A ${rTop} ${rTop} 0 0 0 ${width} ${rTop}" fill="none" stroke="${GOLD_STROKE_GRAD_URL}" stroke-width="2.5" opacity="0.92" />`
        : "";
      const bottomArcRim = isGoldLeaf
        ? `\n    <path d="M 0 ${height - rBottom} A ${rBottom} ${rBottom} 0 0 1 ${rBottom} ${height}" fill="none" stroke="${GOLD_STROKE_GRAD_URL}" stroke-width="2.8" opacity="0.95" />`
        : "";
      return `
  <g id="motif-bauhaus-arch">
    <path d="M ${width} 0 L ${width - rTop} 0 A ${rTop} ${rTop} 0 0 0 ${width} ${rTop} Z" fill="${secondaryAccent}" opacity="${isDark ? "0.55" : "1"}" />${topArcRim}
    <circle cx="${Math.round(m * 1.3)}" cy="${Math.round(m * 1.3)}" r="${Math.round(m * 0.34)}" fill="${primaryAccent}"${isGoldLeaf ? ` stroke="${GOLD_STROKE_GRAD_URL}" stroke-width="2"` : ""} />
    <rect x="${Math.round(m * 1.95)}" y="${Math.round(m * 1.18)}" width="${Math.round(m * 1.15)}" height="${barH}" fill="${secondaryAccent}"${isGoldLeaf ? ` stroke="${GOLD_STROKE_GRAD_URL}" stroke-width="1.5"` : ""} opacity="${isDark ? "0.5" : "0.95"}" />
    <path d="M 0 ${height} L 0 ${height - rBottom} A ${rBottom} ${rBottom} 0 0 1 ${rBottom} ${height} Z" fill="${primaryAccent}" />${bottomArcRim}
    <rect x="${width - m - barW}" y="${height - m - barH}" width="${barW}" height="${barH}" fill="${secondaryAccent}"${isGoldLeaf ? ` stroke="${GOLD_STROKE_GRAD_URL}" stroke-width="1.6"` : ""} opacity="${isDark ? "0.65" : "0.95"}" />
    <rect x="${width - m - Math.round(barH * 1.8)}" y="${height - m - Math.round(barH * 2.4)}" width="${Math.round(barH * 1.8)}" height="${barH}" fill="${primaryAccent}"${isGoldLeaf ? ` stroke="${GOLD_STROKE_GRAD_URL}" stroke-width="1.5"` : ""} opacity="0.85" />
  </g>`;
    }

    case "minimal_waves": {
      const topY = Math.round(m * 1.25);
      const topAmp = Math.round(m * 0.28);
      const waveTopY = height - Math.round(m * 1.65);
      const waveLowY = height - Math.round(m * 0.95);
      const waveTopCrestD = `M 0 ${waveTopY} C ${width * 0.28} ${waveTopY - m * 0.65}, ${width * 0.68} ${waveTopY + m * 0.65}, ${width} ${waveTopY - m * 0.15}`;
      const waveLowCrestD = `M 0 ${waveLowY} C ${width * 0.35} ${waveLowY + m * 0.5}, ${width * 0.72} ${waveLowY - m * 0.55}, ${width} ${waveLowY + m * 0.15}`;
      const topCrestMarkup = isGoldLeaf
        ? `\n    <path d="${waveTopCrestD}" fill="none" stroke="${GOLD_STROKE_GRAD_URL}" stroke-width="2.2" opacity="${isDark ? "0.82" : "0.92"}" />`
        : "";
      const lowCrestMarkup = isGoldLeaf
        ? `\n    <path d="${waveLowCrestD}" fill="none" stroke="${GOLD_STROKE_GRAD_URL}" stroke-width="2.6" opacity="0.95" />`
        : "";
      return `
  <g id="motif-minimal-waves">
    <path d="M ${m} ${topY} C ${width * 0.33} ${topY - topAmp}, ${width * 0.66} ${topY + topAmp}, ${width - m} ${topY}" fill="none" stroke="${isGoldLeaf ? GOLD_STROKE_GRAD_URL : primaryAccent}" stroke-width="${isGoldLeaf ? "2.8" : "2.5"}" stroke-linecap="round" opacity="${isGoldLeaf ? "0.92" : "0.7"}" />
    <path d="${waveTopCrestD} L ${width} ${height} L 0 ${height} Z" fill="${secondaryAccent}" opacity="${isDark ? "0.4" : "0.9"}" />${topCrestMarkup}
    <path d="${waveLowCrestD} L ${width} ${height} L 0 ${height} Z" fill="${primaryAccent}" opacity="0.92" />${lowCrestMarkup}
  </g>`;
    }

    case "geometric_frame": {
      const outer = Math.round(m * 0.72);
      const inner = outer + 12;
      const corner = Math.round(m * 0.52);
      const dotR = 3.5;
      const framePrimary = isGoldLeaf ? GOLD_STROKE_GRAD_URL : primaryAccent;
      const frameSecondary = isGoldLeaf ? GOLD_STROKE_GRAD_URL : secondaryAccent;
      const cornerWidth = isGoldLeaf ? "4.2" : "4";
      return `
  <g id="motif-geometric-frame">
    <rect x="${outer}" y="${outer}" width="${width - outer * 2}" height="${height - outer * 2}" fill="none" stroke="${framePrimary}" stroke-width="${isGoldLeaf ? "2.2" : "2"}" opacity="${isGoldLeaf ? "0.85" : "0.55"}" />
    <rect x="${inner}" y="${inner}" width="${width - inner * 2}" height="${height - inner * 2}" fill="none" stroke="${frameSecondary}" stroke-width="1.5" opacity="${isGoldLeaf ? (isDark ? "0.72" : "0.88") : isDark ? "0.45" : "0.9"}" />
    <path d="M ${outer} ${outer + corner} L ${outer} ${outer} L ${outer + corner} ${outer}" fill="none" stroke="${framePrimary}" stroke-width="${cornerWidth}" />
    <rect x="${inner - 4}" y="${inner - 4}" width="8" height="8" transform="rotate(45 ${inner} ${inner})" fill="${framePrimary}" />
    <path d="M ${width - outer - corner} ${outer} L ${width - outer} ${outer} L ${width - outer} ${outer + corner}" fill="none" stroke="${framePrimary}" stroke-width="${cornerWidth}" />
    <rect x="${width - inner - 4}" y="${inner - 4}" width="8" height="8" transform="rotate(45 ${width - inner} ${inner})" fill="${framePrimary}" />
    <path d="M ${outer} ${height - outer - corner} L ${outer} ${height - outer} L ${outer + corner} ${height - outer}" fill="none" stroke="${framePrimary}" stroke-width="${cornerWidth}" />
    <rect x="${inner - 4}" y="${height - inner - 4}" width="8" height="8" transform="rotate(45 ${inner} ${height - inner})" fill="${framePrimary}" />
    <path d="M ${width - outer - corner} ${height - outer} L ${width - outer} ${height - outer} L ${width - outer} ${height - outer - corner}" fill="none" stroke="${framePrimary}" stroke-width="${cornerWidth}" />
    <rect x="${width - inner - 4}" y="${height - inner - 4}" width="8" height="8" transform="rotate(45 ${width - inner} ${height - inner})" fill="${framePrimary}" />
    <circle cx="${width / 2}" cy="${outer}" r="${dotR}" fill="${framePrimary}" />
    <circle cx="${width / 2}" cy="${height - outer}" r="${dotR}" fill="${framePrimary}" />
  </g>`;
    }
  }
}

export function buildExportSvgString(state: PosterState): string {
  const palette = COLOR_PALETTES[state.paletteId];
  const fontSpec = FONTS[state.fontFamily];
  const visualEffect = state.visualEffect ?? "none";
  const isGoldLeaf = visualEffect === "gold_leaf";
  const layout = computePosterLayout(state);
  const {
    width,
    height,
    lines,
    isPlaceholder,
    fontSize,
    lineHeightPx,
    attributionFontSize,
    firstLineY,
    dividerY,
    attributionY,
    textAnchorX,
    isRightAligned,
  } = layout;

  const goldDefsMarkup = isGoldLeaf
    ? `
    <linearGradient id="poster-gold-stroke" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${width}" y2="${height}">
      <stop offset="0%" stop-color="#9E711E" />
      <stop offset="22%" stop-color="#DFB962" />
      <stop offset="45%" stop-color="#FFF3B8" />
      <stop offset="68%" stop-color="#C9982E" />
      <stop offset="100%" stop-color="#8D6014" />
    </linearGradient>
    <linearGradient id="poster-gold-sheen" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${width}" y2="${height}">
      <stop offset="0%" stop-color="#FFF3B8" stop-opacity="0" />
      <stop offset="36%" stop-color="#FFF3B8" stop-opacity="${palette.isDark ? "0.045" : "0.035"}" />
      <stop offset="50%" stop-color="#FDE68A" stop-opacity="${palette.isDark ? "0.08" : "0.06"}" />
      <stop offset="64%" stop-color="#C9982E" stop-opacity="${palette.isDark ? "0.04" : "0.03"}" />
      <stop offset="100%" stop-color="#8D6014" stop-opacity="0" />
    </linearGradient>`
    : "";

  const surfaceMarkup = buildSurfaceSvgMarkup(state, layout);
  const motifMarkup = buildMotifSvgMarkup(
    state.motif,
    width,
    height,
    state.paletteId,
    visualEffect
  );
  const layoutDecorMarkup = buildLayoutDecorSvgMarkup(state, layout);

  const aiPlacements = getAiIllustrationPlacements(state, layout);
  const baseIllusOpacity = palette.isDark ? 0.68 : 0.62;
  const aiIllustrationMarkup =
    state.aiIllustration && aiPlacements.length > 0
      ? `
  <g id="poster-ai-illustration">
${aiPlacements
  .map((box) => {
    const scaleFactor = (box.size / 100).toFixed(4);
    const groupOpacity = (baseIllusOpacity * box.opacityMultiplier).toFixed(3);
    const transformAttr = box.flipX
      ? `translate(${box.x + box.size} ${box.y}) scale(-${scaleFactor} ${scaleFactor})`
      : `translate(${box.x} ${box.y}) scale(${scaleFactor})`;
    const pathsXml = state.aiIllustration!.paths
      .map((p) => {
        const color = resolveIllustrationColor(palette, p.colorRole);
        const fillAttr = p.filled ? color : "none";
        const strokeAttr = p.filled
          ? isGoldLeaf
            ? GOLD_STROKE_GRAD_URL
            : "none"
          : isGoldLeaf
          ? GOLD_STROKE_GRAD_URL
          : color;
        const strokeWidth = p.filled
          ? isGoldLeaf
            ? "0.90"
            : "0"
          : (p.strokeWidth * 1.15).toFixed(2);
        const pathOpacity = isGoldLeaf ? Math.min(1, p.opacity * 1.12) : p.opacity;
        return `      <path d="${escapeXml(p.d)}" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" opacity="${pathOpacity}" />`;
      })
      .join("\n");
    return `    <g transform="${transformAttr}" opacity="${groupOpacity}">
${pathsXml}
    </g>`;
  })
  .join("\n")}
  </g>`
      : "";

  const vignetteMarkup = state.vignette
    ? palette.isDark
      ? `
  <defs>
    <radialGradient id="poster-vignette-grad" cx="50%" cy="50%" r="72%">
      <stop offset="48%" stop-color="#000000" stop-opacity="0" />
      <stop offset="82%" stop-color="#000000" stop-opacity="0.32" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0.56" />
    </radialGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#poster-vignette-grad)" />`
      : `
  <defs>
    <radialGradient id="poster-vignette-grad" cx="50%" cy="50%" r="72%">
      <stop offset="50%" stop-color="#18181B" stop-opacity="0" />
      <stop offset="82%" stop-color="#18181B" stop-opacity="0.08" />
      <stop offset="100%" stop-color="#18181B" stop-opacity="0.18" />
    </radialGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#poster-vignette-grad)" />`
    : "";

  const svgTextAnchor = isRightAligned ? "start" : "middle";

  const linesMarkup = lines
    .map((line, index) => {
      const y = Math.round(firstLineY + index * lineHeightPx);
      return `    <text x="${textAnchorX}" y="${y}" text-anchor="${svgTextAnchor}" dominant-baseline="central" direction="rtl" unicode-bidi="plaintext" fill="${palette.text}" opacity="${isPlaceholder ? "0.35" : "1"}" font-family="${escapeXml(fontSpec.cssFamily)}" font-size="${fontSize}" font-size-adjust="${fontSpec.sizeAdjust}" font-weight="${fontSpec.weight}">${escapeXml(line)}</text>`;
    })
    .join("\n");

  const attributionTrimmed = state.attribution.trim();
  const dividerStroke = isGoldLeaf ? GOLD_STROKE_GRAD_URL : palette.primaryAccent;
  const dividerStrokeWidth = isGoldLeaf ? "2.75" : "2.5";
  const dividerMarkup = isRightAligned
    ? `<line x1="${textAnchorX - 96}" y1="${dividerY}" x2="${textAnchorX}" y2="${dividerY}" stroke="${dividerStroke}" stroke-width="${dividerStrokeWidth}" stroke-linecap="round" />`
    : `<line x1="${textAnchorX - 28}" y1="${dividerY}" x2="${textAnchorX + 28}" y2="${dividerY}" stroke="${dividerStroke}" stroke-width="${dividerStrokeWidth}" stroke-linecap="round" />`;

  const attributionMarkup =
    attributionTrimmed && dividerY !== null && attributionY !== null
      ? `
  <g id="poster-attribution">
    ${dividerMarkup}
    <text x="${textAnchorX}" y="${attributionY}" text-anchor="${svgTextAnchor}" dominant-baseline="central" direction="rtl" unicode-bidi="plaintext" fill="${palette.text}" opacity="0.78" font-family="${escapeXml(fontSpec.cssFamily)}" font-size="${attributionFontSize}" font-size-adjust="${fontSpec.sizeAdjust}" font-weight="400">${escapeXml(attributionTrimmed)}</text>
  </g>`
      : "";

  const appLinkBadge = state.showAppLink
    ? getAppLinkBadgeLayout(state, width, height)
    : null;
  const appLinkText = resolveDisplayLinkText(state);
  const appLinkMarkup = appLinkBadge
    ? `
  <g id="poster-app-link">
    <text x="${appLinkBadge.x}" y="${appLinkBadge.y}" text-anchor="${appLinkBadge.textAnchor}" dominant-baseline="central" direction="ltr" unicode-bidi="plaintext" fill="${appLinkBadge.color}" opacity="${appLinkBadge.opacity}" font-family="&quot;Cairo&quot;, &quot;Readex Pro&quot;, sans-serif" font-size="${appLinkBadge.fontSize}" font-weight="600">${escapeXml(appLinkText)}</text>
  </g>`
    : "";

  const visualEffectMarkup =
    visualEffect === "film_grain"
      ? `
  <defs>
    <filter id="poster-visual-effect" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" seed="11" stitchTiles="stitch" result="noise" />
      <feColorMatrix type="saturate" values="0" in="noise" result="mono" />
      <feComponentTransfer in="mono">
        <feFuncR type="linear" slope="1.75" intercept="-0.38" />
        <feFuncG type="linear" slope="1.75" intercept="-0.38" />
        <feFuncB type="linear" slope="1.75" intercept="-0.38" />
      </feComponentTransfer>
    </filter>
  </defs>
  <rect width="${width}" height="${height}" filter="url(#poster-visual-effect)" opacity="${palette.isDark ? "0.14" : "0.11"}" style="mix-blend-mode: overlay; pointer-events: none;" />`
      : visualEffect === "vintage_noise"
      ? `
  <defs>
    <filter id="poster-visual-effect" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.42" numOctaves="4" seed="27" stitchTiles="stitch" result="noise" />
      <feColorMatrix type="matrix" values="0.39 0.34 0.27 0 0  0.34 0.31 0.25 0 0  0.25 0.23 0.20 0 0  0 0 0 1 0" in="noise" result="warm" />
      <feComponentTransfer in="warm">
        <feFuncR type="linear" slope="2.05" intercept="-0.52" />
        <feFuncG type="linear" slope="2.05" intercept="-0.52" />
        <feFuncB type="linear" slope="2.05" intercept="-0.52" />
      </feComponentTransfer>
    </filter>
  </defs>
  <rect width="${width}" height="${height}" filter="url(#poster-visual-effect)" opacity="${palette.isDark ? "0.19" : "0.17"}" style="mix-blend-mode: overlay; pointer-events: none;" />
  <rect width="${width}" height="${height}" fill="${palette.isDark ? "#000000" : "#B48C50"}" opacity="${palette.isDark ? "0.04" : "0.055"}" style="pointer-events: none;" />`
      : isGoldLeaf
      ? `
  <g id="poster-gold-leaf-sheen" style="pointer-events: none;">
    <rect width="${width}" height="${height}" fill="${GOLD_SHEEN_GRAD_URL}" />
    <rect x="18" y="18" width="${width - 36}" height="${height - 36}" fill="none" stroke="${GOLD_STROKE_GRAD_URL}" stroke-width="1.1" opacity="0.32" />
  </g>`
      : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <defs>
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&amp;family=Cairo:wght@400;600;700&amp;family=Noto+Naskh+Arabic:wght@400;500;600;700&amp;family=Playpen+Sans+Arabic:wght@400;500;600;700&amp;family=Readex+Pro:wght@400;500;700&amp;display=swap');
    </style>${goldDefsMarkup}
  </defs>
  <rect width="${width}" height="${height}" fill="${palette.background}" />
${surfaceMarkup}
${motifMarkup}
${layoutDecorMarkup}${aiIllustrationMarkup}
${vignetteMarkup}
  <g id="poster-typography">
${linesMarkup}
  </g>${attributionMarkup}${appLinkMarkup}${visualEffectMarkup}
</svg>`;
}

function drawSurfaceOnCanvas(
  ctx: CanvasRenderingContext2D,
  state: PosterState,
  layout: ComputedPosterLayout
) {
  const palette = COLOR_PALETTES[state.paletteId];
  const { width, height, notebookMetrics } = layout;
  const { isDark, primaryAccent, secondaryAccent } = palette;

  ctx.save();

  switch (state.surfaceStyle) {
    case "clean_matte":
      break;

    case "radial_halo": {
      const grad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.48,
        0,
        width * 0.5,
        height * 0.48,
        Math.max(width, height) * 0.56
      );
      ctx.save();
      grad.addColorStop(0, secondaryAccent);
      grad.addColorStop(0.62, primaryAccent);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = isDark ? 0.22 : 0.45;
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
      break;
    }

    case "sunset_wash": {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, palette.background);
      grad.addColorStop(0.55, secondaryAccent);
      grad.addColorStop(1, primaryAccent);
      ctx.save();
      ctx.globalAlpha = isDark ? 0.2 : 0.35;
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
      break;
    }

    case "architectural_grid": {
      const step = 48;
      ctx.strokeStyle = isDark
        ? "rgba(255,255,255,0.065)"
        : "rgba(24,24,27,0.055)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = step; x < width; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = step; y < height; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();
      break;
    }

    case "graph_paper": {
      const minor = 24;
      const major = 96;
      const minorStroke = isDark ? "rgba(148,163,184,0.09)" : "rgba(37,99,235,0.10)";
      const majorStroke = isDark ? "rgba(148,163,184,0.20)" : "rgba(37,99,235,0.22)";

      ctx.strokeStyle = minorStroke;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (let x = minor; x < width; x += minor) {
        if (x % major !== 0) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
        }
      }
      for (let y = minor; y < height; y += minor) {
        if (y % major !== 0) {
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
        }
      }
      ctx.stroke();

      ctx.strokeStyle = majorStroke;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let x = major; x < width; x += major) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = major; y < height; y += major) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();
      break;
    }

    case "dotted_journal": {
      const step = 36;
      ctx.fillStyle = isDark ? "rgba(249,250,251,0.18)" : "rgba(24,24,27,0.16)";
      for (let x = step; x < width; x += step) {
        for (let y = step; y < height; y += step) {
          ctx.beginPath();
          ctx.arc(x, y, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case "archival_parchment": {
      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.scale(1, height / width);
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, width * 0.68);
      grad.addColorStop(
        0,
        isDark ? "rgba(202,138,4,0.04)" : "rgba(180,130,70,0.075)"
      );
      grad.addColorStop(
        1,
        isDark ? "rgba(0,0,0,0.25)" : "rgba(140,100,50,0.14)"
      );
      ctx.fillStyle = grad;
      ctx.fillRect(-width / 2, -width / 2, width, width);
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = isDark ? "rgba(202,138,4,0.14)" : "rgba(120,80,40,0.16)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 6]);
      ctx.strokeRect(28, 28, width - 56, height - 56);
      ctx.restore();
      break;
    }

    case "horizon_stripes": {
      const bandH = 38;
      ctx.fillStyle = isDark ? "rgba(255,255,255,0.03)" : "rgba(24,24,27,0.032)";
      for (let y = 0; y < height; y += bandH * 2) {
        ctx.fillRect(0, y, width, bandH);
      }
      break;
    }

    case "islamic_lattice": {
      const cell = 72;
      ctx.strokeStyle = isDark ? "rgba(202,138,4,0.13)" : "rgba(24,24,27,0.075)";
      for (let x = 0; x <= width; x += cell) {
        for (let y = 0; y <= height; y += cell) {
          const cx = x + cell / 2;
          const cy = y + cell / 2;
          const r = cell * 0.42;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cx, cy - r);
          ctx.lineTo(cx + r, cy);
          ctx.lineTo(cx, cy + r);
          ctx.lineTo(cx - r, cy);
          ctx.closePath();
          ctx.stroke();

          ctx.lineWidth = 0.8;
          ctx.strokeRect(cx - r * 0.68, cy - r * 0.68, r * 1.36, r * 1.36);
        }
      }
      break;
    }

    case "vintage_notebook": {
      const ruleYs = getNotebookRulePositions(layout);
      const marginX = width - notebookMetrics.marginX;
      const ruleColor = isDark
        ? "rgba(148, 163, 184, 0.16)"
        : "rgba(37, 99, 235, 0.18)";
      const headerRuleColor = isDark
        ? "rgba(248, 250, 252, 0.24)"
        : "rgba(30, 58, 138, 0.28)";
      const marginColor = isDark
        ? "rgba(239, 68, 68, 0.34)"
        : "rgba(185, 28, 28, 0.34)";

      ctx.fillStyle = isDark
        ? "rgba(255,255,255,0.015)"
        : "rgba(180, 140, 80, 0.045)";
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.strokeStyle = headerRuleColor;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, notebookMetrics.headerY - 6);
      ctx.lineTo(width, notebookMetrics.headerY - 6);
      ctx.stroke();

      ctx.globalAlpha = 1;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, notebookMetrics.headerY);
      ctx.lineTo(width, notebookMetrics.headerY);
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = ruleColor;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (const y of ruleYs) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      ctx.save();
      ctx.strokeStyle = marginColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(marginX, 0);
      ctx.lineTo(marginX, height);
      ctx.stroke();

      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(marginX + 6, 0);
      ctx.lineTo(marginX + 6, height);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = headerRuleColor;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (
        let y = notebookMetrics.firstRuleY;
        y <= notebookMetrics.lastRuleY;
        y += notebookMetrics.lineStep * 2
      ) {
        ctx.moveTo(width - 22, y);
        ctx.lineTo(width - 6, y);
      }
      ctx.stroke();
      ctx.restore();
      break;
    }
  }

  ctx.restore();
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function createGoldLeafCanvasGradient(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): CanvasGradient {
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, "#9E711E");
  grad.addColorStop(0.22, "#DFB962");
  grad.addColorStop(0.45, "#FFF3B8");
  grad.addColorStop(0.68, "#C9982E");
  grad.addColorStop(1, "#8D6014");
  return grad;
}

function drawLayoutDecorOnCanvas(
  ctx: CanvasRenderingContext2D,
  state: PosterState,
  layout: ComputedPosterLayout
) {
  const palette = COLOR_PALETTES[state.paletteId];
  const { width, height, textAnchorX, textBlockTopY, textBlockHeight, cardMetrics, safeBox } = layout;
  const { primaryAccent, secondaryAccent, isDark } = palette;
  const isGoldLeaf = (state.visualEffect ?? "none") === "gold_leaf";
  const goldGrad = isGoldLeaf ? createGoldLeafCanvasGradient(ctx, width, height) : null;

  ctx.save();

  switch (state.layoutStyle) {
    case "centered_classic":
      break;

    case "editorial_modern": {
      const barX = textAnchorX + 26;
      const barTop = Math.round(textBlockTopY + 6);
      const barH = Math.max(48, Math.round(textBlockHeight - 12));

      ctx.fillStyle = goldGrad ?? primaryAccent;
      drawRoundedRectPath(ctx, barX, barTop, 6, barH, 3);
      ctx.fill();
      if (goldGrad) {
        ctx.strokeStyle = goldGrad;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }

      ctx.save();
      ctx.globalAlpha = isGoldLeaf ? 0.95 : isDark ? 0.85 : 1;
      ctx.fillStyle = secondaryAccent;
      ctx.beginPath();
      ctx.arc(barX + 3, barTop - 18, 4.5, 0, Math.PI * 2);
      ctx.fill();
      if (goldGrad) {
        ctx.strokeStyle = goldGrad;
        ctx.lineWidth = 1.75;
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case "framed_card": {
      const { x, y, w, h, rx, shadowOffset } = cardMetrics;
      const cardFill = isDark ? "#1B1E23" : "#FFFFFF";
      const borderStroke =
        goldGrad ?? (isDark ? "rgba(249,250,251,0.16)" : "rgba(24,24,27,0.12)");

      ctx.save();
      ctx.globalAlpha = isDark ? 0.35 : 0.85;
      ctx.fillStyle = secondaryAccent;
      drawRoundedRectPath(ctx, x - shadowOffset, y + shadowOffset, w, h, rx);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = cardFill;
      drawRoundedRectPath(ctx, x, y, w, h, rx);
      ctx.fill();

      ctx.strokeStyle = borderStroke;
      ctx.lineWidth = isGoldLeaf ? 2.1 : 1.5;
      ctx.stroke();

      if (goldGrad) {
        ctx.save();
        ctx.globalAlpha = 0.45;
        ctx.strokeStyle = goldGrad;
        ctx.lineWidth = 0.95;
        drawRoundedRectPath(ctx, x + 11, y + 11, w - 22, h - 22, Math.max(2, rx - 7));
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.globalAlpha = isGoldLeaf ? 0.85 : 0.45;
      ctx.strokeStyle = goldGrad ?? primaryAccent;
      ctx.lineWidth = isGoldLeaf ? 1.8 : 1.5;
      ctx.beginPath();
      ctx.moveTo(x + 36, y + 28);
      ctx.lineTo(x + w - 36, y + 28);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = goldGrad ?? primaryAccent;
      ctx.beginPath();
      ctx.arc(x + w - 36, y + 28, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case "bold_editorial": {
      const pillW = 76;
      const pillY = Math.round(textBlockTopY - 38);
      const quoteTopY = Math.round(textBlockTopY - 22);
      const quoteBottomY = Math.round(textBlockTopY + textBlockHeight + 18);
      const quoteRightX = Math.min(width - 90, Math.round(safeBox.right + 16));
      const quoteLeftX = Math.max(90, Math.round(safeBox.left - 16));

      ctx.fillStyle = goldGrad ?? primaryAccent;
      drawRoundedRectPath(ctx, textAnchorX - pillW / 2, pillY, pillW, 5, 2.5);
      ctx.fill();

      ctx.save();
      ctx.globalAlpha = isGoldLeaf ? 0.36 : 0.28;
      ctx.fillStyle = goldGrad ?? primaryAccent;
      ctx.font = '700 96px "Amiri", serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("«", quoteRightX, quoteTopY);
      ctx.fillText("»", quoteLeftX, quoteBottomY);
      ctx.restore();
      break;
    }
  }

  ctx.restore();
}

function drawMotifOnCanvas(
  ctx: CanvasRenderingContext2D,
  motif: MotifId,
  width: number,
  height: number,
  paletteId: PaletteId,
  visualEffect: VisualEffectId = "none"
) {
  const palette = COLOR_PALETTES[paletteId];
  const m = Math.round(Math.min(width, height) * 0.055);
  const { primaryAccent, secondaryAccent, isDark } = palette;
  const isGoldLeaf = visualEffect === "gold_leaf";
  const goldGrad = isGoldLeaf ? createGoldLeafCanvasGradient(ctx, width, height) : null;

  ctx.save();

  switch (motif) {
    case "circle_horizon": {
      const r = Math.round(Math.min(width, height) * 0.145);
      const sunCx = width / 2;
      const sunCy = height + Math.round(r * 0.28);
      const lineY = height - Math.round(m * 1.05);
      const topCircleCx = width - Math.round(m * 1.45);
      const topCircleCy = Math.round(m * 1.45);
      const smallR = Math.round(m * 0.42);
      const ringR = Math.round(m * 0.72);

      ctx.save();
      ctx.globalAlpha = isGoldLeaf ? (isDark ? 0.88 : 0.96) : isDark ? 0.45 : 0.95;
      ctx.strokeStyle = goldGrad ?? secondaryAccent;
      ctx.lineWidth = isGoldLeaf ? 2.4 : 2;
      ctx.beginPath();
      ctx.arc(topCircleCx, topCircleCy, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = primaryAccent;
      ctx.beginPath();
      ctx.arc(topCircleCx, topCircleCy, smallR, 0, Math.PI * 2);
      ctx.fill();
      if (goldGrad) {
        ctx.strokeStyle = goldGrad;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.save();
      ctx.globalAlpha = isGoldLeaf ? 0.85 : 0.55;
      ctx.fillStyle = primaryAccent;
      ctx.beginPath();
      ctx.arc(Math.round(m * 1.25), Math.round(m * 1.45), Math.round(m * 0.14), 0, Math.PI * 2);
      ctx.fill();
      if (goldGrad) {
        ctx.strokeStyle = goldGrad;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = isGoldLeaf ? (isDark ? 0.85 : 0.95) : isDark ? 0.45 : 1;
      ctx.strokeStyle = goldGrad ?? secondaryAccent;
      ctx.lineWidth = isGoldLeaf ? 2.4 : 2;
      ctx.beginPath();
      ctx.moveTo(m, lineY);
      ctx.lineTo(width - m, lineY);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = primaryAccent;
      ctx.beginPath();
      ctx.arc(sunCx, sunCy, r, 0, Math.PI * 2);
      ctx.fill();
      if (goldGrad) {
        ctx.strokeStyle = goldGrad;
        ctx.lineWidth = 2.75;
        ctx.stroke();
      }
      break;
    }

    case "bauhaus_arch": {
      const rTop = Math.round(m * 2.5);
      const rBottom = Math.round(m * 2.75);
      const barW = Math.round(m * 1.9);
      const barH = Math.round(m * 0.24);

      ctx.save();
      ctx.globalAlpha = isDark ? 0.55 : 1;
      ctx.fillStyle = secondaryAccent;
      ctx.beginPath();
      ctx.moveTo(width, 0);
      ctx.lineTo(width - rTop, 0);
      ctx.arc(width, 0, rTop, Math.PI, Math.PI / 2, true);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      if (goldGrad) {
        ctx.save();
        ctx.globalAlpha = 0.92;
        ctx.strokeStyle = goldGrad;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(width, 0, rTop, Math.PI, Math.PI / 2, true);
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = primaryAccent;
      ctx.beginPath();
      ctx.arc(Math.round(m * 1.3), Math.round(m * 1.3), Math.round(m * 0.34), 0, Math.PI * 2);
      ctx.fill();
      if (goldGrad) {
        ctx.strokeStyle = goldGrad;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.save();
      ctx.globalAlpha = isDark ? 0.5 : 0.95;
      ctx.fillStyle = secondaryAccent;
      ctx.fillRect(
        Math.round(m * 1.95),
        Math.round(m * 1.18),
        Math.round(m * 1.15),
        barH
      );
      if (goldGrad) {
        ctx.strokeStyle = goldGrad;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(
          Math.round(m * 1.95),
          Math.round(m * 1.18),
          Math.round(m * 1.15),
          barH
        );
      }
      ctx.restore();

      ctx.fillStyle = primaryAccent;
      ctx.beginPath();
      ctx.moveTo(0, height);
      ctx.lineTo(0, height - rBottom);
      ctx.arc(0, height, rBottom, -Math.PI / 2, 0, false);
      ctx.closePath();
      ctx.fill();

      if (goldGrad) {
        ctx.save();
        ctx.globalAlpha = 0.95;
        ctx.strokeStyle = goldGrad;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(0, height, rBottom, -Math.PI / 2, 0, false);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.globalAlpha = isDark ? 0.65 : 0.95;
      ctx.fillStyle = secondaryAccent;
      ctx.fillRect(width - m - barW, height - m - barH, barW, barH);
      if (goldGrad) {
        ctx.strokeStyle = goldGrad;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(width - m - barW, height - m - barH, barW, barH);
      }
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = primaryAccent;
      ctx.fillRect(
        width - m - Math.round(barH * 1.8),
        height - m - Math.round(barH * 2.4),
        Math.round(barH * 1.8),
        barH
      );
      if (goldGrad) {
        ctx.strokeStyle = goldGrad;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(
          width - m - Math.round(barH * 1.8),
          height - m - Math.round(barH * 2.4),
          Math.round(barH * 1.8),
          barH
        );
      }
      ctx.restore();
      break;
    }

    case "minimal_waves": {
      const topY = Math.round(m * 1.25);
      const topAmp = Math.round(m * 0.28);
      const waveTopY = height - Math.round(m * 1.65);
      const waveLowY = height - Math.round(m * 0.95);

      ctx.save();
      ctx.globalAlpha = isGoldLeaf ? 0.92 : 0.7;
      ctx.strokeStyle = goldGrad ?? primaryAccent;
      ctx.lineWidth = isGoldLeaf ? 2.8 : 2.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(m, topY);
      ctx.bezierCurveTo(
        width * 0.33,
        topY - topAmp,
        width * 0.66,
        topY + topAmp,
        width - m,
        topY
      );
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = isDark ? 0.4 : 0.9;
      ctx.fillStyle = secondaryAccent;
      ctx.beginPath();
      ctx.moveTo(0, waveTopY);
      ctx.bezierCurveTo(
        width * 0.28,
        waveTopY - m * 0.65,
        width * 0.68,
        waveTopY + m * 0.65,
        width,
        waveTopY - m * 0.15
      );
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      if (goldGrad) {
        ctx.save();
        ctx.globalAlpha = isDark ? 0.82 : 0.92;
        ctx.strokeStyle = goldGrad;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, waveTopY);
        ctx.bezierCurveTo(
          width * 0.28,
          waveTopY - m * 0.65,
          width * 0.68,
          waveTopY + m * 0.65,
          width,
          waveTopY - m * 0.15
        );
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = primaryAccent;
      ctx.beginPath();
      ctx.moveTo(0, waveLowY);
      ctx.bezierCurveTo(
        width * 0.35,
        waveLowY + m * 0.5,
        width * 0.72,
        waveLowY - m * 0.55,
        width,
        waveLowY + m * 0.15
      );
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      if (goldGrad) {
        ctx.save();
        ctx.globalAlpha = 0.95;
        ctx.strokeStyle = goldGrad;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(0, waveLowY);
        ctx.bezierCurveTo(
          width * 0.35,
          waveLowY + m * 0.5,
          width * 0.72,
          waveLowY - m * 0.55,
          width,
          waveLowY + m * 0.15
        );
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case "geometric_frame": {
      const outer = Math.round(m * 0.72);
      const inner = outer + 12;
      const corner = Math.round(m * 0.52);
      const dotR = 3.5;
      const framePrimary = goldGrad ?? primaryAccent;
      const frameSecondary = goldGrad ?? secondaryAccent;

      ctx.save();
      ctx.globalAlpha = isGoldLeaf ? 0.85 : 0.55;
      ctx.strokeStyle = framePrimary;
      ctx.lineWidth = isGoldLeaf ? 2.2 : 2;
      ctx.strokeRect(outer, outer, width - outer * 2, height - outer * 2);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = isGoldLeaf ? (isDark ? 0.72 : 0.88) : isDark ? 0.45 : 0.9;
      ctx.strokeStyle = frameSecondary;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(inner, inner, width - inner * 2, height - inner * 2);
      ctx.restore();

      ctx.strokeStyle = framePrimary;
      ctx.lineWidth = isGoldLeaf ? 4.2 : 4;
      ctx.beginPath();
      ctx.moveTo(outer, outer + corner);
      ctx.lineTo(outer, outer);
      ctx.lineTo(outer + corner, outer);
      ctx.moveTo(width - outer - corner, outer);
      ctx.lineTo(width - outer, outer);
      ctx.lineTo(width - outer, outer + corner);
      ctx.moveTo(outer, height - outer - corner);
      ctx.lineTo(outer, height - outer);
      ctx.lineTo(outer + corner, height - outer);
      ctx.moveTo(width - outer - corner, height - outer);
      ctx.lineTo(width - outer, height - outer);
      ctx.lineTo(width - outer, height - outer - corner);
      ctx.stroke();

      const drawDiamond = (cx: number, cy: number) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = goldGrad ?? primaryAccent;
        ctx.fillRect(-4, -4, 8, 8);
        ctx.restore();
      };

      drawDiamond(inner, inner);
      drawDiamond(width - inner, inner);
      drawDiamond(inner, height - inner);
      drawDiamond(width - inner, height - inner);

      ctx.fillStyle = framePrimary;
      ctx.beginPath();
      ctx.arc(width / 2, outer, dotR, 0, Math.PI * 2);
      ctx.arc(width / 2, height - outer, dotR, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

async function ensurePosterFontsReady(
  state: PosterState,
  layout: ComputedPosterLayout,
  maxWaitMs?: number
): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;

  const fontSpec = FONTS[state.fontFamily];
  const sampleText = `${state.text} ${state.attribution} «»`.trim() || "أ";
  const alreadyLoaded =
    typeof document.fonts.check === "function" &&
    document.fonts.check(
      `${fontSpec.weight} ${layout.fontSize}px ${fontSpec.cssFamily}`,
      sampleText
    );

  if (alreadyLoaded) {
    return;
  }

  const loadWork = (async () => {
    try {
      await document.fonts.ready;
      await Promise.all([
        document.fonts.load(
          `${fontSpec.weight} ${layout.fontSize}px "${fontSpec.id}"`,
          sampleText
        ),
        document.fonts.load(
          `400 ${layout.attributionFontSize}px "${fontSpec.id}"`,
          sampleText
        ),
        document.fonts.load(`700 96px "Amiri"`, "«»"),
        document.fonts.load(`600 18px "Cairo"`, "abcdefg0123"),
      ]);
    } catch {
      // Continue gracefully with fallback glyphs
    }
  })();

  if (maxWaitMs && maxWaitMs > 0) {
    await Promise.race([
      loadWork,
      new Promise<void>((resolve) => setTimeout(resolve, maxWaitMs)),
    ]);
  } else {
    await loadWork;
  }
}

function renderPosterToCanvas(
  state: PosterState,
  scale: number,
  layout: ComputedPosterLayout
): HTMLCanvasElement {
  const palette = COLOR_PALETTES[state.paletteId];
  const fontSpec = FONTS[state.fontFamily];
  const {
    width,
    height,
    lines,
    isPlaceholder,
    adjustedFontSize,
    lineHeightPx,
    firstLineY,
    dividerY,
    attributionY,
    textAnchorX,
    isRightAligned,
  } = layout;
  const adjustedAttributionFontSize = Math.max(
    18,
    Math.round(adjustedFontSize * 0.38)
  );

  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("تعذّر تهيئة لوحة الرسم لتصدير الصورة.");
  }

  ctx.scale(scale, scale);

  const visualEffect = state.visualEffect ?? "none";
  const isGoldLeaf = visualEffect === "gold_leaf";

  // 1. Background
  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, width, height);

  // 2. Paper / Surface Style
  drawSurfaceOnCanvas(ctx, state, layout);

  // 3. Geometric Motif
  drawMotifOnCanvas(
    ctx,
    state.motif,
    width,
    height,
    state.paletteId,
    visualEffect
  );

  // 4. Layout Style Decorations
  drawLayoutDecorOnCanvas(ctx, state, layout);

  // 4.2. Delicate AI Vector Illustration (adapted to current palette & background)
  const aiPlacements = getAiIllustrationPlacements(state, layout);
  if (state.aiIllustration && aiPlacements.length > 0 && typeof Path2D !== "undefined") {
    const baseIllusOpacity = palette.isDark ? 0.68 : 0.62;
    const localGoldGrad = isGoldLeaf
      ? createGoldLeafCanvasGradient(ctx, 100, 100)
      : null;
    for (const box of aiPlacements) {
      ctx.save();
      if (box.flipX) {
        ctx.translate(box.x + box.size, box.y);
        ctx.scale(-box.size / 100, box.size / 100);
      } else {
        ctx.translate(box.x, box.y);
        ctx.scale(box.size / 100, box.size / 100);
      }
      for (const p of state.aiIllustration.paths) {
        try {
          const path2d = new Path2D(p.d);
          const color = resolveIllustrationColor(palette, p.colorRole);
          ctx.save();
          ctx.globalAlpha =
            baseIllusOpacity *
            box.opacityMultiplier *
            (isGoldLeaf ? Math.min(1, p.opacity * 1.12) : p.opacity);
          if (p.filled) {
            ctx.fillStyle = color;
            ctx.fill(path2d);
            if (localGoldGrad) {
              ctx.strokeStyle = localGoldGrad;
              ctx.lineWidth = 0.9;
              ctx.lineCap = "round";
              ctx.lineJoin = "round";
              ctx.stroke(path2d);
            }
          } else {
            ctx.strokeStyle = localGoldGrad ?? color;
            ctx.lineWidth = p.strokeWidth * 1.15;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.stroke(path2d);
          }
          ctx.restore();
        } catch {
          // Ignore invalid Path2D segment safely
        }
      }
      ctx.restore();
    }
  }

  // 4.5. Optional Vignette edge shading
  if (state.vignette) {
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.scale(1, height / width);
    const rOuter = width * 0.72;
    const vGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, rOuter);
    if (palette.isDark) {
      vGrad.addColorStop(0.48, "rgba(0, 0, 0, 0)");
      vGrad.addColorStop(0.82, "rgba(0, 0, 0, 0.32)");
      vGrad.addColorStop(1, "rgba(0, 0, 0, 0.56)");
    } else {
      vGrad.addColorStop(0.5, "rgba(24, 24, 27, 0)");
      vGrad.addColorStop(0.82, "rgba(24, 24, 27, 0.08)");
      vGrad.addColorStop(1, "rgba(24, 24, 27, 0.18)");
    }
    ctx.fillStyle = vGrad;
    ctx.fillRect(-width / 2, -width / 2, width, width);
    ctx.restore();
  }

  // 5. Balanced Arabic Typography
  ctx.save();
  ctx.direction = "rtl";
  ctx.textAlign = isRightAligned ? "right" : "center";
  ctx.textBaseline = "middle";
  ctx.globalAlpha = isPlaceholder ? 0.35 : 1;
  ctx.fillStyle = palette.text;
  ctx.font = `${fontSpec.weight} ${adjustedFontSize}px ${fontSpec.cssFamily}`;

  lines.forEach((line, index) => {
    const y = Math.round(firstLineY + index * lineHeightPx);
    ctx.fillText(line, textAnchorX, y);
  });
  ctx.restore();

  // 6. Optional Attribution
  const attributionTrimmed = state.attribution.trim();
  if (attributionTrimmed && dividerY !== null && attributionY !== null) {
    ctx.save();
    ctx.strokeStyle = isGoldLeaf
      ? createGoldLeafCanvasGradient(ctx, width, height)
      : palette.primaryAccent;
    ctx.lineWidth = isGoldLeaf ? 2.75 : 2.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    if (isRightAligned) {
      ctx.moveTo(textAnchorX - 96, dividerY);
      ctx.lineTo(textAnchorX, dividerY);
    } else {
      ctx.moveTo(textAnchorX - 28, dividerY);
      ctx.lineTo(textAnchorX + 28, dividerY);
    }
    ctx.stroke();

    ctx.direction = "rtl";
    ctx.textAlign = isRightAligned ? "right" : "center";
    ctx.textBaseline = "middle";
    ctx.globalAlpha = 0.78;
    ctx.fillStyle = palette.text;
    ctx.font = `400 ${adjustedAttributionFontSize}px ${fontSpec.cssFamily}`;
    ctx.fillText(attributionTrimmed, textAnchorX, attributionY);
    ctx.restore();
  }

  // 7. Short Clear App Link at Bottom Corner (Never in center)
  if (state.showAppLink) {
    const badge = getAppLinkBadgeLayout(state, width, height);
    ctx.save();
    ctx.direction = "ltr";
    ctx.textAlign = badge.canvasAlign;
    ctx.textBaseline = "middle";
    ctx.globalAlpha = badge.opacity;
    ctx.fillStyle = badge.color;
    ctx.font = `600 ${badge.fontSize}px "Cairo", "Readex Pro", sans-serif`;
    ctx.fillText(resolveDisplayLinkText(state), badge.x, badge.y);
    ctx.restore();
  }

  // 8. Visual Effect Overlay (Film Grain / Vintage Noise / Gold Leaf Sheen)
  if (visualEffect === "gold_leaf") {
    ctx.save();
    const sheenGrad = ctx.createLinearGradient(0, 0, width, height);
    sheenGrad.addColorStop(0, "rgba(255, 243, 184, 0)");
    sheenGrad.addColorStop(
      0.36,
      palette.isDark ? "rgba(255, 243, 184, 0.045)" : "rgba(255, 243, 184, 0.035)"
    );
    sheenGrad.addColorStop(
      0.5,
      palette.isDark ? "rgba(253, 230, 138, 0.08)" : "rgba(253, 230, 138, 0.06)"
    );
    sheenGrad.addColorStop(
      0.64,
      palette.isDark ? "rgba(201, 152, 46, 0.04)" : "rgba(201, 152, 46, 0.03)"
    );
    sheenGrad.addColorStop(1, "rgba(141, 96, 20, 0)");
    ctx.fillStyle = sheenGrad;
    ctx.fillRect(0, 0, width, height);

    ctx.globalAlpha = 0.32;
    ctx.strokeStyle = createGoldLeafCanvasGradient(ctx, width, height);
    ctx.lineWidth = 1.1;
    ctx.strokeRect(18, 18, width - 36, height - 36);
    ctx.restore();
  } else if (visualEffect !== "none") {
    const tileSize = visualEffect === "film_grain" ? 240 : 180;
    const tileCanvas = document.createElement("canvas");
    tileCanvas.width = tileSize;
    tileCanvas.height = tileSize;
    const tileCtx = tileCanvas.getContext("2d");
    if (tileCtx) {
      const imgData = tileCtx.createImageData(tileSize, tileSize);
      const data = imgData.data;
      let seed = visualEffect === "film_grain" ? 1337 : 4242;
      const rand = () => {
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      const isVintage = visualEffect === "vintage_noise";
      for (let i = 0; i < data.length; i += 4) {
        const n = (rand() + rand()) * 0.5;
        const v = Math.max(0, Math.min(255, Math.round(n * 255)));
        data[i] = isVintage ? Math.min(255, Math.round(v * 1.06)) : v;
        data[i + 1] = isVintage ? Math.round(v * 0.98) : v;
        data[i + 2] = isVintage ? Math.round(v * 0.85) : v;
        data[i + 3] = 255;
      }
      tileCtx.putImageData(imgData, 0, 0);

      const pattern = ctx.createPattern(tileCanvas, "repeat");
      if (pattern) {
        ctx.save();
        ctx.globalCompositeOperation = "overlay";
        ctx.globalAlpha =
          visualEffect === "film_grain"
            ? palette.isDark
              ? 0.14
              : 0.11
            : palette.isDark
            ? 0.19
            : 0.17;
        if (isVintage) {
          ctx.scale(1.6, 1.6);
          ctx.fillStyle = pattern;
          ctx.fillRect(0, 0, width / 1.6, height / 1.6);
        } else {
          ctx.fillStyle = pattern;
          ctx.fillRect(0, 0, width, height);
        }
        ctx.restore();
      }

      if (isVintage) {
        ctx.save();
        ctx.fillStyle = palette.isDark ? "#000000" : "#B48C50";
        ctx.globalAlpha = palette.isDark ? 0.04 : 0.055;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }
    }
  }

  return canvas;
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(",");
  const mimeMatch = header.match(/data:([^;]+)/);
  const mime = mimeMatch?.[1] || "image/png";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

async function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  const blob = await new Promise<Blob | null>((resolve) => {
    try {
      canvas.toBlob(resolve, "image/png", 1.0);
    } catch {
      resolve(null);
    }
  });
  if (blob && blob.size > 0) {
    return blob;
  }

  // Synchronous fallback via data URL if canvas.toBlob returns null on older WebViews
  const fallbackBlob = dataUrlToBlob(canvas.toDataURL("image/png"));
  if (fallbackBlob.size === 0) {
    throw new Error("تعذّر إنشاء ملف PNG.");
  }
  return fallbackBlob;
}

export async function generateInstantPosterBlob(
  state: PosterState,
  scale: number = 2
): Promise<Blob> {
  const layout = computePosterLayout(state);
  await ensurePosterFontsReady(state, layout, 180);
  const finalLayout = computePosterLayout(state);
  const canvas = renderPosterToCanvas(state, scale, finalLayout);
  return canvasToPngBlob(canvas);
}

export async function renderPosterPngBlob(
  state: PosterState,
  scale: number = 3
): Promise<Blob> {
  const initialLayout = computePosterLayout(state);
  await ensurePosterFontsReady(state, initialLayout);
  const finalLayout = computePosterLayout(state);
  const canvas = renderPosterToCanvas(state, scale, finalLayout);
  return canvasToPngBlob(canvas);
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function exportPosterPng(state: PosterState): Promise<void> {
  const blob = await renderPosterPngBlob(state, 3);
  triggerBlobDownload(
    blob,
    `arabic-poster-${state.aspectRatio.replace(":", "x")}-3x.png`
  );
}

export async function copyPosterPng(state: PosterState): Promise<void> {
  if (
    typeof navigator === "undefined" ||
    !navigator.clipboard ||
    typeof navigator.clipboard.write !== "function" ||
    typeof ClipboardItem === "undefined"
  ) {
    throw new Error("المتصفح الحالي لا يدعم نسخ الصور إلى الحافظة.");
  }

  const blob = await renderPosterPngBlob(state, 3);
  await navigator.clipboard.write([
    new ClipboardItem({ "image/png": blob }),
  ]);
}

function isShareCancelledError(err: unknown): boolean {
  return err instanceof Error && err.name === "AbortError";
}

function canInvokeSharePayload(payload: ShareData): boolean {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
    return false;
  }
  if (typeof navigator.canShare !== "function") {
    return true;
  }
  try {
    return navigator.canShare(payload);
  } catch {
    return false;
  }
}

export async function tryNativeSharePoster(
  state: PosterState,
  pregeneratedBlob?: Blob
): Promise<"shared" | "cancelled" | "unsupported"> {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
    return "unsupported";
  }

  const rawShortLink = state.shortLinkText.trim();
  const shortUrl = rawShortLink
    ? rawShortLink.startsWith("http://") || rawShortLink.startsWith("https://")
      ? rawShortLink
      : `https://${rawShortLink.replace(/^\/+/, "")}`
    : getPublicAppUrl();

  const quoteLine = state.attribution.trim()
    ? `${state.text.trim()} — ${state.attribution.trim()}`
    : state.text.trim();
  const shareText = quoteLine
    ? `${quoteLine}\n\nصُمّم عبر استوديو الملصق العربي:\n${shortUrl}`
    : `استوديو الملصق العربي:\n${shortUrl}`;

  try {
    // Generate an immediate image Blob so mobile apps (WhatsApp, Telegram, etc.)
    // receive the poster as a real image file without losing user-gesture activation.
    const blob = pregeneratedBlob ?? (await generateInstantPosterBlob(state, 2));
    const safeRatio = state.aspectRatio.replace(":", "x");
    const filename = `arabic-poster-${safeRatio}.png`;
    const file = new File([blob], filename, {
      type: blob.type || "image/png",
      lastModified: Date.now(),
    });

    // Ordered from richest image+caption share down to pure image file share
    // (some Android/iOS targets like WhatsApp or Telegram reject combined text+files in canShare).
    const filePayloads: ShareData[] = [
      { files: [file], title: "ملصق عربي فني", text: shareText },
      { files: [file], title: "ملصق عربي فني" },
      { files: [file] },
    ];

    for (const payload of filePayloads) {
      if (!canInvokeSharePayload(payload)) continue;
      try {
        await navigator.share(payload);
        return "shared";
      } catch (err) {
        if (isShareCancelledError(err)) {
          return "cancelled";
        }
        // Try the next simpler file payload before falling back to URL/text share
      }
    }

    // Fallback: share link + text natively if file sharing is unsupported on this browser
    const textPayload: ShareData = {
      title: "ملصق عربي فني",
      text: shareText,
      url: shortUrl,
    };
    if (canInvokeSharePayload(textPayload)) {
      await navigator.share(textPayload);
      return "shared";
    }

    return "unsupported";
  } catch (err) {
    if (isShareCancelledError(err)) {
      return "cancelled";
    }
    return "unsupported";
  }
}

export function exportPosterSvg(state: PosterState): void {
  const svgString = buildExportSvgString(state);
  const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
  triggerBlobDownload(
    blob,
    `arabic-poster-${state.aspectRatio.replace(":", "x")}.svg`
  );
}
