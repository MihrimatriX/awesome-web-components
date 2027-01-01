/** 0 = empty, 1 = weak, 2 = fair, 3 = good, 4 = strong. */
export type PasswordStrengthScore = 0 | 1 | 2 | 3 | 4;

export interface PasswordStrengthChecks {
  length: boolean;
  cases: boolean;
  number: boolean;
  symbol: boolean;
  /** No common word, run, repeat or keyboard row. */
  unique: boolean;
}

export interface PasswordStrengthReport {
  score: PasswordStrengthScore;
  /** 0-100, for the light that runs round the field. */
  percent: number;
  checks: PasswordStrengthChecks;
}

const COMMON_WORDS = [
  "password",
  "passwort",
  "parola",
  "sifre",
  "contrasena",
  "qwerty",
  "azerty",
  "letmein",
  "welcome",
  "iloveyou",
  "sunshine",
  "princess",
  "football",
  "baseball",
  "superman",
  "trustno",
  "changeme",
  "default",
  "monkey",
  "dragon",
  "master",
  "shadow",
  "secret",
  "summer",
  "winter",
  "spring",
  "autumn",
  "hello",
  "login",
  "admin",
  "guest",
  "lovely",
  "flower",
  "freedom",
  "whatever",
  "computer",
];

/** Rows people slide a finger along, read in both directions. */
const ROWS = ["abcdefghijklmnopqrstuvwxyz", "01234567890", "qwertyuiop", "asdfghjkl", "zxcvbnm"];
const ALL_ROWS = ROWS.flatMap((row) => [row, [...row].reverse().join("")]);

const LOOKALIKES: Record<string, string> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "@": "a",
  $: "s",
  "!": "i",
};

/** One lowercase unit per character, so positions keep matching the password. */
function plain(char: string): string {
  const lower = char.toLowerCase();
  // "Şifre" is as easy to guess as "sifre".
  const bare = lower.normalize("NFD").charAt(0);
  if (bare >= "a" && bare <= "z") return bare;
  // Emoji and the like take two units: each gets a stand-in of its own from the private range.
  return lower.length === 1
    ? lower
    : String.fromCharCode(0xe000 + ((char.codePointAt(0) ?? 0) % 0x1900));
}

function markWords(text: string, guessable: boolean[]): void {
  for (const word of COMMON_WORDS) {
    for (let at = text.indexOf(word); at !== -1; at = text.indexOf(word, at + 1)) {
      // A known word is worth about as much as two random characters.
      guessable.fill(true, at + 2, at + word.length);
    }
  }
}

function markPatterns(text: string, guessable: boolean[]): void {
  for (let i = 2; i < text.length; i++) {
    const three = text.slice(i - 2, i + 1);
    const run = three[0] === three[1] && three[1] === three[2];
    if (run || ALL_ROWS.some((row) => row.includes(three))) {
      guessable[i] = true;
      guessable[i - 1] = true;
    }
  }
  // "abcdabcd": everything after the first copy adds nothing.
  for (const match of text.matchAll(/(.{2,}?)\1+/gs)) {
    const unit = match[1]?.length ?? 0;
    guessable.fill(true, match.index + unit, match.index + match[0].length);
  }
}

const EMPTY: PasswordStrengthReport = {
  score: 0,
  percent: 0,
  checks: { length: false, cases: false, number: false, symbol: false, unique: false },
};

/** Strong by its length and mix alone, whatever the list of hints says. */
const SURE_BITS = 80;
/** Least for a password that meets every hint: a short minimum does not make four characters strong. */
const STRONG_BITS = 46;
/** Where the light gets close to the end of its round. */
const FULL_BITS = 62;
/** Pasted text may be huge, and looking for repeats in it takes long. This is plenty for a score. */
const MOST_CHARS = 128;

/**
 * Scores a password in the browser: its length and the mix of characters, with runs, repeats,
 * keyboard rows and common words counted out. It is a hint for the person typing, not a
 * replacement for the checks on the server.
 */
export function scorePassword(password: string, minLength: number): PasswordStrengthReport {
  const chars = Array.from(password.slice(0, 4 * MOST_CHARS)).slice(0, MOST_CHARS);
  if (chars.length === 0) return EMPTY;

  const text = chars.map(plain).join("");
  const guessable: boolean[] = chars.map(() => false);
  markWords(text, guessable);
  markWords(Array.from(text, (char) => LOOKALIKES[char] ?? char).join(""), guessable);
  markPatterns(text, guessable);

  const lower = /\p{Ll}/u.test(password);
  const upper = /\p{Lu}/u.test(password);
  const number = /\p{Nd}/u.test(password);
  const symbol = /[^\p{L}\p{Nd}]/u.test(password);
  const checks: PasswordStrengthChecks = {
    length: chars.length >= minLength,
    cases: lower && upper,
    number,
    symbol,
    unique: chars.length >= 4 && !guessable.includes(true),
  };

  // Scripts without upper and lower case have at least as many letters to choose from.
  const other = /\p{Lo}/u.test(password);
  // A year is no mistake worth a hint, but it makes the password hardly any longer.
  for (const match of text.matchAll(/(?:19|20)\d\d/g)) {
    guessable.fill(true, match.index + 1, match.index + 4);
  }

  const pool =
    (lower ? 26 : 0) + (upper ? 26 : 0) + (other ? 40 : 0) + (number ? 10 : 0) + (symbol ? 33 : 0);
  const fresh = guessable.filter((guess) => !guess).length;
  const bits = fresh * Math.log2(Math.max(pool, 10));
  const all = Object.values(checks).every(Boolean);

  let score: PasswordStrengthScore = 1;
  if (bits >= 28) score = 2;
  if (bits >= 44 && checks.length) score = 3;
  if (checks.length && bits >= (all ? STRONG_BITS : SURE_BITS)) score = 4;

  const progress = Math.min(92, Math.max(9, (bits / FULL_BITS) * 92));
  return { score, percent: score === 4 ? 100 : progress, checks };
}
