/** An exact fraction, so 0.1 + 0.2 is 0.3 and 1 ÷ 3 × 3 is 1. */
export interface Fraction {
  n: bigint;
  d: bigint;
}

export type CalculatorOperator = "+" | "−" | "×" | "÷";
export type CalculatorKey =
  | "0"
  | "1"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "."
  | CalculatorOperator
  | "percent"
  | "sign"
  | "back"
  | "clear"
  | "equals";

interface NumberToken {
  /** What was typed, without sign: `"12.5"`. Empty right after a minus. */
  digits: string;
  negative?: boolean;
  percent?: boolean;
  /** Set for a carried result, whose digits are rounded. Without its sign. */
  exact?: Fraction;
}

type Token = NumberToken | CalculatorOperator;

export interface CalculatorEntry {
  id: number;
  tokens: readonly Token[];
  result: Fraction;
}

export type CalculatorProblem = "divide" | "large";

export interface CalculatorState {
  tokens: readonly Token[];
  phase: "edit" | "done" | "error";
  result?: Fraction;
  problem?: CalculatorProblem;
  /** Finished calculations, newest last. */
  tape: readonly CalculatorEntry[];
}

export const EMPTY_CALCULATOR: CalculatorState = { tokens: [], phase: "edit", tape: [] };

const MAX_DIGITS = 15;
const MAX_TOKENS = 60;
const MAX_TAPE = 24;
/** Significant digits shown. */
const PRECISION = 15;
const LIMIT = 10n ** 100n;

class CalculatorError extends Error {
  problem: CalculatorProblem;
  constructor(problem: CalculatorProblem) {
    super(problem);
    this.problem = problem;
  }
}

const size = (value: bigint) => (value < 0n ? -value : value);

function reduce(n: bigint, d: bigint): Fraction {
  let a = size(n);
  let b = d;
  while (b) [a, b] = [b, a % b];
  return a > 1n ? { n: n / a, d: d / a } : { n, d };
}

/** Long chains of divisions would grow without end: past 90 digits only the first 60 are kept. */
function trim({ n, d }: Fraction): Fraction {
  if (size(n) >= LIMIT * d) throw new CalculatorError("large");
  if (size(n) * LIMIT < d) return { n: 0n, d: 1n };
  const spare = Math.min(String(d).length, String(size(n)).length) - 60;
  if (String(d).length < 90 || spare <= 0) return { n, d };
  const cut = 10n ** BigInt(spare);
  return reduce(n / cut, d / cut);
}

const add = (a: Fraction, b: Fraction) => reduce(a.n * b.d + b.n * a.d, a.d * b.d);
const negate = ({ n, d }: Fraction): Fraction => ({ n: -n, d });
const multiply = (a: Fraction, b: Fraction) => reduce(a.n * b.n, a.d * b.d);

function divide(a: Fraction, b: Fraction): Fraction {
  if (b.n === 0n) throw new CalculatorError("divide");
  const sign = b.n < 0n ? -1n : 1n;
  return reduce(a.n * b.d * sign, a.d * size(b.n));
}

function read({ digits, negative, percent, exact }: NumberToken): Fraction {
  let value = exact;
  if (!value) {
    const [whole = "", decimals = ""] = digits.split(".");
    value = reduce(BigInt(whole + decimals || "0"), 10n ** BigInt(decimals.length));
  }
  if (percent) value = reduce(value.n, value.d * 100n);
  return negative ? negate(value) : value;
}

/** Drops what is still unfinished at the end: an operator or a lone minus. */
function finished(tokens: readonly Token[]): readonly Token[] {
  let end = tokens.length;
  while (end > 0) {
    const last = tokens[end - 1]!;
    if (typeof last !== "string" && last.digits) break;
    end--;
  }
  return end === tokens.length ? tokens : tokens.slice(0, end);
}

/** × and ÷ before + and −. As on a desk calculator, `200 + 10%` adds ten percent of the 200. */
function evaluate(tokens: readonly Token[]): Fraction {
  let total: Fraction | undefined;
  let index = 0;
  let sign: Token = "+";
  while (index < tokens.length) {
    const first = tokens[index++] as NumberToken;
    let term = read(first);
    let alone = true;
    while (tokens[index] === "×" || tokens[index] === "÷") {
      const operator = tokens[index++];
      const next = read(tokens[index++] as NumberToken);
      term = operator === "×" ? multiply(term, next) : divide(term, next);
      alone = false;
    }
    if (total && alone && first.percent) term = multiply(total, term);
    if (sign === "−") term = negate(term);
    total = trim(total ? add(total, term) : term);
    sign = tokens[index++] ?? "+";
  }
  return total ?? { n: 0n, d: 1n };
}

/** The value so far, while there is something to work out and it works out. */
export function liveResult({ tokens, phase }: CalculatorState): Fraction | undefined {
  const ready = finished(tokens);
  const last = ready[ready.length - 1];
  if (phase !== "edit" || !last) return undefined;
  if (ready.length === 1 && !(last as NumberToken).percent) return undefined;
  try {
    return evaluate(ready);
  } catch {
    return undefined;
  }
}

/** Plain digits rounded to 15 significant ones, such as `-1234.5` or `1.5e21`. */
export function formatFraction({ n, d }: Fraction): string {
  if (n === 0n) return "0";
  const value = size(n);
  const sign = n < 0n ? "-" : "";
  const scaled = (power: number) =>
    power >= 0
      ? (value * 10n ** BigInt(power) * 2n + d) / (d * 2n)
      : (value * 2n + d * 10n ** BigInt(-power)) / (d * 10n ** BigInt(-power) * 2n);

  let exponent = String(value).length - String(d).length;
  const below =
    exponent >= 0 ? value < d * 10n ** BigInt(exponent) : value * 10n ** BigInt(-exponent) < d;
  if (below) exponent--;
  let digits = String(scaled(PRECISION - 1 - exponent));
  if (digits.length > PRECISION) {
    digits = digits.slice(0, PRECISION);
    exponent++;
  }

  const clean = (text: string) => text.replace(/\.?0+$/, "");
  if (exponent >= PRECISION || exponent < -6) {
    return `${sign}${clean(`${digits[0]}.${digits.slice(1)}`)}e${exponent}`;
  }
  if (exponent < 0) return `${sign}0.${clean(`0.${"0".repeat(-exponent - 1)}${digits}`).slice(2)}`;
  const whole = digits.slice(0, exponent + 1);
  const decimals = digits.slice(exponent + 1).replace(/0+$/, "");
  return `${sign}${whole}${decimals ? `.${decimals}` : ""}`;
}

/** Groups thousands with a narrow space, which reads the same in every language. */
export function prettyNumber(plain: string, decimal: string): string {
  const [mantissa = "", exponent] = plain.replace(/^-/, "").split("e");
  const [whole = "", ...rest] = mantissa.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, "\u202f");
  const sign = plain.startsWith("-") ? "−" : "";
  const power = exponent === undefined ? "" : `e${exponent.replace("-", "−")}`;
  return `${sign}${grouped}${rest.length ? decimal + rest.join("") : ""}${power}`;
}

export function prettyTokens(tokens: readonly Token[], decimal: string): string {
  return tokens
    .map((token) =>
      typeof token === "string"
        ? token
        : `${token.negative ? "−" : ""}${prettyNumber(token.digits, decimal)}${token.percent ? "%" : ""}`,
    )
    .join(" ");
}

function carry(result: Fraction): NumberToken {
  const exact = { n: size(result.n), d: result.d };
  return { digits: formatFraction(exact), negative: result.n < 0n || undefined, exact };
}

/** What a tape entry or result looks like when it is used again. */
function insert(state: CalculatorState, token: NumberToken): CalculatorState {
  const base = state.phase === "edit" ? state.tokens : [];
  const last = base[base.length - 1];
  const tokens = typeof last === "object" ? [...base.slice(0, -1), token] : [...base, token];
  return { ...state, tokens, phase: "edit", result: undefined, problem: undefined };
}

export function recallEntry(state: CalculatorState, entry: CalculatorEntry): CalculatorState {
  return insert(state, carry(entry.result));
}

function equals(state: CalculatorState): CalculatorState {
  let tokens = finished(state.tokens);
  if (state.phase === "error" || tokens.length === 0) return state;
  if (state.phase === "done") {
    // Pressing = again repeats the last step: 5 + 3 = 8, 11, 14 …
    if (tokens.length < 3 || !state.result) return state;
    tokens = [carry(state.result), ...tokens.slice(-2)];
  }
  try {
    const result = evaluate(tokens);
    const plain = tokens.length === 1 && !(tokens[0] as NumberToken).percent;
    const id = (state.tape[state.tape.length - 1]?.id ?? 0) + 1;
    const tape = plain ? state.tape : [...state.tape.slice(1 - MAX_TAPE), { id, tokens, result }];
    return { tokens, phase: "done", result, tape };
  } catch (error) {
    const problem = error instanceof CalculatorError ? error.problem : "large";
    return { ...state, tokens, phase: "error", problem, result: undefined };
  }
}

export function pressKey(state: CalculatorState, key: CalculatorKey): CalculatorState {
  const { phase, tape } = state;
  if (key === "equals") return equals(state);
  if (key === "clear") return { ...EMPTY_CALCULATOR, tape: state.tokens.length ? tape : [] };
  if (key === "back" && phase !== "edit") return { tokens: state.tokens, phase: "edit", tape };
  if (phase === "error") {
    // Only a new number starts over; the sum stays there to be corrected with backspace.
    if (!/^[\d.]$/.test(key)) return state;
    return pressKey({ ...EMPTY_CALCULATOR, tape }, key);
  }
  if (phase === "done") {
    const fresh = { ...EMPTY_CALCULATOR, tape };
    if (/^[\d.]$/.test(key) || !state.result) return pressKey(fresh, key);
    return pressKey({ ...fresh, tokens: [carry(state.result)] }, key);
  }

  const tokens = state.tokens;
  const last = tokens[tokens.length - 1];
  const before = tokens.slice(0, -1);
  const edit = (next: readonly Token[]): CalculatorState =>
    next.length > MAX_TOKENS ? state : { tokens: next, phase: "edit", tape };
  const number = typeof last === "object" ? last : undefined;

  switch (key) {
    case "+":
    case "−":
    case "×":
    case "÷": {
      if (!last)
        return key === "−" ? edit([{ digits: "", negative: true }]) : edit([{ digits: "0" }, key]);
      if (number?.digits) return edit([...tokens, key]);
      // A minus after × or ÷ belongs to the next number, other operators replace each other.
      if (key === "−" && (last === "×" || last === "÷")) {
        return edit([...tokens, { digits: "", negative: true }]);
      }
      if (number) return before.length ? edit([...before.slice(0, -1), key]) : state;
      return edit([...before, key]);
    }
    case "percent":
      return number?.digits && !number.percent
        ? edit([...before, { ...number, percent: true }])
        : state;
    case "sign":
      if (!number) return edit([...tokens, { digits: "", negative: true }]);
      if (!number.digits) return edit(before);
      return edit([...before, { ...number, negative: !number.negative }]);
    case "back": {
      if (!number) return edit(before);
      if (number.percent) return edit([...before, { ...number, percent: false }]);
      if (number.exact || !number.digits) return edit(before);
      const digits = number.digits.slice(0, -1);
      return digits || number.negative ? edit([...before, { ...number, digits }]) : edit(before);
    }
    default: {
      if (!number) return edit([...tokens, { digits: key === "." ? "0." : key }]);
      if (number.percent) return edit([...tokens, "×", { digits: key === "." ? "0." : key }]);
      if (number.exact) return edit([...before, { digits: key === "." ? "0." : key }]);
      const { digits } = number;
      if (key === "." && digits.includes(".")) return state;
      if (digits.replace(".", "").length >= MAX_DIGITS) return state;
      const next = key === "." ? `${digits || "0"}.` : digits === "0" ? key : digits + key;
      return edit([...before, { ...number, digits: next }]);
    }
  }
}

export const pressKeys = (state: CalculatorState, keys: readonly CalculatorKey[]) =>
  keys.reduce(pressKey, state);
