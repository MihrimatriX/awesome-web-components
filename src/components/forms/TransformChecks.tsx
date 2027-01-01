"use client";

import { type CSSProperties, useEffect, useId, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useLatest, useMotionPaused } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { transformChecksStyles } from "./TransformChecksStyles";

/** What the square turns into when its choice is picked. */
export type TransformChecksMark = "check" | "cross" | "dash";

export interface TransformChecksChoice {
  /** Value reported by `onValueChange` and sent with a form. Falls back to `label`. */
  value?: string;
  label: string;
  /** @default "check" */
  mark?: TransformChecksMark;
  disabled?: boolean;
}

export interface TransformChecksProps extends Omit<BaseProps, "defaultValue"> {
  /** The question above or beside the choices. */
  question?: string;
  /** Small text under the question. Pass an empty string to leave it out. */
  note?: string;
  /** The answers, from top to bottom. */
  choices?: readonly TransformChecksChoice[];
  /** Checkboxes instead of radio buttons. @default false */
  multiple?: boolean;
  /** The picked values when you control them. With radio buttons the list holds at most one. */
  value?: readonly string[];
  /** Values picked at first. */
  defaultValue?: readonly string[];
  /** Called with the picked values, in the order of `choices`. */
  onValueChange?: (value: string[]) => void;
  /** Name of the inputs, for the form around the component. */
  name?: string;
  /** Backdrop colour. @default "#2137d8" */
  background?: string;
  /** Colour of the text and of the empty squares. @default "#ffffff" */
  color?: string;
  /** Colours of the three marks. */
  markColors?: Partial<Record<TransformChecksMark, string>>;
  /** Pick the answers one after the other until someone uses them. @default false */
  autoPlay?: boolean;
}

const DEFAULT_MARK_COLORS: Record<TransformChecksMark, string> = {
  check: "#c8ff4d",
  cross: "#ffab9e",
  dash: "#9fe3ff",
};

const ONE_ANSWER = {
  question: "Coming to the rooftop dinner?",
  note: "Friday at eight, rain or shine.",
  choices: [
    { label: "Yes, save me a seat" },
    { label: "Yes, and a friend" },
    { label: "Ask me tomorrow", mark: "dash" },
    { label: "No, not this time", mark: "cross" },
  ] satisfies TransformChecksChoice[],
};

const MANY_ANSWERS = {
  question: "How do you like your pizza?",
  note: "Pick as many as you want.",
  choices: [
    { label: "Extra basil" },
    { label: "Smoked cheese" },
    { label: "Black olives" },
    { label: "No pineapple", mark: "cross" },
  ] satisfies TransformChecksChoice[],
};

const choiceValue = (choice: TransformChecksChoice) => choice.value ?? choice.label;

/** The answers the demo shows at one of its steps. */
function demoPicks(values: readonly string[], multiple: boolean, step: number): readonly string[] {
  const count = values.length;
  if (!count) return [];
  if (!multiple) return values.slice(step % count, (step % count) + 1);
  // Fills up from the top, then empties from the top.
  const at = (step + 2) % (count * 2);
  return at <= count ? values.slice(0, at) : values.slice(at - count);
}

/** A question whose answer boxes are made of four loose edges: pick one and its square folds up into a tick, a cross or a dash. */
export function TransformChecks({
  multiple = false,
  question = (multiple ? MANY_ANSWERS : ONE_ANSWER).question,
  note = (multiple ? MANY_ANSWERS : ONE_ANSWER).note,
  choices = (multiple ? MANY_ANSWERS : ONE_ANSWER).choices,
  value,
  defaultValue = [],
  onValueChange,
  name,
  background = "#2137d8",
  color = "#ffffff",
  markColors,
  autoPlay = false,
  paused,
  respectReducedMotion,
  ...rest
}: TransformChecksProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const id = useId();
  const stageRef = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState<readonly string[]>(defaultValue);
  const [used, setUsed] = useState(false);
  const [step, setStep] = useState(0);

  const demo = autoPlay && !used && value === undefined;
  useDemoTimer(stageRef, () => setStep((current) => current + 1), {
    playing: demo && !stopped,
    everyMs: multiple ? 950 : 1500,
    firstMs: 900,
  });

  const values = choices.map(choiceValue);
  const picked = value ?? own;
  const free = values.filter((_, index) => !choices[index]?.disabled);
  const shown = demo ? demoPicks(free, multiple, step) : picked;
  const colors = { ...DEFAULT_MARK_COLORS, ...markColors };

  // A reset of the form around it brings back the first picks, in the state as well as on screen.
  const reset = useLatest(() => {
    setUsed(true);
    setOwn([...defaultValue]);
  });
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onReset = (event: Event) => {
      if (event.defaultPrevented || !(event.target as Element).contains(stageRef.current)) return;
      // The browser changes the inputs after the event; this has the last word.
      timer = setTimeout(() => reset.current());
    };
    document.addEventListener("reset", onReset);
    return () => {
      document.removeEventListener("reset", onReset);
      clearTimeout(timer);
    };
  }, [reset]);

  const pick = (changed: string, on: boolean) => {
    const next = multiple
      ? values.filter((entry) => (entry === changed ? on : picked.includes(entry)))
      : [changed];
    setUsed(true);
    setOwn(next);
    onValueChange?.(next);
  };

  // The demo is only a picture: the first touch puts back what is really picked.
  const takeOver = () => setUsed(true);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label="Question with animated answer boxes"
      defaultRole="group"
      styles={transformChecksStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-transform-checks-bg": background,
        "--mxac-transform-checks-color": color,
        "--mxac-transform-checks-check": colors.check,
        "--mxac-transform-checks-cross": colors.cross,
        "--mxac-transform-checks-dash": colors.dash,
      }}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: it only notices that someone is here */}
      <div
        ref={stageRef}
        className="mxac-transform-checks"
        onPointerEnter={takeOver}
        onPointerDown={takeOver}
        onFocus={takeOver}
      >
        {/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: both roles it can have take these */}
        <div
          className="mxac-transform-checks-sheet"
          role={multiple ? "group" : "radiogroup"}
          aria-labelledby={`${id}-question`}
          aria-describedby={note ? `${id}-note` : undefined}
        >
          <div className="mxac-transform-checks-head">
            <div id={`${id}-question`} className="mxac-transform-checks-question">
              {question}
            </div>
            {note ? (
              <div id={`${id}-note`} className="mxac-transform-checks-note">
                {note}
              </div>
            ) : null}
          </div>
          <div className="mxac-transform-checks-list">
            {choices.map((choice, index) => (
              <label
                key={`${index}-${values[index]}`}
                className="mxac-transform-checks-row"
                data-mark={choice.mark ?? "check"}
                style={{ "--mxac-transform-checks-i": index } as CSSProperties}
              >
                <input
                  className="mxac-transform-checks-input"
                  type={multiple ? "checkbox" : "radio"}
                  // While the demo plays, its picks must not be sent with a form.
                  name={demo ? `${id}-demo` : (name ?? id)}
                  value={values[index]}
                  checked={shown.includes(values[index] ?? "")}
                  disabled={choice.disabled}
                  onChange={(event) => pick(values[index] ?? "", event.target.checked)}
                />
                <span className="mxac-transform-checks-tint" aria-hidden="true" />
                <svg className="mxac-transform-checks-box" viewBox="0 0 32 32" aria-hidden="true">
                  <g>
                    <path d="M27 5H5" />
                    <path d="M27 27V5" />
                    <path d="M27 27H5" />
                    <path d="M5 5V27" />
                  </g>
                </svg>
                <span className="mxac-transform-checks-text">{choice.label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </EffectRoot>
  );
}
