/** Radius of the middle of the letters, and their largest size, in badge widths. */
export const REST = 0.352;
export const WIDE = 0.428;
const TYPE = 0.128;
/** Least space between two letters, in ems. */
const TRACK = 0.06;

/** Widths in ems, close enough for the server; the browser measures the real ones. */
export function guessWidth(char: string): number {
  if (/[\sil.,:;!|'•·IJ]/.test(char)) return 0.32;
  return /[MWmw@]/.test(char) ? 0.92 : 0.68;
}

/** Type size (in badge widths) and each letter's place on the circle (0–1). */
export function setRound(widths: readonly number[]): { type: number; places: number[] } {
  const length = widths.reduce((sum, width) => sum + width, 0);
  const round = 2 * Math.PI * REST;
  const type = Math.min(TYPE, round / Math.max(1, length + widths.length * TRACK));
  const ems = round / type;
  // Every letter gets its own width plus an equal share of what is left.
  const gap = (ems - length) / Math.max(1, widths.length);
  let at = 0;
  const places = widths.map((width) => {
    const place = (at + (width + gap) / 2) / ems;
    at += width + gap;
    return place;
  });
  return { type, places };
}

interface Spot {
  x: number;
  y: number;
}

interface Packing {
  size: number;
  spots: Spot[];
  /** The same pattern carried on past the badges, as an SVG path. */
  pattern: string;
}

/** Largest equal circles that touch in a zigzag inside the box, and where they go. */
export function packBadges(width: number, height: number, count: number): Packing {
  const margin = Math.min(width, height) * 0.05;
  const upright = height > width;
  const long = (upright ? height : width) - margin * 2;
  const short = (upright ? width : height) - margin * 2;
  const steps = count - 1;
  let size = Math.min(long, short);
  if (steps > 0) {
    // Neighbours touch when (long-size)²/steps² + (short-size)² = size².
    const b = long + steps * steps * short;
    size = Math.min(
      b - Math.sqrt(Math.max(0, b * b - long * long - (steps * short) ** 2)),
      short * 0.9,
      // Every second badge lies in the same row, so two rows of them have to fit as well.
      long / (1 + steps / 2),
    );
  }
  const across = steps > 0 ? Math.min(short - size, steps > 1 ? size * 0.866 : size) : 0;
  const pitch = Math.sqrt(Math.max(0, size * size - across * across));
  const spotAt = (index: number, row = 0): Spot => {
    const along = (index - steps / 2) * pitch;
    const side = index % 2 === 0 ? -1 : 1;
    const off = (side * across) / 2 - side * row * size;
    return upright
      ? { x: width / 2 + off, y: height / 2 + along }
      : { x: width / 2 + along, y: height / 2 + off };
  };

  // A hair of daylight between the discs.
  const radius = (size * 0.985) / 2;
  const circle = ({ x, y }: Spot) =>
    `M${(x - radius).toFixed(1)} ${y.toFixed(1)}a${radius.toFixed(1)} ${radius.toFixed(1)} 0 1 0 ${(radius * 2).toFixed(1)} 0a${radius.toFixed(1)} ${radius.toFixed(1)} 0 1 0 ${(-radius * 2).toFixed(1)} 0`;
  const beyond = Math.min(12, Math.ceil((upright ? height : width) / 2 / Math.max(1, pitch)));
  let pattern = "";
  for (let index = -beyond; index < count + beyond; index += 1) {
    if (index < 0 || index >= count) pattern += circle(spotAt(index));
    pattern += circle(spotAt(index, 1));
  }
  return {
    size: radius * 2,
    spots: Array.from({ length: count }, (_, index) => spotAt(index)),
    pattern,
  };
}

/** The letters of a badge. A short text goes round more than once. */
export function roundLetters(text: string): string[] {
  // Keeps accents, skin tones, flags and joined emoji together.
  const letters =
    text.match(/\p{RI}{2}|\P{M}[\p{M}\p{EMod}]*(?:\u200d\P{M}[\p{M}\p{EMod}]*)*/gu) ?? [];
  const length = letters.reduce((sum, letter) => sum + guessWidth(letter), 0);
  const copies = Math.floor((2 * Math.PI * REST) / TYPE / (Math.max(0.5, length) * 1.1));
  return Array.from({ length: Math.max(1, copies) }, () => letters).flat();
}
