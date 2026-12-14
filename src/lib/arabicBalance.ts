const ARABIC_DIACRITICS_REGEX = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

/**
 * Computes visual character length of Arabic text by ignoring Tashkeel/diacritics
 * and Tatweel, so heavily vocalized Quranic verses wrap proportionally.
 */
export function visibleArabicLength(text: string): number {
  return text.replace(ARABIC_DIACRITICS_REGEX, "").length;
}

/**
 * Counts Arabic words cleanly, ignoring standalone Quranic verse symbols.
 */
export function countArabicWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed
    .split(/\s+/)
    .filter((token) => token.length > 0 && token !== "۝").length;
}

/**
 * Splits a single paragraph of Arabic words into visually balanced lines
 * without leaving an orphan single word on the final line (when >= 3 words exist).
 */
function balanceParagraph(words: string[], maxChars: number): string[] {
  const n = words.length;
  if (n === 0) return [];
  if (n === 1) return [words[0]];

  const wordLengths = words.map((w) => Math.max(1, visibleArabicLength(w)));
  const totalVisibleLen =
    wordLengths.reduce((acc, len) => acc + len, 0) + Math.max(0, n - 1);

  if (n === 2) {
    if (totalVisibleLen <= maxChars * 1.35) {
      return [`${words[0]} ${words[1]}`];
    }
    return [words[0], words[1]];
  }

  // Ideal number of lines and target visible width per line
  const estimatedLines = Math.max(1, Math.ceil(totalVisibleLen / maxChars));
  if (estimatedLines === 1 && totalVisibleLen <= maxChars * 1.12) {
    return [words.join(" ")];
  }

  const targetLineCount = Math.max(2, estimatedLines);
  const idealWidth = totalVisibleLen / targetLineCount;

  // Prefix sums for O(1) segment length calculation
  const prefix: number[] = new Array(n + 1).fill(0);
  for (let i = 0; i < n; i++) {
    prefix[i + 1] = prefix[i] + wordLengths[i];
  }

  const segmentVisibleLen = (start: number, end: number): number => {
    const letters = prefix[end] - prefix[start];
    const spaces = Math.max(0, end - start - 1);
    return letters + spaces;
  };

  // dp[i] = minimum penalty for breaking words[i..n-1]
  const dp = new Array<number>(n + 1).fill(Infinity);
  const nextBreak = new Array<number>(n + 1).fill(n);
  dp[n] = 0;

  for (let i = n - 1; i >= 0; i--) {
    for (let j = i + 1; j <= n; j++) {
      const wordsInLine = j - i;
      const len = segmentVisibleLen(i, j);
      const isLastLine = j === n;

      // Avoid a single-line dump if the paragraph is longer than maxChars
      if (i === 0 && isLastLine && len > maxChars * 1.15) {
        continue;
      }

      let cost = Math.pow(len - idealWidth, 2);

      // Strong overflow penalty so lines stay comfortably within poster safe margins
      if (len > maxChars * 1.18) {
        cost += Math.pow(len - maxChars, 2) * 14 + 4000;
      }

      // Prevent orphan single words, especially on the final line
      if (wordsInLine === 1) {
        if (isLastLine) {
          cost += 500000;
        } else if (len < maxChars * 0.65) {
          cost += 120000;
        }
      }

      // Gentle nudge against overly tiny 2-character dangling endings
      if (isLastLine && len < idealWidth * 0.45) {
        cost += Math.pow(idealWidth * 0.45 - len, 2) * 6;
      }

      const totalCost = cost + dp[j];
      if (totalCost < dp[i]) {
        dp[i] = totalCost;
        nextBreak[i] = j;
      }
    }

    // Fallback if all transitions were skipped (e.g. single extra-long word)
    if (!Number.isFinite(dp[i])) {
      dp[i] = dp[i + 1] + 1000000;
      nextBreak[i] = i + 1;
    }
  }

  const lines: string[] = [];
  let cursor = 0;
  while (cursor < n) {
    const end = nextBreak[cursor];
    lines.push(words.slice(cursor, end).join(" "));
    cursor = end;
  }

  return lines;
}

/**
 * Balances multi-line Arabic text evenly without leaving single orphan words on the last line.
 * Preserves explicit newline breaks and all original diacritics (Tashkeel).
 */
export function balanceArabicLines(text: string, maxChars: number = 22): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];

  const safeMaxChars = Math.max(10, Math.round(maxChars));
  const rawParagraphs = trimmed
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const result: string[] = [];
  for (const paragraph of rawParagraphs) {
    const rawWords = paragraph.split(/\s+/).filter(Boolean);
    const words: string[] = [];
    for (const token of rawWords) {
      if ((token === "۝" || token === "،" || token === "؛" || token === ".") && words.length > 0) {
        words[words.length - 1] = `${words[words.length - 1]} ${token}`;
      } else {
        words.push(token);
      }
    }
    const balanced = balanceParagraph(words, safeMaxChars);
    result.push(...balanced);
  }

  return result;
}
