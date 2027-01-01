"use client";

import { type CSSProperties, useEffect, useId, useMemo, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { toInt } from "../core/utils";
import {
  type PasswordStrengthChecks,
  type PasswordStrengthScore,
  scorePassword,
} from "./PasswordStrengthScore";
import { passwordStrengthStyles } from "./PasswordStrengthStyles";

export type { PasswordStrengthScore } from "./PasswordStrengthScore";

export interface PasswordStrengthLabels {
  /** Name of the field. */
  field: string;
  placeholder: string;
  /** Accessible name of the eye button. */
  show: string;
  /** Names of the scores 1 to 4. */
  levels: readonly [string, string, string, string];
  /** Read out before the level, as in "Password strength: Good". */
  result: string;
  /** `{n}` becomes the minimum length. */
  length: string;
  cases: string;
  number: string;
  symbol: string;
  unique: string;
  /** Read out after a hint that is met. */
  met: string;
  /** Read out after a hint that is not met yet. */
  unmet: string;
}

export interface PasswordStrengthProps extends BaseProps {
  /** Name of the input, for the form around the component. @default "password" */
  name?: string;
  /** Characters the password needs at least, 4 to 64. @default 10 */
  minLength?: number;
  /** The form around it cannot be sent while the field is empty. @default false */
  required?: boolean;
  /** Any of the texts, to translate or reword them. */
  labels?: Partial<PasswordStrengthLabels>;
  /** Colours for weak, fair, good and strong. */
  colors?: readonly [string, string, string, string];
  /** Backdrop colour. @default "#1a1d23" */
  background?: string;
  /** Act out a password being typed until the visitor uses the field. The input itself stays empty. @default false */
  autoPlay?: boolean;
  /** Called with the new score, 0 (empty) to 4 (strong). The password is never passed on. */
  onStrengthChange?: (score: PasswordStrengthScore) => void;
}

const DEFAULT_LABELS: PasswordStrengthLabels = {
  field: "Create a password",
  placeholder: "Type a password",
  show: "Show password",
  levels: ["Weak", "Fair", "Good", "Strong"],
  result: "Password strength",
  length: "{n} characters or more",
  cases: "Upper and lower case",
  number: "A number",
  symbol: "A symbol",
  unique: "No common words or runs",
  met: "met",
  unmet: "not met yet",
};

const DEFAULT_COLORS = ["#ff4d5e", "#ff9d2e", "#d3e04a", "#2fe08c"] as const;
const IDLE_COLOR = "#7d8696";

const HINTS = ["length", "cases", "number", "symbol", "unique"] as const satisfies ReadonlyArray<
  keyof PasswordStrengthChecks
>;
const BARS = [1, 2, 3, 4] as const;

/** Typed by nobody: only its score and its number of dots are ever shown. */
const DEMO_TEXT = "maple-Kite47*ro";
/** Steps of 1/60 s: the finished picture, wiping it, a breath, then one key at a time. */
const DEMO_HOLD = 190;
const DEMO_WIPE = 34;
const DEMO_REST = 40;
const DEMO_KEY = 18;
const DEMO_LENGTH = DEMO_HOLD + DEMO_WIPE + DEMO_REST + DEMO_KEY * DEMO_TEXT.length;

function demoCount(step: number): number {
  const full = DEMO_TEXT.length;
  if (step < DEMO_HOLD) return full;
  if (step < DEMO_HOLD + DEMO_WIPE) {
    return Math.ceil(full * (1 - (step - DEMO_HOLD) / DEMO_WIPE));
  }
  return Math.max(0, Math.floor((step - DEMO_HOLD - DEMO_WIPE - DEMO_REST) / DEMO_KEY));
}

/** A password field whose edge lights up further, from red to green, as the password gets stronger, until the lock closes. */
export function PasswordStrength({
  name = "password",
  minLength = 10,
  required = false,
  labels,
  colors = DEFAULT_COLORS,
  background = "#1a1d23",
  autoPlay = false,
  onStrengthChange,
  paused,
  respectReducedMotion,
  ...rest
}: PasswordStrengthProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const inputId = useId();
  const hintsId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const shortest = toInt(minLength, 10, 4, 64);
  const text = { ...DEFAULT_LABELS, ...labels };

  const [report, setReport] = useState(() => scorePassword("", shortest));
  const [shown, setShown] = useState(false);
  const [used, setUsed] = useState(false);
  const [typed, setTyped] = useState(DEMO_TEXT.length);
  const scoreRef = useRef<PasswordStrengthScore>(0);

  // The password stays in the input. React state only ever holds its score: a controlled
  // input would also copy the text into the value attribute of the page.
  const measure = useLatest(() => {
    const next = scorePassword(inputRef.current?.value ?? "", shortest);
    setReport(next);
    if (next.score !== scoreRef.current) {
      scoreRef.current = next.score;
      onStrengthChange?.(next.score);
    }
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new minimum changes the score
  useEffect(() => {
    // Also picks up what was typed or filled in before the page became interactive.
    if (inputRef.current?.value) {
      setUsed(true);
      measure.current();
    }
  }, [shortest, measure]);

  useEffect(() => {
    const form = inputRef.current?.form;
    if (!form) return undefined;
    let timer = 0;
    // A reset event fires before the fields are emptied.
    const onReset = () => {
      timer = window.setTimeout(() => measure.current());
    };
    // Sent as type="password", or the browser may remember it as ordinary text.
    const onSubmit = () => setShown(false);
    form.addEventListener("reset", onReset);
    form.addEventListener("submit", onSubmit);
    return () => {
      window.clearTimeout(timer);
      form.removeEventListener("reset", onReset);
      form.removeEventListener("submit", onSubmit);
    };
  }, [measure]);

  const demo = autoPlay && !used;
  const panelRef = useRef<HTMLDivElement>(null);
  const clock = useRef(0);
  useVisibleLoop(
    panelRef,
    () => {
      clock.current = (clock.current + 1) % DEMO_LENGTH;
      setTyped(demoCount(clock.current));
    },
    { moving: demo && !stopped },
  );
  const demoReport = useMemo(
    () => (demo ? scorePassword(DEMO_TEXT.slice(0, typed), shortest) : null),
    [demo, typed, shortest],
  );
  const view = demoReport ?? report;

  const level = report.score > 0 ? text.levels[report.score - 1] : "";

  return (
    <EffectRoot
      {...rest}
      defaultHeight={360}
      label="Password field with a strength meter"
      defaultRole="group"
      styles={passwordStrengthStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-password-strength-bg": background,
        "--mxac-password-strength-color":
          view.score > 0 ? (colors[view.score - 1] ?? DEFAULT_COLORS[view.score - 1]) : IDLE_COLOR,
        "--mxac-password-strength-percent": view.percent.toFixed(1),
      }}
    >
      <div className="mxac-password-strength" data-score={view.score} data-demo={demo || undefined}>
        <div className="mxac-password-strength-haze" aria-hidden="true" />
        <div ref={panelRef} className="mxac-password-strength-panel">
          <label className="mxac-password-strength-label" htmlFor={inputId}>
            {text.field}
          </label>

          <div className="mxac-password-strength-field">
            <svg
              className="mxac-password-strength-edge mxac-password-strength-glow"
              aria-hidden="true"
            >
              <rect width="100%" height="100%" rx="0.9em" pathLength={100} />
            </svg>
            <svg className="mxac-password-strength-edge" aria-hidden="true">
              <rect width="100%" height="100%" rx="0.9em" pathLength={100} />
            </svg>
            <svg className="mxac-password-strength-lock" viewBox="0 0 24 24" aria-hidden="true">
              <path
                className="mxac-password-strength-shackle"
                d="M8.5 11V7.5a3.5 3.5 0 0 1 7 0V11"
              />
              <rect
                className="mxac-password-strength-body"
                x="5.5"
                y="11"
                width="13"
                height="9.5"
                rx="2.2"
              />
              <path className="mxac-password-strength-hole" d="M12 14.8v1.9" />
              <path className="mxac-password-strength-tick" d="m9.3 15.9 1.9 1.9 3.6-3.9" />
            </svg>
            <div className="mxac-password-strength-entry">
              <input
                ref={inputRef}
                id={inputId}
                className="mxac-password-strength-input"
                type={shown ? "text" : "password"}
                name={name}
                required={required}
                minLength={shortest}
                placeholder={text.placeholder}
                autoComplete="new-password"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                aria-describedby={hintsId}
                onFocus={() => setUsed(true)}
                onInput={() => {
                  setUsed(true);
                  measure.current();
                }}
              />
              {demo ? (
                <span className="mxac-password-strength-ghost" aria-hidden="true">
                  {"•".repeat(typed)}
                </span>
              ) : null}
            </div>
            <button
              type="button"
              className="mxac-password-strength-eye"
              aria-label={text.show}
              aria-pressed={shown}
              aria-controls={inputId}
              onClick={() => {
                setUsed(true);
                setShown(!shown);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 12c4-7.2 14-7.2 18 0-4 7.2-14 7.2-18 0Z" />
                <circle className="mxac-password-strength-pupil" cx="12" cy="12" r="2.9" />
                <path className="mxac-password-strength-slash" d="M5 19 19 5" />
              </svg>
            </button>
          </div>

          <div className="mxac-password-strength-meter" aria-hidden="true">
            <div className="mxac-password-strength-bars">
              {BARS.map((bar) => (
                <span
                  key={bar}
                  className="mxac-password-strength-bar"
                  data-on={view.score >= bar || undefined}
                  style={{ "--mxac-password-strength-i": bar - 1 } as CSSProperties}
                />
              ))}
            </div>
            <div className="mxac-password-strength-level">
              {BARS.map((bar) => (
                <span key={bar} data-on={view.score === bar || undefined}>
                  {text.levels[bar - 1]}
                </span>
              ))}
            </div>
          </div>

          <ul id={hintsId} className="mxac-password-strength-hints">
            {HINTS.map((hint) => (
              <li
                key={hint}
                className="mxac-password-strength-hint"
                data-met={view.checks[hint] || undefined}
              >
                <svg className="mxac-password-strength-mark" viewBox="0 0 20 20" aria-hidden="true">
                  <circle cx="10" cy="10" r="8" />
                  <circle cx="10" cy="10" r="8" />
                  <path d="m6.4 10.3 2.5 2.5 4.8-5.2" />
                </svg>
                <span>
                  {text[hint].replace("{n}", String(shortest))}
                  <span className="mxac-password-strength-sr">
                    , {report.checks[hint] ? text.met : text.unmet}
                  </span>
                </span>
              </li>
            ))}
          </ul>

          <span className="mxac-password-strength-sr" role="status">
            {level ? `${text.result}: ${level}` : ""}
          </span>
        </div>
      </div>
    </EffectRoot>
  );
}
