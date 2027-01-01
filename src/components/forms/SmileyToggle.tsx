"use client";

import { type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { smileyToggleStyles } from "./SmileyToggleStyles";

export interface SmileyToggleProps extends Omit<BaseProps, "defaultChecked"> {
  /** Whether the switch is on. Makes the component controlled. */
  checked?: boolean;
  /** Whether the switch is on at first. @default false */
  defaultChecked?: boolean;
  /** Called with the new state when someone flips the switch. */
  onCheckedChange?: (checked: boolean) => void;
  /** Accessible name of the switch. @default "Good mood" */
  label?: string;
  /** Caption while on. Pass `""` for none. @default "All smiles" */
  onLabel?: string;
  /** Caption while off. Pass `""` for none. @default "Not today" */
  offLabel?: string;
  /** Track colour while on. @default "#22c07a" */
  onColor?: string;
  /** Track colour while off. @default "#ff5d55" */
  offColor?: string;
  /** Colour of the face. @default "#ffd140" */
  faceColor?: string;
  /** Caption and focus ring. @default "#4b2b33" */
  textColor?: string;
  /** Surface behind the switch; any CSS background. */
  background?: string;
  /** Name of the checkbox in a surrounding form; it submits `"on"`. */
  name?: string;
  disabled?: boolean;
  /**
   * Flip the switch by itself until someone uses it. Works without `checked` only, and does
   * not call `onCheckedChange`. @default false
   */
  autoPlay?: boolean;
}

/** Light discs inside the track: left %, top %, size in em, opacity. */
const BOKEH = [
  [9, 22, 0.9, 0.2],
  [20, 62, 1.5, 0.13],
  [33, 16, 0.5, 0.26],
  [43, 70, 0.7, 0.2],
  [57, 20, 0.8, 0.16],
  [68, 60, 1.3, 0.14],
  [80, 18, 0.55, 0.26],
  [88, 66, 0.8, 0.18],
] as const;

/** A pill switch whose knob is a grumpy face that rolls over, blinks and lands grinning. */
export function SmileyToggle({
  checked,
  defaultChecked = false,
  onCheckedChange,
  label = "Good mood",
  onLabel = "All smiles",
  offLabel = "Not today",
  onColor = "#22c07a",
  offColor = "#ff5d55",
  faceColor = "#ffd140",
  textColor = "#4b2b33",
  background = "#fff7ee",
  name,
  disabled,
  autoPlay = false,
  paused,
  respectReducedMotion,
  ...rest
}: SmileyToggleProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const stageRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [inner, setInner] = useState(defaultChecked);
  const [touched, setTouched] = useState(false);
  const on = checked ?? inner;

  // The squash and the blink belong to a flip, not to the first paint.
  const [turn, setTurn] = useState({ on, name: "none" });
  if (turn.on !== on) setTurn({ on, name: on ? "on" : "off" });

  // The reset button of a surrounding form brings back the first state here as well.
  useEffect(() => {
    const form = inputRef.current?.form;
    if (!form) return undefined;
    const reset = () => setInner(defaultChecked);
    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  }, [defaultChecked]);

  useDemoTimer(stageRef, () => setInner((value) => !value), {
    playing: autoPlay && checked === undefined && !disabled && !touched && !stopped,
    everyMs: 2600,
    firstMs: 700,
  });

  const look = (isOn: boolean) => {
    const stage = stageRef.current;
    const pill = pillRef.current?.getBoundingClientRect();
    if (!stage || !pill) return;
    let x = 0;
    let y = 0;
    if (pointer.current) {
      // Where the face comes to rest, so a rolling face already looks the right way.
      const faceX = isOn ? pill.right - pill.height / 2 : pill.left + pill.height / 2;
      const dx = pointer.current.x - faceX;
      const dy = pointer.current.y - (pill.top + pill.height / 2);
      const reach = Math.max(Math.hypot(dx, dy), pill.height * 0.6, 1);
      x = dx / reach;
      y = dy / reach;
    }
    stage.toggleAttribute("data-mxac-smiley-toggle-look", pointer.current !== null);
    stage.style.setProperty("--mxac-smiley-toggle-x", x.toFixed(3));
    stage.style.setProperty("--mxac-smiley-toggle-y", y.toFixed(3));
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: only a flip moves the face
  useLayoutEffect(() => look(on), [on]);

  const follow = (event: PointerEvent) => {
    pointer.current = { x: event.clientX, y: event.clientY };
    look(on);
  };
  const lookAhead = () => {
    pointer.current = null;
    look(on);
  };
  const stopDemo = () => setTouched(true);

  const eye = (side: "left" | "right") => (
    <span className="mxac-smiley-toggle-eye" data-side={side}>
      <span className="mxac-smiley-toggle-blink">
        <span className="mxac-smiley-toggle-white">
          <span className="mxac-smiley-toggle-glance">
            <span className="mxac-smiley-toggle-pupil" />
          </span>
          <span className="mxac-smiley-toggle-lid" />
        </span>
      </span>
      <span className="mxac-smiley-toggle-brow" />
    </span>
  );

  return (
    <EffectRoot
      {...rest}
      defaultHeight={320}
      label="Smiley switch"
      defaultRole="group"
      styles={smileyToggleStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-smiley-toggle-on": onColor,
        "--mxac-smiley-toggle-off": offColor,
        "--mxac-smiley-toggle-face": faceColor,
        "--mxac-smiley-toggle-text": textColor,
        "--mxac-smiley-toggle-background": background,
      }}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the eyes follow the pointer, the checkbox does the work */}
      <div
        className="mxac-smiley-toggle mxac-follows-pointer"
        ref={stageRef}
        data-on={on}
        data-turn={turn.name}
        data-disabled={disabled || undefined}
        data-caption={Boolean(onLabel || offLabel)}
        onPointerEnter={stopDemo}
        onPointerMove={follow}
        onPointerLeave={lookAhead}
        onPointerDown={stopDemo}
        onFocus={stopDemo}
      >
        <span className="mxac-smiley-toggle-pill" ref={pillRef}>
          <input
            ref={inputRef}
            className="mxac-smiley-toggle-input"
            type="checkbox"
            role="switch"
            aria-label={label}
            aria-checked={on}
            name={name}
            checked={on}
            disabled={disabled}
            onChange={(event) => {
              setInner(event.target.checked);
              onCheckedChange?.(event.target.checked);
            }}
          />
          <span className="mxac-smiley-toggle-track" aria-hidden="true">
            <span className="mxac-smiley-toggle-bokeh">
              {BOKEH.map(([left, top, size, opacity]) => (
                <span
                  key={left}
                  style={{
                    left: `${left}%`,
                    top: `${top}%`,
                    width: `${size}em`,
                    height: `${size}em`,
                    opacity,
                  }}
                />
              ))}
            </span>
          </span>
          <span className="mxac-smiley-toggle-knob" aria-hidden="true">
            <span className="mxac-smiley-toggle-squash">
              <span className="mxac-smiley-toggle-ball" />
              <span className="mxac-smiley-toggle-roll">
                <span className="mxac-smiley-toggle-cheek" data-side="left" />
                <span className="mxac-smiley-toggle-cheek" data-side="right" />
                {eye("left")}
                {eye("right")}
                <svg
                  className="mxac-smiley-toggle-mouth"
                  viewBox="0 0 60 36"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path className="mxac-smiley-toggle-frown" d="M12 27 Q30 7 48 27" />
                  <g className="mxac-smiley-toggle-grin">
                    <path
                      d="M5 5 Q30 9 55 5 C56 23 44 34 30 34 S4 23 5 5Z"
                      fill="#5b1626"
                      stroke="#3a1a12"
                      strokeWidth="2.4"
                      strokeLinejoin="round"
                    />
                    <path d="M8.5 7.2 Q30 10.4 51.5 7.2 L50.5 13 Q30 16 9.5 13Z" fill="#fff" />
                    <path d="M16 28.4 Q30 17.5 44 28.4 Q38 32.8 30 32.8 T16 28.4Z" fill="#ff7c86" />
                  </g>
                </svg>
              </span>
              <span className="mxac-smiley-toggle-gloss" />
            </span>
          </span>
        </span>
        {onLabel || offLabel ? (
          <span className="mxac-smiley-toggle-caption" aria-hidden="true">
            <span data-for="off">{offLabel}</span>
            <span data-for="on">{onLabel}</span>
          </span>
        ) : null}
      </div>
    </EffectRoot>
  );
}
