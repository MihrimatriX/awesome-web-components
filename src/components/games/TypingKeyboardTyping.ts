import type { KeyboardModel } from "./TypingKeyboardLayouts";

/** How far a sentence has been typed, and how well. */
export interface Typing {
  /** Which texts and layout this belongs to. */
  session: string;
  sentence: number;
  typed: readonly string[];
  hits: number;
  misses: number;
  startedAt: number;
  ms: number;
}

/** Adds the characters this keyboard does not have, or nobody could get past them. */
export function fillIn(
  typed: readonly string[],
  chars: readonly string[],
  { find }: KeyboardModel,
) {
  const line = [...typed];
  while (line.length < chars.length && !find(chars[line.length]!)) line.push(chars[line.length]!);
  return line;
}

export const begin = (session: string, sentence: number, typed: readonly string[]): Typing => ({
  session,
  sentence,
  typed,
  hits: 0,
  misses: 0,
  startedAt: 0,
  ms: 0,
});

/** Nothing typed yet in this sentence. */
export const isUntouched = ({ hits, misses }: Typing) => hits + misses === 0;

export function accuracyOf({ hits, misses }: Typing): number {
  return hits + misses > 0 ? Math.round((hits / (hits + misses)) * 100) : 100;
}

export function wpmOf({ typed, ms }: Typing): number {
  return ms > 0 ? Math.round(((typed.length - 1) / 5 / ms) * 60_000) : 0;
}

/** The typed characters in stretches of right and wrong ones. A wrong space shows as a low line. */
export function runsOf(typed: readonly string[], chars: readonly string[]) {
  const runs: { from: number; wrong: boolean; text: string }[] = [];
  typed.forEach((char, at) => {
    const wrong = char !== chars[at];
    const text = wrong && char === " " ? "_" : char;
    const last = runs[runs.length - 1];
    if (last && last.wrong === wrong) last.text += text;
    else runs.push({ from: at, wrong, text });
  });
  return runs;
}
