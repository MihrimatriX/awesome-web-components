import { seededRandom } from "../core/utils";

export type KeyboardLayout = "en" | "tr";

export interface Keycap {
  /** `KeyboardEvent.code` of the physical key. */
  code: string;
  /** What it types, plain and with Shift. Missing on keys such as Enter. */
  chars?: readonly [string, string];
  /** Legend of keys that type nothing. */
  label?: string;
  /** Width in key units. */
  width: number;
  /** Left out of the phone-sized keyboard, unless the sentence needs it. */
  wideOnly?: boolean;
  /** Only on the phone-sized keyboard. */
  smallOnly?: boolean;
  /** Spoken name when the legend is a symbol. */
  name?: string;
}

const LETTER_CODES = [
  "KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight Backslash",
  "KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote",
  "KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash",
].map((row) => row.split(" "));

const NUMBER_CODES =
  "Backquote Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal".split(
    " ",
  );

/** Each row twice: plain and with Shift. */
const LEGENDS: Record<KeyboardLayout, ReadonlyArray<readonly [string, string]>> = {
  en: [
    ["`1234567890-=", "~!@#$%^&*()_+"],
    ["qwertyuiop[]\\", "QWERTYUIOP{}|"],
    ["asdfghjkl;'", 'ASDFGHJKL:"'],
    ["zxcvbnm,./", "ZXCVBNM<>?"],
  ],
  tr: [
    ['"1234567890*-', "é!'^+%&/()=?_"],
    ["qwertyuıopğü,", "QWERTYUIOPĞÜ;"],
    ["asdfghjklşi", "ASDFGHJKLŞİ"],
    ["zxcvbnmöç.", "ZXCVBNMÖÇ:"],
  ],
};

const isLetter = (char: string) => char.toLowerCase() !== char.toUpperCase();

function buildRows(layout: KeyboardLayout): Keycap[][] {
  const row = (index: number, codes: readonly string[]): Keycap[] => {
    const [plain, shifted] = LEGENDS[layout][index]!;
    return codes.map((code, at) => {
      const chars = [plain[at]!, shifted[at]!] as const;
      const common = isLetter(chars[0]) || chars[0] === "." || chars[0] === ",";
      return { code, chars, width: 1, wideOnly: common ? undefined : true };
    });
  };
  const extra = (code: string, label: string, width: number, rest?: Partial<Keycap>): Keycap => ({
    code,
    label,
    width,
    wideOnly: true,
    ...rest,
  });

  const top = row(1, LETTER_CODES[0]!);
  top[top.length - 1] = { ...top[top.length - 1]!, width: 1.5 };
  const small = { wideOnly: undefined, smallOnly: true } as const;

  return [
    [...row(0, NUMBER_CODES), extra("Backspace", "⌫", 2, { name: "Backspace" })],
    [extra("Tab", "tab", 1.5), ...top],
    [
      extra("CapsLock", "caps", 1.75),
      ...row(2, LETTER_CODES[1]!),
      extra("Enter", "⏎", 2.25, { name: "Enter" }),
    ],
    [
      extra("ShiftLeft", "⇧", 2.25, { name: "Shift", wideOnly: undefined }),
      ...row(3, LETTER_CODES[2]!),
      extra("ShiftRight", "⇧", 2.75, { name: "Shift" }),
      extra("Backspace", "⌫", 1.5, { name: "Backspace", ...small }),
    ],
    [
      extra("ControlLeft", "ctrl", 1.5),
      extra("MetaLeft", "◇", 1.25, { name: "Meta" }),
      extra("AltLeft", "alt", 1.25),
      { code: "Space", chars: [" ", " "], width: 6.5, name: "Space" },
      extra("AltRight", "alt", 1.25),
      extra("Fn", "fn", 1.25),
      extra("ControlRight", "ctrl", 2),
      extra("Enter", "⏎", 2.4, { name: "Enter", ...small }),
    ],
  ];
}

export interface KeyboardModel {
  rows: Keycap[][];
  /** The key that types a character, and whether it needs Shift. */
  find: (char: string) => { code: string; shift: boolean } | undefined;
}

const models = new Map<KeyboardLayout, KeyboardModel>();

export function keyboardModel(layout: KeyboardLayout): KeyboardModel {
  let model = models.get(layout);
  if (!model) {
    const rows = buildRows(layout);
    const byChar = new Map<string, { code: string; shift: boolean }>();
    for (const key of rows.flat()) {
      if (!key.chars) continue;
      const [plain, shifted] = key.chars;
      if (!byChar.has(shifted)) byChar.set(shifted, { code: key.code, shift: true });
      byChar.set(plain, { code: key.code, shift: false });
    }
    model = { rows, find: (char) => byChar.get(char) };
    models.set(layout, model);
  }
  return model;
}

/** One action of the automatic demo: a character, "Backspace" or "Enter" (the next sentence). */
export interface DemoStep {
  key: string;
  /** Pause before the key goes down, in ms. */
  wait: number;
}

/** A human way of typing `text`: uneven rhythm, a breath after words, and one slip put right. */
export function demoSteps(text: string, { find, rows }: KeyboardModel, seed: number): DemoStep[] {
  const random = seededRandom(seed);
  const chars = Array.from(text);
  const steps: DemoStep[] = [];
  const letters = chars.flatMap((char, at) =>
    isLetter(char) && at > chars.length * 0.55 ? [at] : [],
  );
  const slipAt =
    chars.length > 12 ? letters[Math.floor(random() * letters.length * 0.6)] : undefined;

  chars.forEach((char, at) => {
    if (!find(char)) return;
    const wait = 62 + random() * 72 + (chars[at - 1] === " " ? 40 + random() * 80 : 0);
    if (at === slipAt) {
      const row = rows.find((keys) => keys.some((key) => key.chars?.includes(char))) ?? [];
      const place = row.findIndex((key) => key.chars?.includes(char));
      const neighbour = [row[place + 1], row[place - 1]].find(
        (key) => key?.chars && isLetter(key.chars[0]),
      );
      if (neighbour?.chars) {
        steps.push({ key: neighbour.chars[0], wait }, { key: "Backspace", wait: 420 });
        steps.push({ key: char, wait: 240 });
        return;
      }
    }
    steps.push({ key: char, wait: at === 0 ? 260 : wait });
  });
  steps.push({ key: "Enter", wait: 2600 });
  return steps;
}
