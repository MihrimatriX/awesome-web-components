import { type RefObject, useLayoutEffect } from "react";

/** Gap between words, in ems of the headline. The stylesheets use the same number. */
const WORD_GAP = 0.3;
/** Rough width of a character in ems, used until the real text is measured. */
const CHAR_EMS = 0.62;
const MAX_LINES = 12;

export interface FitBox {
  /** Share of the box's width a line may fill, in cqw. Leave the element at least as wide. */
  wide: number;
  /** Share of the box's height all lines together may fill, in cqh. */
  tall: number;
  /** Largest font size, in cqh. Keeps a short word from filling the whole box. */
  largest: number;
  lineHeight?: number;
}

export function splitWords(text: string): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return words.length > 0 ? words : [" "];
}

/** Lines needed when no line may be wider than `limit`. */
function countLines(widths: readonly number[], limit: number): number {
  let lines = 1;
  let used = 0;
  for (const width of widths) {
    const next = used === 0 ? width : used + WORD_GAP + width;
    if (next > limit && used > 0) {
      lines += 1;
      used = width;
    } else {
      used = next;
    }
  }
  return lines;
}

/** Narrowest column, in ems, that holds the words in at most `lines` lines. */
function columnWidth(widths: readonly number[], lines: number): number {
  let low = Math.max(...widths);
  let high = widths.reduce((sum, width) => sum + width, WORD_GAP * (widths.length - 1));
  if (countLines(widths, low) <= lines) return low;
  for (let i = 0; i < 20; i += 1) {
    const middle = (low + high) / 2;
    if (countLines(widths, middle) <= lines) high = middle;
    else low = middle;
  }
  return high;
}

/**
 * The font size as one CSS expression: for every possible number of lines the largest size
 * that fits, and of those the best. The browser solves it again when the box changes, and
 * the words wrap to match, so resizing needs no JavaScript.
 */
function fitVars(slug: string, widths: readonly number[], box: FitBox): Record<string, string> {
  const { wide, tall, largest, lineHeight = 1 } = box;
  const sizes: string[] = [];
  for (let lines = 1; lines <= Math.min(widths.length, MAX_LINES); lines += 1) {
    const column = Math.max(0.5, columnWidth(widths, lines));
    const row = Math.min(largest, tall / (lines * lineHeight));
    sizes.push(`min(${(wide / column).toFixed(3)}cqw, ${row.toFixed(2)}cqh)`);
  }
  return { [`--mxac-${slug}-fit`]: sizes.length > 1 ? `max(${sizes.join(", ")})` : sizes[0]! };
}

/** First guess at the size of `text`, so server-rendered markup is already close. */
export function estimateFit(slug: string, text: string, box: FitBox): Record<string, string> {
  return fitVars(
    slug,
    splitWords(text).map((word) => word.length * CHAR_EMS),
    box,
  );
}

/**
 * Measures the `[data-word]` elements inside `ref` and stores the font size that fits them
 * to the box in `--mxac-<slug>-fit`. Define `box` at module level.
 */
export function useFitText(
  ref: RefObject<HTMLElement | null>,
  slug: string,
  text: string,
  box: FitBox,
): void {
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new text has new widths
  useLayoutEffect(() => {
    const measure = () => {
      const node = ref.current;
      if (!node) return;
      const words = [...node.querySelectorAll<HTMLElement>("[data-word]")];
      const size = Number.parseFloat(getComputedStyle(node).fontSize);
      const widths = words.map((word) => word.offsetWidth / size);
      if (!(size > 0) || !widths.some((width) => width > 0)) return;
      for (const [name, value] of Object.entries(fitVars(slug, widths, box))) {
        node.style.setProperty(name, value);
      }
    };
    measure();
    document.fonts?.addEventListener("loadingdone", measure);
    return () => document.fonts?.removeEventListener("loadingdone", measure);
  }, [ref, slug, text, box]);
}
