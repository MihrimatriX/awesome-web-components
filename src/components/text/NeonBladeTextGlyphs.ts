/**
 * A single-stroke alphabet, drawn the way a glass bender lays out neon: one tube per line,
 * round corners, no outlines. Caps are 100 units high with the baseline at 100.
 */
const GLYPHS: Record<string, readonly [width: number, path: string]> = {
  A: [74, "M0 100 32 9Q37-5 42 9L74 100M14 66H60"],
  B: [63, "M36 48H0V5Q0 0 5 0H34A24 24 0 0 1 34 48M36 48A26 26 0 0 1 36 100H5Q0 100 0 95V48"],
  C: [74, "M74 22C66 7 54 0 41 0C16 0 0 20 0 50S16 100 41 100C54 100 66 93 74 78"],
  D: [74, "M5 0H28C57 0 74 20 74 50S57 100 28 100H5Q0 100 0 95V5Q0 0 5 0Z"],
  E: [56, "M56 0H6Q0 0 0 6V94Q0 100 6 100H56M0 49H46"],
  F: [54, "M54 0H6Q0 0 0 6V100M0 50H44"],
  G: [76, "M74 22C66 7 54 0 41 0C16 0 0 20 0 50S16 100 41 100C60 100 76 89 76 68V54H48"],
  H: [66, "M0 0V100M66 0V100M0 49H66"],
  I: [0, "M0 0V100"],
  J: [44, "M44 0V72C44 90 36 100 22 100S2 92 0 76"],
  K: [62, "M0 0V100M58 0 0 61M21 39 62 100"],
  L: [52, "M0 0V94Q0 100 6 100H52"],
  M: [84, "M0 100V6Q0-4 6 4L42 58 78 4Q84-4 84 6V100"],
  N: [68, "M0 100V8Q0-4 7 6L61 94Q68 104 68 92V0"],
  O: [86, "M43 0C69 0 86 20 86 50S69 100 43 100S0 80 0 50S17 0 43 0Z"],
  P: [63, "M0 100V6Q0 0 6 0H35A28 28 0 0 1 35 56H0"],
  Q: [86, "M43 0C69 0 86 20 86 50S69 100 43 100S0 80 0 50S17 0 43 0ZM54 72 82 106"],
  R: [64, "M0 100V6Q0 0 6 0H35A27 27 0 0 1 35 54H0M34 54 64 100"],
  S: [
    62,
    "M59 18C54 6 44 0 31 0C14 0 2 10 2 25C2 42 16 46 32 50C48 54 62 59 62 76C62 91 49 100 32 100C16 100 5 93 0 80",
  ],
  T: [68, "M0 0H68M34 0V100"],
  U: [66, "M0 0V64C0 88 12 100 33 100S66 88 66 64V0"],
  V: [72, "M0 0 32 91Q36 104 40 91L72 0"],
  W: [102, "M0 0 22 91Q25 103 29 91L51 20 73 91Q77 103 80 91L102 0"],
  X: [66, "M0 0 66 100M66 0 0 100"],
  Y: [70, "M0 0 35 52 70 0M35 52V100"],
  Z: [62, "M2 0H56Q64 0 59 8L3 92Q-2 100 6 100H62"],
  "0": [68, "M34 0C56 0 68 18 68 50S56 100 34 100S0 82 0 50S12 0 34 0Z"],
  "1": [24, "M0 20 24 0V100"],
  "2": [62, "M2 26C4 10 15 0 31 0C48 0 60 11 60 27C60 42 50 52 38 63L0 100H62"],
  "3": [
    62,
    "M2 18C8 6 17 0 30 0C47 0 58 10 58 25C58 40 47 48 28 48C49 48 62 58 62 74C62 90 49 100 31 100C16 100 5 93 0 80",
  ],
  "4": [68, "M52 100V0L0 70H68"],
  "5": [
    62,
    "M56 0H10L5 46C12 40 21 37 30 37C49 37 62 49 62 68C62 87 49 100 30 100C16 100 6 94 0 82",
  ],
  "6": [
    62,
    "M54 8C47 2 41 0 34 0C12 0 0 22 0 58C0 86 12 100 32 100C50 100 62 87 62 69C62 51 50 39 33 39C16 39 4 50 0 64",
  ],
  "7": [60, "M0 0H60L20 100"],
  "8": [
    62,
    "M31 47C15 47 5 38 5 24S15 0 31 0S57 10 57 24S47 47 31 47C13 47 0 58 0 74S13 100 31 100S62 90 62 74S49 47 31 47Z",
  ],
  "9": [
    62,
    "M8 92C15 98 21 100 28 100C50 100 62 78 62 42C62 14 50 0 30 0C12 0 0 13 0 31C0 49 12 61 29 61C46 61 58 50 62 36",
  ],
  ".": [0, "M0 99V100"],
  ",": [4, "M4 97 0 114"],
  ":": [0, "M0 36V37M0 99V100"],
  "!": [0, "M0 0V68M0 99V100"],
  "?": [57, "M0 24C3 9 14 0 29 0C46 0 57 11 57 26C57 48 30 46 30 70M30 99V100"],
  "'": [0, "M0 0V20"],
  "-": [36, "M0 54H36"],
  "+": [50, "M0 54H50M25 29V79"],
  "/": [40, "M0 104 40-4"],
  "&": [
    72,
    "M72 100 16 32C8 20 14 0 32 0S52 22 38 34C20 46 0 52 0 74C0 90 12 100 28 100C48 100 62 84 66 58",
  ],
};

/** Accents, drawn around x = 0 and centred on their letter. */
const MARKS: Record<string, string> = {
  "\u0300": "M7-18-7-30",
  "\u0301": "M-7-18 7-30",
  "\u0302": "M-13-18 0-30 13-18",
  "\u0303": "M-15-20C-9-34 7-12 15-28",
  "\u0306": "M-14-31Q0-10 14-31",
  "\u0307": "M0-24V-23",
  "\u0308": "M-13-24V-23M13-24V-23",
  "\u030a": "M0-34A8 8 0 1 1-.1-34",
  "\u030c": "M-13-30 0-18 13-30",
  "\u0327": "M0 101V108C12 108 12 124-7 122",
};

/** Space between two tubes, and for a character without a drawing. */
const GAP = 25;
const FALLBACK_WIDTH = 64;

export interface GlyphPart {
  x: number;
  /** A tube, or `char` when the alphabet has no drawing for it. */
  path?: string;
  char?: string;
}

export interface GlyphWord {
  width: number;
  parts: GlyphPart[];
}

export function drawWord(word: string): GlyphWord {
  const parts: GlyphPart[] = [];
  let x = 0;
  for (const char of word.toUpperCase().normalize("NFD")) {
    const mark = MARKS[char];
    const previous = parts.at(-1);
    if (mark && previous) {
      parts.push({ x: (previous.x + x - GAP) / 2, path: mark });
      continue;
    }
    if (/\p{M}/u.test(char)) continue;
    const glyph = GLYPHS[char];
    parts.push(glyph ? { x, path: glyph[1] } : { x, char });
    x += (glyph ? glyph[0] : FALLBACK_WIDTH) + GAP;
  }
  return { width: Math.max(10, x - GAP), parts };
}
