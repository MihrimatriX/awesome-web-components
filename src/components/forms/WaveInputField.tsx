"use client";

import { type CSSProperties, useEffect, useId, useRef, useState } from "react";
import { useLatest, useVisibleLoop } from "../core/hooks";
import { clamp } from "../core/utils";
import type { WaveInputFieldItem } from "./WaveInput";

/** Points along the line, and the width and height of its drawing. */
const POINTS = 72;
const WIDTH = 720;
const HEIGHT = 60;
const MIDDLE = HEIGHT / 2;
const REST_PATH = `M0 ${MIDDLE}H${WIDTH}`;

/** A string held at both ends. Waves run along it, bounce back and die down. */
function createString() {
  const y = new Float32Array(POINTS + 1);
  const speed = new Float32Array(POINTS + 1);
  return {
    pluck(at: number, height: number) {
      const centre = clamp(at, 0.03, 0.97) * POINTS;
      for (let i = 1; i < POINTS; i++) {
        const away = (i - centre) / 2.1;
        y[i] = clamp((y[i] ?? 0) + height * Math.exp(-away * away), -MIDDLE + 3, MIDDLE - 3);
      }
    },
    /** Moves on by one frame; false once it is as good as still. */
    step(): boolean {
      for (let round = 0; round < 2; round++) {
        for (let i = 1; i < POINTS; i++) {
          const pull = ((y[i - 1] ?? 0) + (y[i + 1] ?? 0)) / 2 - (y[i] ?? 0);
          speed[i] = ((speed[i] ?? 0) + pull * 0.62) * 0.982;
        }
        for (let i = 1; i < POINTS; i++) y[i] = (y[i] ?? 0) + (speed[i] ?? 0);
      }
      let most = 0;
      for (let i = 1; i < POINTS; i++) {
        most = Math.max(most, Math.abs(y[i] ?? 0), Math.abs(speed[i] ?? 0) * 2);
      }
      if (most > 0.25) return true;
      y.fill(0);
      speed.fill(0);
      return false;
    },
    path(): string {
      const gap = WIDTH / POINTS;
      let d = `M0 ${MIDDLE}`;
      for (let i = 1; i < POINTS; i++) {
        const here = MIDDLE + (y[i] ?? 0);
        const next = MIDDLE + (y[i + 1] ?? 0);
        d += `Q${i * gap} ${here.toFixed(1)} ${(i + 0.5) * gap} ${((here + next) / 2).toFixed(1)}`;
      }
      return `${d}L${WIDTH} ${MIDDLE}`;
    },
  };
}

export interface WaveInputFieldProps {
  field: WaveInputFieldItem;
  text: string;
  colors: readonly [string, string];
  stopped: boolean;
  /** What the automatic demo pretends; the input itself stays as it is. */
  demo?: { text: string; active: boolean; error: boolean };
  onText: (text: string) => void;
}

export function WaveInputField({
  field,
  text,
  colors,
  stopped,
  demo,
  onText,
}: WaveInputFieldProps) {
  const id = useId();
  const gradient = `mxac-wave-input-${id.replace(/[^\w-]/g, "")}`;
  const rowRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lineRefs = useRef<Array<SVGPathElement | null>>([]);
  const [string] = useState(createString);
  const [moving, setMoving] = useState(false);
  const [focused, setFocused] = useState(false);
  /** What the browser rejects, and the text it was about: another text from outside clears it. */
  const [rejected, setRejected] = useState({ text: "", message: "" });
  const problem = rejected.text === text ? rejected.message : "";
  /** Where the field was pressed, so the line swings from there. */
  const pressed = useRef<number | null>(null);

  const active = demo ? demo.active : focused;
  const shownText = demo ? demo.text : text;
  const message = demo ? (demo.error ? field.invalidText : "") : field.error || problem;

  useVisibleLoop(
    rowRef,
    () => {
      const going = string.step();
      const path = going ? string.path() : REST_PATH;
      for (const line of lineRefs.current) line?.setAttribute("d", path);
      if (!going) setMoving(false);
    },
    { moving: moving && !stopped },
  );

  const pluck = useLatest((at: number, height: number) => {
    if (stopped) return;
    string.pluck(at, height);
    setMoving(true);
  });

  useEffect(() => {
    if (!active) return;
    const at = pressed.current ?? 0.04;
    pressed.current = null;
    rowRef.current?.style.setProperty("--mxac-wave-input-at", `${(at * 100).toFixed(1)}%`);
    pluck.current(at, 24);
  }, [active, pluck]);

  const length = shownText.length;
  const lastLength = useRef(length);
  useEffect(() => {
    const change = length - lastLength.current;
    lastLength.current = length;
    const input = inputRef.current;
    if (!change || !active || !input) return;
    // About half an em per character: close enough to where the caret is.
    const perLine = input.clientWidth / (Number.parseFloat(getComputedStyle(input).fontSize) / 2);
    pluck.current(length / Math.max(1, perLine), change > 0 ? 8 : -6);
  }, [length, active, pluck]);

  const wrong = Boolean(message);
  useEffect(() => {
    if (!wrong) return;
    for (const at of [0.2, 0.5, 0.8]) pluck.current(at, at === 0.5 ? -15 : 15);
  }, [wrong, pluck]);

  const check = (input: HTMLInputElement) =>
    setRejected({
      text: input.value,
      message: input.validity.valid ? "" : field.invalidText || input.validationMessage,
    });

  const letters = Array.from(field.label);
  const last = Math.max(1, letters.length - 1);

  return (
    <div
      className="mxac-wave-input-field"
      data-active={active || undefined}
      data-lifted={active || shownText !== "" || undefined}
      data-error={wrong || undefined}
    >
      <div ref={rowRef} className="mxac-wave-input-row">
        <input
          ref={inputRef}
          id={id}
          className="mxac-wave-input-input"
          type={field.type ?? "text"}
          name={field.name}
          value={text}
          required={field.required}
          autoComplete={field.autoComplete ?? "off"}
          placeholder={demo ? undefined : field.example}
          aria-invalid={(!demo && wrong) || undefined}
          aria-describedby={`${id}-message`}
          onPointerDown={(event) => {
            if (focused) return;
            const box = event.currentTarget.getBoundingClientRect();
            pressed.current = (event.clientX - box.left) / Math.max(1, box.width);
          }}
          onFocus={() => setFocused(true)}
          onBlur={(event) => {
            setFocused(false);
            // An empty field is not scolded before the form is sent.
            if (event.currentTarget.value || problem) check(event.currentTarget);
          }}
          onInvalid={(event) => {
            // The message stands under the line, so the browser's bubble would say it twice.
            // Without the bubble the first wrong field has to be focused by hand.
            event.preventDefault();
            const input = event.currentTarget;
            const first = input.form?.querySelector(":is(input, select, textarea):invalid");
            if (!first || first === input) input.focus();
            check(input);
          }}
          onChange={(event) => {
            onText(event.target.value);
            if (problem) check(event.target);
          }}
        />
        <label htmlFor={id} className="mxac-wave-input-label">
          <span className="mxac-wave-input-sr">{field.label}</span>
          <span className="mxac-wave-input-letters" aria-hidden="true">
            {letters.map((letter, index) => (
              <span
                key={index}
                className="mxac-wave-input-letter"
                style={{ "--mxac-wave-input-p": (index / last).toFixed(3) } as CSSProperties}
              >
                {letter}
              </span>
            ))}
          </span>
        </label>
        {demo ? (
          <span className="mxac-wave-input-ghost" aria-hidden="true">
            {demo.text}
            {demo.active ? <span className="mxac-wave-input-caret" /> : null}
          </span>
        ) : null}
        {[0, 1].map((layer) => (
          <svg
            key={layer}
            className="mxac-wave-input-line"
            data-lit={layer === 1 || undefined}
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {layer === 1 ? (
              <defs>
                <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1="0" x2={WIDTH}>
                  <stop offset="0" stopColor={colors[0]} />
                  <stop offset="1" stopColor={colors[1]} />
                </linearGradient>
              </defs>
            ) : null}
            <path
              ref={(node) => {
                lineRefs.current[layer] = node;
              }}
              d={REST_PATH}
              stroke={layer === 1 ? `url(#${gradient})` : undefined}
            />
          </svg>
        ))}
      </div>
      <div
        id={`${id}-message`}
        className="mxac-wave-input-message"
        aria-live="polite"
        aria-hidden={demo ? true : undefined}
      >
        {message}
      </div>
    </div>
  );
}
