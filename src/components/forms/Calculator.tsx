"use client";

import {
  type ClipboardEvent,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import type { BaseProps } from "../core/types";
import {
  type CalculatorEntry,
  type CalculatorKey,
  type CalculatorState,
  EMPTY_CALCULATOR,
  formatFraction,
  liveResult,
  pressKey,
  pressKeys,
  prettyNumber,
  prettyTokens,
  recallEntry,
} from "./CalculatorMath";
import { calculatorStyles } from "./CalculatorStyles";

export interface CalculatorLabels {
  /** Name of the display for screen readers. */
  display: string;
  clear: string;
  /** Name of the clear key once it empties the paper strip. */
  clearTape: string;
  sign: string;
  percent: string;
  back: string;
  divide: string;
  multiply: string;
  subtract: string;
  add: string;
  equals: string;
  point: string;
  /** Goes before a line of the paper strip in the name of its button. */
  reuse: string;
  /** Shown when the sum divides by zero. */
  divideByZero: string;
  /** Shown when the result has more than a hundred digits. */
  tooLarge: string;
}

export interface CalculatorProps extends BaseProps {
  /** Called after = with the result and the sum as it was written. */
  onResult?: (result: number, sum: string) => void;
  /** Colour of the = key. @default "#ee4f34" */
  color?: string;
  /** Colour of the case. @default "#f2e8d5" */
  bodyColor?: string;
  /** Backdrop colour. @default "#f4b53f" */
  background?: string;
  /** Sign between whole numbers and decimals, on the key and in the display. @default "." */
  decimal?: "." | ",";
  /** Press the keys by itself until someone uses the calculator. @default false */
  autoPlay?: boolean;
  /** Any of the texts, to translate them. */
  labels?: Partial<CalculatorLabels>;
}

const DEFAULT_LABELS: CalculatorLabels = {
  display: "Display",
  clear: "Clear",
  clearTape: "Clear the paper strip",
  sign: "Change sign",
  percent: "Percent",
  back: "Backspace",
  divide: "Divide",
  multiply: "Multiply",
  subtract: "Subtract",
  add: "Add",
  equals: "Equals",
  point: "Decimal point",
  reuse: "Use",
  divideByZero: "Can't divide by zero",
  tooLarge: "Too large to show",
};

interface KeyCap {
  key: CalculatorKey;
  /** Name of the grid area. */
  area: string;
  tone: "digit" | "tool" | "operator" | "equals";
  name?: keyof CalculatorLabels;
  face?: string;
}

const digit = (key: CalculatorKey): KeyCap => ({ key, area: `n${key}`, tone: "digit" });

const KEYS: readonly KeyCap[] = [
  { key: "clear", area: "clear", tone: "tool", name: "clear", face: "C" },
  { key: "sign", area: "sign", tone: "tool", name: "sign", face: "±" },
  { key: "percent", area: "percent", tone: "tool", name: "percent", face: "%" },
  { key: "÷", area: "divide", tone: "operator", name: "divide" },
  digit("7"),
  digit("8"),
  digit("9"),
  { key: "×", area: "multiply", tone: "operator", name: "multiply" },
  digit("4"),
  digit("5"),
  digit("6"),
  { key: "−", area: "subtract", tone: "operator", name: "subtract" },
  digit("1"),
  digit("2"),
  digit("3"),
  { key: "+", area: "add", tone: "operator", name: "add" },
  digit("0"),
  { key: ".", area: "point", tone: "digit", name: "point" },
  { key: "back", area: "back", tone: "tool", name: "back" },
  { key: "equals", area: "equals", tone: "equals", name: "equals", face: "=" },
];

const KEYBOARD: Record<string, CalculatorKey> = {
  ",": ".",
  ".": ".",
  "+": "+",
  "-": "−",
  "−": "−",
  "*": "×",
  x: "×",
  "×": "×",
  "/": "÷",
  ":": "÷",
  "÷": "÷",
  "%": "percent",
  "=": "equals",
  Enter: "equals",
  Backspace: "back",
  Delete: "clear",
  Escape: "clear",
};

/** A sum per entry, one key per character; `p` is percent and `=` ends it. */
const keysOf = (text: string) =>
  [...text].map((sign) =>
    sign === "p" ? "percent" : sign === "=" ? "equals" : sign,
  ) as CalculatorKey[];

const DEMO_START = pressKeys(EMPTY_CALCULATOR, keysOf("18.5×4=1280−15p=7÷8=240+36+52.5=96×12"));
const DEMO_KEYS = keysOf(".5=64+120=2.4×1.5=350−20p=96×12");

const PRESS_MS = 130;

const lineStyle = (length: number) =>
  ({ "--mxac-calculator-length": Math.max(1, length) }) as CSSProperties;

/** A chunky desk calculator with an LCD that works the sum out as you type and a paper strip that keeps every result. */
export function Calculator({
  onResult,
  color = "#ee4f34",
  bodyColor = "#f2e8d5",
  background = "#f4b53f",
  decimal = ".",
  autoPlay = false,
  labels,
  paused,
  respectReducedMotion,
  ...rest
}: CalculatorProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const text = { ...DEFAULT_LABELS, ...labels };
  const point = decimal === "," ? "," : ".";

  const [ownState, setOwnState] = useState<CalculatorState>(EMPTY_CALCULATOR);
  const [used, setUsed] = useState(false);
  const [demoState, setDemoState] = useState<CalculatorState>(DEMO_START);
  const demo = autoPlay && !used;
  const state = demo ? demoState : ownState;

  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const demoStep = useRef(0);
  const releases = useRef(new Map<CalculatorKey, number>());

  useEffect(() => {
    const timers = releases.current;
    return () => {
      for (const timer of timers.values()) window.clearTimeout(timer);
      timers.clear();
    };
  }, []);

  /** Pushes the drawn key down for a moment when something other than a pointer pressed it. */
  const flash = (key: CalculatorKey) => {
    const button = bodyRef.current?.querySelector<HTMLElement>(`[data-key="${key}"]`);
    if (!button) return;
    button.dataset.down = "";
    window.clearTimeout(releases.current.get(key));
    releases.current.set(
      key,
      window.setTimeout(() => {
        delete button.dataset.down;
      }, PRESS_MS),
    );
  };

  useDemoTimer(
    bodyRef,
    () => {
      const key = DEMO_KEYS[demoStep.current % DEMO_KEYS.length]!;
      demoStep.current++;
      flash(key);
      setDemoState((current) => pressKey(current, key));
    },
    { playing: demo && !stopped, everyMs: 430, firstMs: 2600 },
  );

  const press = (key: CalculatorKey) => {
    const current = demo ? EMPTY_CALCULATOR : ownState;
    const next = pressKey(current, key);
    setUsed(true);
    setOwnState(next);
    if (key === "equals" && next !== current && next.phase === "done" && next.result) {
      onResult?.(Number(formatFraction(next.result)), prettyTokens(next.tokens, point));
    }
  };

  const recall = (entry: CalculatorEntry) => {
    setUsed(true);
    setOwnState(recallEntry(state, entry));
    inputRef.current?.focus({ preventScroll: true });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const onDisplay = event.target === inputRef.current;
    // On a key that was reached with Tab, Enter presses that key.
    if (event.key === "Enter" && !onDisplay) return;
    const key = /^\d$/.test(event.key)
      ? (event.key as CalculatorKey)
      : KEYBOARD[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    if (!key) return;
    event.preventDefault();
    flash(key);
    press(key);
    if (!onDisplay) inputRef.current?.focus({ preventScroll: true });
  };

  const onKeyClick = (key: CalculatorKey, event: MouseEvent<HTMLButtonElement>) => {
    press(key);
    // After a click the keyboard goes on with the display, where Enter means =.
    if (event.detail > 0) inputRef.current?.focus({ preventScroll: true });
  };

  const sum = prettyTokens(state.tokens, point);
  const live = state.phase === "done" ? state.result : liveResult(state);
  const plain = live ? formatFraction(live) : "";
  const problem =
    state.phase === "error" ? (state.problem === "divide" ? text.divideByZero : text.tooLarge) : "";
  const result = problem || (plain ? `= ${prettyNumber(plain, point)}` : "");
  const last = state.tape[state.tape.length - 1];
  // Right after = the newest entry is the sum on the display itself.
  const earlier = last?.tokens === state.tokens ? state.tape[state.tape.length - 2] : last;
  const lastLine = earlier
    ? `${prettyTokens(earlier.tokens, point)} = ${prettyNumber(formatFraction(earlier.result), point)}`
    : "";
  const clearsTape = state.tokens.length === 0 && state.tape.length > 0;

  const onCopy = (event: ClipboardEvent<HTMLInputElement>) => {
    if (!sum) return;
    event.preventDefault();
    event.clipboardData.setData("text/plain", plain || sum);
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={480}
      label="Calculator"
      defaultRole="group"
      styles={calculatorStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-calculator-color": color,
        "--mxac-calculator-body": bodyColor,
        "--mxac-calculator-bg": background,
      }}
    >
      <div className="mxac-calculator">
        {/* biome-ignore lint/a11y/noStaticElementInteractions: number keys work wherever the focus is inside */}
        <div ref={bodyRef} className="mxac-calculator-body" onKeyDown={onKeyDown}>
          <div className="mxac-calculator-tape">
            <div className="mxac-calculator-paper">
              <ul key={last?.id ?? 0} className="mxac-calculator-lines">
                {state.tape.map((entry) => {
                  const entrySum = prettyTokens(entry.tokens, point);
                  const entryResult = prettyNumber(formatFraction(entry.result), point);
                  return (
                    <li key={entry.id} className="mxac-calculator-line">
                      <button
                        type="button"
                        className="mxac-calculator-entry"
                        aria-label={`${text.reuse} ${entryResult}: ${entrySum}`}
                        onClick={() => recall(entry)}
                      >
                        <span>{entrySum}</span>
                        <span>{entryResult}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <div className="mxac-calculator-display" data-phase={state.phase}>
            <input
              ref={inputRef}
              className="mxac-calculator-input"
              type="text"
              inputMode="none"
              readOnly
              aria-label={text.display}
              value={`${sum || "0"} ${result}`.trim()}
              onCopy={onCopy}
            />
            <div className="mxac-calculator-screen" aria-hidden="true">
              <div className="mxac-calculator-last">{lastLine}</div>
              <div className="mxac-calculator-sum" style={lineStyle(sum.length)}>
                <span>{sum || "0"}</span>
              </div>
              <div
                key={problem ? sum : "result"}
                className="mxac-calculator-result"
                // Words are set in a narrower font than the digits.
                style={lineStyle(result.length * (problem ? 0.82 : 1))}
              >
                <span>{result}</span>
              </div>
            </div>
            <span className="mxac-calculator-sr" role="status">
              {demo || state.phase === "edit" ? "" : result}
            </span>
          </div>

          <div className="mxac-calculator-keys">
            {KEYS.map(({ key, area, tone, name, face }) => (
              <button
                key={key}
                type="button"
                className="mxac-calculator-key"
                data-key={key}
                data-tone={tone}
                style={{ gridArea: area }}
                aria-label={
                  name ? (key === "clear" && clearsTape ? text.clearTape : text[name]) : undefined
                }
                onClick={(event) => onKeyClick(key, event)}
              >
                <span className="mxac-calculator-cap">
                  {key === "back" ? (
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M9 5.5h11v13H9L3.5 12 9 5.5Zm3 4 5 5m0-5-5 5" />
                    </svg>
                  ) : key === "." ? (
                    point
                  ) : key === "clear" && clearsTape ? (
                    "AC"
                  ) : (
                    (face ?? key)
                  )}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </EffectRoot>
  );
}
