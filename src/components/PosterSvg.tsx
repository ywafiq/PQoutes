import React, { useEffect, useId, useState } from "react";
import { COLOR_PALETTES, FONTS } from "../lib/posterConfig";
import {
  ComputedPosterLayout,
  computePosterLayout,
  getAiIllustrationPlacements,
  getAppLinkBadgeLayout,
  getNotebookRulePositions,
  PosterState,
  resolveDisplayLinkText,
  resolveIllustrationColor,
} from "../lib/posterRenderer";

interface PosterSvgProps {
  state: PosterState;
  layout?: ComputedPosterLayout;
  className?: string;
}

export const PosterSvg: React.FC<PosterSvgProps> = ({
  state,
  layout: externalLayout,
  className = "",
}) => {
  const uid = useId().replace(/:/g, "");
  const haloGradId = `poster-halo-${uid}`;
  const sunsetGradId = `poster-sunset-${uid}`;
  const parchmentGradId = `poster-parchment-${uid}`;
  const vignetteGradId = `poster-vignette-${uid}`;
  const effectFilterId = `poster-effect-${uid}`;
  const goldStrokeGradId = `poster-gold-stroke-${uid}`;
  const goldSheenGradId = `poster-gold-sheen-${uid}`;

  const [, setFontVersion] = useState(0);

  const palette = COLOR_PALETTES[state.paletteId];
  const fontSpec = FONTS[state.fontFamily];
  const isGoldLeaf = (state.visualEffect ?? "none") === "gold_leaf";
  const goldPaint = `url(#${goldStrokeGradId})`;

  useEffect(() => {
    if (externalLayout) return;
    if (typeof document === "undefined" || !("fonts" in document)) return;
    let active = true;
    const bump = () => {
      if (active) setFontVersion((v) => v + 1);
    };
    const sample = state.text.trim() || "أبجد هوز";
    document.fonts
      .load(`${fontSpec.weight} 48px "${fontSpec.id}"`, sample)
      .then(bump)
      .catch(() => {});
    document.fonts.ready.then(bump).catch(() => {});
    document.fonts.addEventListener?.("loadingdone", bump);
    return () => {
      active = false;
      document.fonts.removeEventListener?.("loadingdone", bump);
    };
  }, [externalLayout, fontSpec.id, fontSpec.weight, state.text]);

  const layout = externalLayout ?? computePosterLayout(state);

  const {
    width,
    height,
    lines,
    isPlaceholder,
    fontSize,
    lineHeightPx,
    attributionFontSize,
    firstLineY,
    textBlockTopY,
    textBlockHeight,
    dividerY,
    attributionY,
    textAnchorX,
    isRightAligned,
    safeBox,
    notebookMetrics,
    cardMetrics,
  } = layout;

  const m = Math.round(Math.min(width, height) * 0.055);
  const { primaryAccent, secondaryAccent, isDark } = palette;

  const renderSurface = () => {
    switch (state.surfaceStyle) {
      case "clean_matte":
        return null;

      case "radial_halo":
        return (
          <>
            <defs>
              <radialGradient id={haloGradId} cx="50%" cy="48%" r="54%">
                <stop
                  offset="0%"
                  stopColor={secondaryAccent}
                  stopOpacity={isDark ? 0.24 : 0.75}
                />
                <stop
                  offset="62%"
                  stopColor={primaryAccent}
                  stopOpacity={isDark ? 0.08 : 0.06}
                />
                <stop offset="100%" stopColor={palette.background} stopOpacity={0} />
              </radialGradient>
            </defs>
            <rect width={width} height={height} fill={`url(#${haloGradId})`} />
          </>
        );

      case "sunset_wash":
        return (
          <>
            <defs>
              <linearGradient id={sunsetGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={palette.background} stopOpacity={1} />
                <stop
                  offset="55%"
                  stopColor={secondaryAccent}
                  stopOpacity={isDark ? 0.22 : 0.55}
                />
                <stop
                  offset="100%"
                  stopColor={primaryAccent}
                  stopOpacity={isDark ? 0.18 : 0.14}
                />
              </linearGradient>
            </defs>
            <rect width={width} height={height} fill={`url(#${sunsetGradId})`} />
          </>
        );

      case "architectural_grid": {
        const step = 48;
        const lineStroke = isDark ? "rgba(255,255,255,0.065)" : "rgba(24,24,27,0.055)";
        const verticals: number[] = [];
        for (let x = step; x < width; x += step) verticals.push(x);
        const horizontals: number[] = [];
        for (let y = step; y < height; y += step) horizontals.push(y);

        return (
          <g>
            {verticals.map((x) => (
              <line
                key={`vx-${x}`}
                x1={x}
                y1={0}
                x2={x}
                y2={height}
                stroke={lineStroke}
                strokeWidth={1}
              />
            ))}
            {horizontals.map((y) => (
              <line
                key={`hy-${y}`}
                x1={0}
                y1={y}
                x2={width}
                y2={y}
                stroke={lineStroke}
                strokeWidth={1}
              />
            ))}
          </g>
        );
      }

      case "graph_paper": {
        const minor = 24;
        const major = 96;
        const minorStroke = isDark ? "rgba(148,163,184,0.09)" : "rgba(37,99,235,0.10)";
        const majorStroke = isDark ? "rgba(148,163,184,0.20)" : "rgba(37,99,235,0.22)";
        const verticals: number[] = [];
        for (let x = minor; x < width; x += minor) verticals.push(x);
        const horizontals: number[] = [];
        for (let y = minor; y < height; y += minor) horizontals.push(y);

        return (
          <g>
            {verticals.map((x) => {
              const isMajor = x % major === 0;
              return (
                <line
                  key={`gx-${x}`}
                  x1={x}
                  y1={0}
                  x2={x}
                  y2={height}
                  stroke={isMajor ? majorStroke : minorStroke}
                  strokeWidth={isMajor ? 1.4 : 0.8}
                />
              );
            })}
            {horizontals.map((y) => {
              const isMajor = y % major === 0;
              return (
                <line
                  key={`gy-${y}`}
                  x1={0}
                  y1={y}
                  x2={width}
                  y2={y}
                  stroke={isMajor ? majorStroke : minorStroke}
                  strokeWidth={isMajor ? 1.4 : 0.8}
                />
              );
            })}
          </g>
        );
      }

      case "dotted_journal": {
        const step = 36;
        const dotColor = isDark ? "rgba(249,250,251,0.18)" : "rgba(24,24,27,0.16)";
        const dots: Array<{ x: number; y: number }> = [];
        for (let x = step; x < width; x += step) {
          for (let y = step; y < height; y += step) {
            dots.push({ x, y });
          }
        }
        return (
          <g>
            {dots.map((d) => (
              <circle
                key={`dot-${d.x}-${d.y}`}
                cx={d.x}
                cy={d.y}
                r={1.6}
                fill={dotColor}
              />
            ))}
          </g>
        );
      }

      case "archival_parchment": {
        const warmTint = isDark ? "rgba(202,138,4,0.04)" : "rgba(180,130,70,0.075)";
        const edgeTint = isDark ? "rgba(0,0,0,0.25)" : "rgba(140,100,50,0.14)";
        const ruleStroke = isDark ? "rgba(202,138,4,0.14)" : "rgba(120,80,40,0.16)";
        return (
          <>
            <defs>
              <radialGradient id={parchmentGradId} cx="50%" cy="50%" r="68%">
                <stop offset="0%" stopColor={warmTint} />
                <stop offset="100%" stopColor={edgeTint} />
              </radialGradient>
            </defs>
            <rect width={width} height={height} fill={`url(#${parchmentGradId})`} />
            <rect
              x={28}
              y={28}
              width={width - 56}
              height={height - 56}
              fill="none"
              stroke={ruleStroke}
              strokeWidth={1.2}
              strokeDasharray="4 6"
            />
          </>
        );
      }

      case "horizon_stripes": {
        const bandH = 38;
        const bandColor = isDark ? "rgba(255,255,255,0.03)" : "rgba(24,24,27,0.032)";
        const ys: number[] = [];
        for (let y = 0; y < height; y += bandH * 2) ys.push(y);
        return (
          <g>
            {ys.map((y) => (
              <rect
                key={`band-${y}`}
                x={0}
                y={y}
                width={width}
                height={bandH}
                fill={bandColor}
              />
            ))}
          </g>
        );
      }

      case "islamic_lattice": {
        const cell = 72;
        const stroke = isDark ? "rgba(202,138,4,0.13)" : "rgba(24,24,27,0.075)";
        const cells: Array<{ cx: number; cy: number; r: number }> = [];
        const r = cell * 0.42;
        for (let x = 0; x <= width; x += cell) {
          for (let y = 0; y <= height; y += cell) {
            cells.push({ cx: x + cell / 2, cy: y + cell / 2, r });
          }
        }
        return (
          <g>
            {cells.map(({ cx, cy, r: radius }) => (
              <React.Fragment key={`lat-${cx}-${cy}`}>
                <polygon
                  points={`${cx},${cy - radius} ${cx + radius},${cy} ${cx},${cy + radius} ${cx - radius},${cy}`}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={1}
                />
                <rect
                  x={cx - radius * 0.68}
                  y={cy - radius * 0.68}
                  width={radius * 1.36}
                  height={radius * 1.36}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={0.8}
                />
              </React.Fragment>
            ))}
          </g>
        );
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
        const paperTint = isDark
          ? "rgba(255,255,255,0.015)"
          : "rgba(180, 140, 80, 0.045)";

        const spineTicks: number[] = [];
        for (
          let y = notebookMetrics.firstRuleY;
          y <= notebookMetrics.lastRuleY;
          y += notebookMetrics.lineStep * 2
        ) {
          spineTicks.push(y);
        }

        return (
          <g>
            <rect width={width} height={height} fill={paperTint} />
            <line
              x1={0}
              y1={notebookMetrics.headerY - 6}
              x2={width}
              y2={notebookMetrics.headerY - 6}
              stroke={headerRuleColor}
              strokeWidth={1}
              opacity={0.65}
            />
            <line
              x1={0}
              y1={notebookMetrics.headerY}
              x2={width}
              y2={notebookMetrics.headerY}
              stroke={headerRuleColor}
              strokeWidth={2}
            />
            {ruleYs.map((y) => (
              <line
                key={`rule-${y}`}
                x1={0}
                y1={y}
                x2={width}
                y2={y}
                stroke={ruleColor}
                strokeWidth={1.25}
              />
            ))}
            <line
              x1={marginX}
              y1={0}
              x2={marginX}
              y2={height}
              stroke={marginColor}
              strokeWidth={2}
            />
            <line
              x1={marginX + 6}
              y1={0}
              x2={marginX + 6}
              y2={height}
              stroke={marginColor}
              strokeWidth={1}
              opacity={0.55}
            />
            {spineTicks.map((y) => (
              <line
                key={`tick-${y}`}
                x1={width - 22}
                y1={y}
                x2={width - 6}
                y2={y}
                stroke={headerRuleColor}
                strokeWidth={1.5}
                opacity={0.55}
              />
            ))}
          </g>
        );
      }
    }
  };

  const renderMotif = () => {
    switch (state.motif) {
      case "circle_horizon": {
        const r = Math.round(Math.min(width, height) * 0.145);
        const sunCx = width / 2;
        const sunCy = height + Math.round(r * 0.28);
        const lineY = height - Math.round(m * 1.05);
        const topCircleCx = width - Math.round(m * 1.45);
        const topCircleCy = Math.round(m * 1.45);
        const smallR = Math.round(m * 0.42);
        const ringR = Math.round(m * 0.72);
        return (
          <g>
            <circle
              cx={topCircleCx}
              cy={topCircleCy}
              r={ringR}
              fill="none"
              stroke={isGoldLeaf ? goldPaint : secondaryAccent}
              strokeWidth={isGoldLeaf ? 2.4 : 2}
              opacity={isGoldLeaf ? (isDark ? 0.88 : 0.96) : isDark ? 0.45 : 0.95}
            />
            <circle
              cx={topCircleCx}
              cy={topCircleCy}
              r={smallR}
              fill={primaryAccent}
              stroke={isGoldLeaf ? goldPaint : "none"}
              strokeWidth={isGoldLeaf ? 2 : 0}
            />
            <circle
              cx={Math.round(m * 1.25)}
              cy={Math.round(m * 1.45)}
              r={Math.round(m * 0.14)}
              fill={primaryAccent}
              stroke={isGoldLeaf ? goldPaint : "none"}
              strokeWidth={isGoldLeaf ? 1.4 : 0}
              opacity={isGoldLeaf ? 0.85 : 0.55}
            />
            <line
              x1={m}
              y1={lineY}
              x2={width - m}
              y2={lineY}
              stroke={isGoldLeaf ? goldPaint : secondaryAccent}
              strokeWidth={isGoldLeaf ? 2.4 : 2}
              opacity={isGoldLeaf ? (isDark ? 0.85 : 0.95) : isDark ? 0.45 : 1}
            />
            <circle
              cx={sunCx}
              cy={sunCy}
              r={r}
              fill={primaryAccent}
              stroke={isGoldLeaf ? goldPaint : "none"}
              strokeWidth={isGoldLeaf ? 2.75 : 0}
            />
          </g>
        );
      }

      case "bauhaus_arch": {
        const rTop = Math.round(m * 2.5);
        const rBottom = Math.round(m * 2.75);
        const barW = Math.round(m * 1.9);
        const barH = Math.round(m * 0.24);
        return (
          <g>
            <path
              d={`M ${width} 0 L ${width - rTop} 0 A ${rTop} ${rTop} 0 0 0 ${width} ${rTop} Z`}
              fill={secondaryAccent}
              opacity={isDark ? 0.55 : 1}
            />
            {isGoldLeaf && (
              <path
                d={`M ${width - rTop} 0 A ${rTop} ${rTop} 0 0 0 ${width} ${rTop}`}
                fill="none"
                stroke={goldPaint}
                strokeWidth={2.5}
                opacity={0.92}
              />
            )}
            <circle
              cx={Math.round(m * 1.3)}
              cy={Math.round(m * 1.3)}
              r={Math.round(m * 0.34)}
              fill={primaryAccent}
              stroke={isGoldLeaf ? goldPaint : "none"}
              strokeWidth={isGoldLeaf ? 2 : 0}
            />
            <rect
              x={Math.round(m * 1.95)}
              y={Math.round(m * 1.18)}
              width={Math.round(m * 1.15)}
              height={barH}
              fill={secondaryAccent}
              stroke={isGoldLeaf ? goldPaint : "none"}
              strokeWidth={isGoldLeaf ? 1.5 : 0}
              opacity={isDark ? 0.5 : 0.95}
            />
            <path
              d={`M 0 ${height} L 0 ${height - rBottom} A ${rBottom} ${rBottom} 0 0 1 ${rBottom} ${height} Z`}
              fill={primaryAccent}
            />
            {isGoldLeaf && (
              <path
                d={`M 0 ${height - rBottom} A ${rBottom} ${rBottom} 0 0 1 ${rBottom} ${height}`}
                fill="none"
                stroke={goldPaint}
                strokeWidth={2.8}
                opacity={0.95}
              />
            )}
            <rect
              x={width - m - barW}
              y={height - m - barH}
              width={barW}
              height={barH}
              fill={secondaryAccent}
              stroke={isGoldLeaf ? goldPaint : "none"}
              strokeWidth={isGoldLeaf ? 1.6 : 0}
              opacity={isDark ? 0.65 : 0.95}
            />
            <rect
              x={width - m - Math.round(barH * 1.8)}
              y={height - m - Math.round(barH * 2.4)}
              width={Math.round(barH * 1.8)}
              height={barH}
              fill={primaryAccent}
              stroke={isGoldLeaf ? goldPaint : "none"}
              strokeWidth={isGoldLeaf ? 1.5 : 0}
              opacity={0.85}
            />
          </g>
        );
      }

      case "minimal_waves": {
        const topY = Math.round(m * 1.25);
        const topAmp = Math.round(m * 0.28);
        const waveTopY = height - Math.round(m * 1.65);
        const waveLowY = height - Math.round(m * 0.95);
        const waveTopCrestD = `M 0 ${waveTopY} C ${width * 0.28} ${waveTopY - m * 0.65}, ${width * 0.68} ${waveTopY + m * 0.65}, ${width} ${waveTopY - m * 0.15}`;
        const waveLowCrestD = `M 0 ${waveLowY} C ${width * 0.35} ${waveLowY + m * 0.5}, ${width * 0.72} ${waveLowY - m * 0.55}, ${width} ${waveLowY + m * 0.15}`;
        return (
          <g>
            <path
              d={`M ${m} ${topY} C ${width * 0.33} ${topY - topAmp}, ${width * 0.66} ${topY + topAmp}, ${width - m} ${topY}`}
              fill="none"
              stroke={isGoldLeaf ? goldPaint : primaryAccent}
              strokeWidth={isGoldLeaf ? 2.8 : 2.5}
              strokeLinecap="round"
              opacity={isGoldLeaf ? 0.92 : 0.7}
            />
            <path
              d={`${waveTopCrestD} L ${width} ${height} L 0 ${height} Z`}
              fill={secondaryAccent}
              opacity={isDark ? 0.4 : 0.9}
            />
            {isGoldLeaf && (
              <path
                d={waveTopCrestD}
                fill="none"
                stroke={goldPaint}
                strokeWidth={2.2}
                opacity={isDark ? 0.82 : 0.92}
              />
            )}
            <path
              d={`${waveLowCrestD} L ${width} ${height} L 0 ${height} Z`}
              fill={primaryAccent}
              opacity={0.92}
            />
            {isGoldLeaf && (
              <path
                d={waveLowCrestD}
                fill="none"
                stroke={goldPaint}
                strokeWidth={2.6}
                opacity={0.95}
              />
            )}
          </g>
        );
      }

      case "geometric_frame": {
        const outer = Math.round(m * 0.72);
        const inner = outer + 12;
        const corner = Math.round(m * 0.52);
        const dotR = 3.5;
        const framePrimaryStroke = isGoldLeaf ? goldPaint : primaryAccent;
        const frameSecondaryStroke = isGoldLeaf ? goldPaint : secondaryAccent;
        return (
          <g>
            <rect
              x={outer}
              y={outer}
              width={width - outer * 2}
              height={height - outer * 2}
              fill="none"
              stroke={framePrimaryStroke}
              strokeWidth={isGoldLeaf ? 2.2 : 2}
              opacity={isGoldLeaf ? 0.85 : 0.55}
            />
            <rect
              x={inner}
              y={inner}
              width={width - inner * 2}
              height={height - inner * 2}
              fill="none"
              stroke={frameSecondaryStroke}
              strokeWidth={1.5}
              opacity={isGoldLeaf ? (isDark ? 0.72 : 0.88) : isDark ? 0.45 : 0.9}
            />
            <path
              d={`M ${outer} ${outer + corner} L ${outer} ${outer} L ${outer + corner} ${outer}`}
              fill="none"
              stroke={framePrimaryStroke}
              strokeWidth={isGoldLeaf ? 4.2 : 4}
            />
            <rect
              x={inner - 4}
              y={inner - 4}
              width={8}
              height={8}
              transform={`rotate(45 ${inner} ${inner})`}
              fill={isGoldLeaf ? goldPaint : primaryAccent}
            />
            <path
              d={`M ${width - outer - corner} ${outer} L ${width - outer} ${outer} L ${width - outer} ${outer + corner}`}
              fill="none"
              stroke={framePrimaryStroke}
              strokeWidth={isGoldLeaf ? 4.2 : 4}
            />
            <rect
              x={width - inner - 4}
              y={inner - 4}
              width={8}
              height={8}
              transform={`rotate(45 ${width - inner} ${inner})`}
              fill={isGoldLeaf ? goldPaint : primaryAccent}
            />
            <path
              d={`M ${outer} ${height - outer - corner} L ${outer} ${height - outer} L ${outer + corner} ${height - outer}`}
              fill="none"
              stroke={framePrimaryStroke}
              strokeWidth={isGoldLeaf ? 4.2 : 4}
            />
            <rect
              x={inner - 4}
              y={height - inner - 4}
              width={8}
              height={8}
              transform={`rotate(45 ${inner} ${height - inner})`}
              fill={isGoldLeaf ? goldPaint : primaryAccent}
            />
            <path
              d={`M ${width - outer - corner} ${height - outer} L ${width - outer} ${height - outer} L ${width - outer} ${height - outer - corner}`}
              fill="none"
              stroke={framePrimaryStroke}
              strokeWidth={isGoldLeaf ? 4.2 : 4}
            />
            <rect
              x={width - inner - 4}
              y={height - inner - 4}
              width={8}
              height={8}
              transform={`rotate(45 ${width - inner} ${height - inner})`}
              fill={isGoldLeaf ? goldPaint : primaryAccent}
            />
            <circle
              cx={width / 2}
              cy={outer}
              r={dotR}
              fill={isGoldLeaf ? goldPaint : primaryAccent}
            />
            <circle
              cx={width / 2}
              cy={height - outer}
              r={dotR}
              fill={isGoldLeaf ? goldPaint : primaryAccent}
            />
          </g>
        );
      }
    }
  };

  const renderLayoutDecor = () => {
    switch (state.layoutStyle) {
      case "centered_classic":
        return null;

      case "editorial_modern": {
        const barX = textAnchorX + 26;
        const barTop = Math.round(textBlockTopY + 6);
        const barH = Math.max(48, Math.round(textBlockHeight - 12));
        return (
          <g>
            <rect
              x={barX}
              y={barTop}
              width={6}
              height={barH}
              rx={3}
              fill={isGoldLeaf ? goldPaint : primaryAccent}
              stroke={isGoldLeaf ? goldPaint : "none"}
              strokeWidth={isGoldLeaf ? 1.25 : 0}
            />
            <circle
              cx={barX + 3}
              cy={barTop - 18}
              r={4.5}
              fill={secondaryAccent}
              stroke={isGoldLeaf ? goldPaint : "none"}
              strokeWidth={isGoldLeaf ? 1.75 : 0}
              opacity={isGoldLeaf ? 0.95 : isDark ? 0.85 : 1}
            />
          </g>
        );
      }

      case "framed_card": {
        const { x, y, w, h, rx, shadowOffset } = cardMetrics;
        const cardFill = isDark ? "#1B1E23" : "#FFFFFF";
        const borderStroke = isGoldLeaf
          ? goldPaint
          : isDark
          ? "rgba(249,250,251,0.16)"
          : "rgba(24,24,27,0.12)";
        return (
          <g>
            <rect
              x={x - shadowOffset}
              y={y + shadowOffset}
              width={w}
              height={h}
              rx={rx}
              fill={secondaryAccent}
              opacity={isDark ? 0.35 : 0.85}
            />
            <rect
              x={x}
              y={y}
              width={w}
              height={h}
              rx={rx}
              fill={cardFill}
              stroke={borderStroke}
              strokeWidth={isGoldLeaf ? 2.1 : 1.5}
            />
            {isGoldLeaf && (
              <rect
                x={x + 11}
                y={y + 11}
                width={w - 22}
                height={h - 22}
                rx={Math.max(2, rx - 7)}
                fill="none"
                stroke={goldPaint}
                strokeWidth={0.95}
                opacity={0.45}
              />
            )}
            <line
              x1={x + 36}
              y1={y + 28}
              x2={x + w - 36}
              y2={y + 28}
              stroke={isGoldLeaf ? goldPaint : primaryAccent}
              strokeWidth={isGoldLeaf ? 1.8 : 1.5}
              opacity={isGoldLeaf ? 0.85 : 0.45}
            />
            <circle
              cx={x + w - 36}
              cy={y + 28}
              r={4}
              fill={isGoldLeaf ? goldPaint : primaryAccent}
            />
          </g>
        );
      }

      case "bold_editorial": {
        const pillW = 76;
        const pillY = Math.round(textBlockTopY - 38);
        const quoteTopY = Math.round(textBlockTopY - 22);
        const quoteBottomY = Math.round(textBlockTopY + textBlockHeight + 18);
        const quoteRightX = Math.min(width - 90, Math.round(safeBox.right + 16));
        const quoteLeftX = Math.max(90, Math.round(safeBox.left - 16));
        return (
          <g>
            <rect
              x={textAnchorX - pillW / 2}
              y={pillY}
              width={pillW}
              height={5}
              rx={2.5}
              fill={isGoldLeaf ? goldPaint : primaryAccent}
            />
            <text
              x={quoteRightX}
              y={quoteTopY}
              textAnchor="middle"
              dominantBaseline="central"
              fill={isGoldLeaf ? goldPaint : primaryAccent}
              opacity={isGoldLeaf ? 0.36 : 0.28}
              fontFamily="Amiri, serif"
              fontSize={96}
              fontWeight={700}
            >
              «
            </text>
            <text
              x={quoteLeftX}
              y={quoteBottomY}
              textAnchor="middle"
              dominantBaseline="central"
              fill={isGoldLeaf ? goldPaint : primaryAccent}
              opacity={isGoldLeaf ? 0.36 : 0.28}
              fontFamily="Amiri, serif"
              fontSize={96}
              fontWeight={700}
            >
              »
            </text>
          </g>
        );
      }
    }
  };

  const renderVignette = () => {
    if (!state.vignette) return null;
    const stopColor = isDark ? "#000000" : "#18181B";
    return (
      <>
        <defs>
          <radialGradient id={vignetteGradId} cx="50%" cy="50%" r="72%">
            <stop offset={isDark ? "48%" : "50%"} stopColor={stopColor} stopOpacity={0} />
            <stop
              offset="82%"
              stopColor={stopColor}
              stopOpacity={isDark ? 0.32 : 0.08}
            />
            <stop
              offset="100%"
              stopColor={stopColor}
              stopOpacity={isDark ? 0.56 : 0.18}
            />
          </radialGradient>
        </defs>
        <rect
          width={width}
          height={height}
          fill={`url(#${vignetteGradId})`}
          pointerEvents="none"
        />
      </>
    );
  };

  const renderAiIllustration = () => {
    const illus = state.aiIllustration;
    const placements = getAiIllustrationPlacements(state, layout);
    if (!illus || placements.length === 0) return null;

    const baseOpacity = isDark ? 0.68 : 0.62;
    return (
      <g pointerEvents="none">
        {placements.map((box, idx) => {
          const scaleFactor = box.size / 100;
          const transform = box.flipX
            ? `translate(${box.x + box.size} ${box.y}) scale(-${scaleFactor} ${scaleFactor})`
            : `translate(${box.x} ${box.y}) scale(${scaleFactor})`;
          return (
            <g
              key={`ai-illus-${idx}`}
              transform={transform}
              opacity={baseOpacity * box.opacityMultiplier}
            >
              {illus.paths.map((p, pIdx) => {
                const color = resolveIllustrationColor(palette, p.colorRole);
                const useGoldStroke = isGoldLeaf && !p.filled;
                return (
                  <path
                    key={`p-${pIdx}`}
                    d={p.d}
                    fill={p.filled ? color : "none"}
                    stroke={
                      p.filled
                        ? isGoldLeaf
                          ? goldPaint
                          : "none"
                        : useGoldStroke
                        ? goldPaint
                        : color
                    }
                    strokeWidth={
                      p.filled ? (isGoldLeaf ? 0.9 : 0) : p.strokeWidth * 1.15
                    }
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={isGoldLeaf ? Math.min(1, p.opacity * 1.12) : p.opacity}
                  />
                );
              })}
            </g>
          );
        })}
      </g>
    );
  };

  const attributionTrimmed = state.attribution.trim();
  const svgTextAnchor = isRightAligned ? "start" : "middle";
  const appLinkBadge = state.showAppLink
    ? getAppLinkBadgeLayout(state, width, height)
    : null;
  const appLinkText = resolveDisplayLinkText(state);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`block select-none ${className}`}
      role="img"
      aria-label="معاينة الملصق الفني العربي"
    >
      {isGoldLeaf && (
        <defs>
          <linearGradient
            id={goldStrokeGradId}
            gradientUnits="userSpaceOnUse"
            x1={0}
            y1={0}
            x2={width}
            y2={height}
          >
            <stop offset="0%" stopColor="#9E711E" />
            <stop offset="22%" stopColor="#DFB962" />
            <stop offset="45%" stopColor="#FFF3B8" />
            <stop offset="68%" stopColor="#C9982E" />
            <stop offset="100%" stopColor="#8D6014" />
          </linearGradient>
          <linearGradient
            id={goldSheenGradId}
            gradientUnits="userSpaceOnUse"
            x1={0}
            y1={0}
            x2={width}
            y2={height}
          >
            <stop offset="0%" stopColor="#FFF3B8" stopOpacity={0} />
            <stop offset="36%" stopColor="#FFF3B8" stopOpacity={isDark ? 0.045 : 0.035} />
            <stop offset="50%" stopColor="#FDE68A" stopOpacity={isDark ? 0.08 : 0.06} />
            <stop offset="64%" stopColor="#C9982E" stopOpacity={isDark ? 0.04 : 0.03} />
            <stop offset="100%" stopColor="#8D6014" stopOpacity={0} />
          </linearGradient>
        </defs>
      )}
      <rect width={width} height={height} fill={palette.background} />
      {renderSurface()}
      {renderMotif()}
      {renderLayoutDecor()}
      {renderAiIllustration()}
      {renderVignette()}
      <g>
        {lines.map((line, index) => {
          const y = Math.round(firstLineY + index * lineHeightPx);
          return (
            <text
              key={`${index}-${line}`}
              x={textAnchorX}
              y={y}
              textAnchor={svgTextAnchor}
              dominantBaseline="central"
              direction="rtl"
              unicodeBidi="plaintext"
              style={{ direction: "rtl", fontSizeAdjust: String(fontSpec.sizeAdjust) }}
              fill={palette.text}
              opacity={isPlaceholder ? 0.35 : 1}
              fontFamily={fontSpec.cssFamily}
              fontSize={fontSize}
              fontWeight={fontSpec.weight}
            >
              {line}
            </text>
          );
        })}
      </g>
      {attributionTrimmed && dividerY !== null && attributionY !== null && (
        <g>
          {isRightAligned ? (
            <line
              x1={textAnchorX - 96}
              y1={dividerY}
              x2={textAnchorX}
              y2={dividerY}
              stroke={isGoldLeaf ? goldPaint : palette.primaryAccent}
              strokeWidth={isGoldLeaf ? 2.75 : 2.5}
              strokeLinecap="round"
            />
          ) : (
            <line
              x1={textAnchorX - 28}
              y1={dividerY}
              x2={textAnchorX + 28}
              y2={dividerY}
              stroke={isGoldLeaf ? goldPaint : palette.primaryAccent}
              strokeWidth={isGoldLeaf ? 2.75 : 2.5}
              strokeLinecap="round"
            />
          )}
          <text
            x={textAnchorX}
            y={attributionY}
            textAnchor={svgTextAnchor}
            dominantBaseline="central"
            direction="rtl"
            unicodeBidi="plaintext"
            style={{ direction: "rtl", fontSizeAdjust: String(fontSpec.sizeAdjust) }}
            fill={palette.text}
            opacity={0.78}
            fontFamily={fontSpec.cssFamily}
            fontSize={attributionFontSize}
            fontWeight={400}
          >
            {attributionTrimmed}
          </text>
        </g>
      )}
      {appLinkBadge && (
        <text
          x={appLinkBadge.x}
          y={appLinkBadge.y}
          textAnchor={appLinkBadge.textAnchor}
          dominantBaseline="central"
          direction="ltr"
          unicodeBidi="plaintext"
          style={{ direction: "ltr" }}
          fill={appLinkBadge.color}
          opacity={appLinkBadge.opacity}
          fontFamily='"Cairo", "Readex Pro", sans-serif'
          fontSize={appLinkBadge.fontSize}
          fontWeight={600}
        >
          {appLinkText}
        </text>
      )}
      {state.visualEffect === "film_grain" && (
        <>
          <defs>
            <filter
              id={effectFilterId}
              x="0%"
              y="0%"
              width="100%"
              height="100%"
              colorInterpolationFilters="sRGB"
            >
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.8"
                numOctaves={3}
                seed={11}
                stitchTiles="stitch"
                result="noise"
              />
              <feColorMatrix type="saturate" values="0" in="noise" result="mono" />
              <feComponentTransfer in="mono">
                <feFuncR type="linear" slope={1.75} intercept={-0.38} />
                <feFuncG type="linear" slope={1.75} intercept={-0.38} />
                <feFuncB type="linear" slope={1.75} intercept={-0.38} />
              </feComponentTransfer>
            </filter>
          </defs>
          <rect
            width={width}
            height={height}
            filter={`url(#${effectFilterId})`}
            opacity={isDark ? 0.14 : 0.11}
            style={{ mixBlendMode: "overlay", pointerEvents: "none" }}
          />
        </>
      )}
      {state.visualEffect === "vintage_noise" && (
        <>
          <defs>
            <filter
              id={effectFilterId}
              x="0%"
              y="0%"
              width="100%"
              height="100%"
              colorInterpolationFilters="sRGB"
            >
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.42"
                numOctaves={4}
                seed={27}
                stitchTiles="stitch"
                result="noise"
              />
              <feColorMatrix
                type="matrix"
                values="0.39 0.34 0.27 0 0  0.34 0.31 0.25 0 0  0.25 0.23 0.20 0 0  0 0 0 1 0"
                in="noise"
                result="warm"
              />
              <feComponentTransfer in="warm">
                <feFuncR type="linear" slope={2.05} intercept={-0.52} />
                <feFuncG type="linear" slope={2.05} intercept={-0.52} />
                <feFuncB type="linear" slope={2.05} intercept={-0.52} />
              </feComponentTransfer>
            </filter>
          </defs>
          <rect
            width={width}
            height={height}
            filter={`url(#${effectFilterId})`}
            opacity={isDark ? 0.19 : 0.17}
            style={{ mixBlendMode: "overlay", pointerEvents: "none" }}
          />
          <rect
            width={width}
            height={height}
            fill={isDark ? "#000000" : "#B48C50"}
            opacity={isDark ? 0.04 : 0.055}
            style={{ pointerEvents: "none" }}
          />
        </>
      )}
      {isGoldLeaf && (
        <g style={{ pointerEvents: "none" }}>
          <rect
            width={width}
            height={height}
            fill={`url(#${goldSheenGradId})`}
          />
          <rect
            x={18}
            y={18}
            width={width - 36}
            height={height - 36}
            fill="none"
            stroke={goldPaint}
            strokeWidth={1.1}
            opacity={0.32}
          />
        </g>
      )}
    </svg>
  );
};
