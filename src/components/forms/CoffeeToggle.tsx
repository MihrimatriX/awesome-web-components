"use client";

import { type CSSProperties, useEffect, useId, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { coffeeToggleStyles } from "./CoffeeToggleStyles";

export interface CoffeeToggleProps extends Omit<BaseProps, "defaultChecked"> {
  /** Whether the cup is full. Makes the component controlled. */
  checked?: boolean;
  /** Whether the cup is full at first. @default false */
  defaultChecked?: boolean;
  /** Called with the new state when someone flips the switch. */
  onCheckedChange?: (checked: boolean) => void;
  /** Accessible name of the switch. @default "Coffee" */
  label?: string;
  /** Caption while on. Pass `""` for none. @default "Freshly brewed" */
  onLabel?: string;
  /** Caption while off. Pass `""` for none. @default "Time for a refill" */
  offLabel?: string;
  /** Tray colour while on. @default "#b24a26" */
  onColor?: string;
  /** Tray colour while off. @default "#9c8b7c" */
  offColor?: string;
  /** Colour of the cup and the saucer. @default "#fffaf1" */
  cupColor?: string;
  /** Caption and focus ring. @default "#4a2410" */
  textColor?: string;
  /** Table behind the switch; any CSS background. */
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

/** One arm of the cream spiral: a band that is thin at both ends, on a 100 × 100 grid. */
function spiralArm(start: number, turns: number, width: number): string {
  const STEPS = 44;
  const outer: string[] = [];
  const inner: string[] = [];
  for (let step = 0; step <= STEPS; step += 1) {
    const t = step / STEPS;
    const angle = start + turns * Math.PI * 2 * t;
    const radius = 3 + 40 * t ** 0.85;
    const half = width * Math.sin(Math.PI * t) ** 0.7 * (0.35 + 0.65 * t);
    const at = (r: number) =>
      `${(50 + Math.cos(angle) * r).toFixed(1)} ${(50 + Math.sin(angle) * r).toFixed(1)}`;
    outer.push(at(radius + half));
    inner.unshift(at(radius - half));
  }
  return `M${outer.join("L")}L${inner.join("L")}Z`;
}

const CREMA = [
  { d: spiralArm(0.4, 1.25, 4.6), fill: "#c98d52", opacity: 0.85 },
  { d: spiralArm(2.5, 1.15, 3.4), fill: "#efcf9f", opacity: 0.9 },
  { d: spiralArm(4.5, 1.3, 2.3), fill: "#a5662f", opacity: 0.75 },
];

/** Bubbles along the rim: angle in degrees, distance from the centre, radius. */
const BUBBLES = [
  [12, 43, 1.7],
  [21, 45, 1],
  [98, 44, 1.3],
  [150, 42.5, 2],
  [159, 45, 1.1],
  [226, 44, 1.5],
  [301, 43, 1.9],
  [310, 45.2, 0.9],
] as const;

const STEAM = [
  { d: "M20 92C4 70 36 56 20 34S26 8 20 2", left: -0.95, seconds: 4.2, phase: 0.12 },
  { d: "M20 92C38 72 4 54 20 32S12 10 20 2", left: 0.05, seconds: 5, phase: 0.46 },
  { d: "M20 92C6 74 34 58 20 38S28 12 20 2", left: 0.95, seconds: 4.6, phase: 0.78 },
];

/** Beans on the tray: left and top in em, rotation, scale. */
const BEANS = [
  [1.55, 1.5, -28, 1],
  [3.05, 2.75, 38, 0.86],
  [1.7, 3.95, 74, 0.94],
] as const;

/** A switch whose knob is a cup on its saucer: it slides across, fills with coffee and steams. */
export function CoffeeToggle({
  checked,
  defaultChecked = false,
  onCheckedChange,
  label = "Coffee",
  onLabel = "Freshly brewed",
  offLabel = "Time for a refill",
  onColor = "#b24a26",
  offColor = "#9c8b7c",
  cupColor = "#fffaf1",
  textColor = "#4a2410",
  background = "radial-gradient(110% 100% at 25% 0%, #f1d9b6, #d9b183 55%, #b98a5c)",
  name,
  disabled,
  autoPlay = false,
  paused,
  respectReducedMotion,
  ...rest
}: CoffeeToggleProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const stageRef = useRef<HTMLDivElement>(null);
  const beanId = `mxac-coffee-toggle-bean-${useId().replace(/[^\w-]/g, "")}`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [inner, setInner] = useState(defaultChecked);
  const [touched, setTouched] = useState(false);
  const on = checked ?? inner;

  // The coffee sloshes when the cup moves, not on the first paint.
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
    everyMs: 3200,
    firstMs: 450,
  });
  const stopDemo = () => setTouched(true);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={320}
      label="Coffee switch"
      defaultRole="group"
      styles={coffeeToggleStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-coffee-toggle-on": onColor,
        "--mxac-coffee-toggle-off": offColor,
        "--mxac-coffee-toggle-cup": cupColor,
        "--mxac-coffee-toggle-text": textColor,
        "--mxac-coffee-toggle-background": background,
      }}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: it only notices that someone is here */}
      <div
        className="mxac-coffee-toggle"
        ref={stageRef}
        data-on={on}
        data-turn={turn.name}
        data-disabled={disabled || undefined}
        data-caption={Boolean(onLabel || offLabel)}
        onPointerEnter={stopDemo}
        onPointerDown={stopDemo}
        onFocus={stopDemo}
      >
        <span className="mxac-coffee-toggle-pill">
          <input
            ref={inputRef}
            className="mxac-coffee-toggle-input"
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
          <span className="mxac-coffee-toggle-tray" aria-hidden="true">
            <span className="mxac-coffee-toggle-stain" />
            {BEANS.map(([left, top, angle, scale], index) => (
              <svg
                className="mxac-coffee-toggle-bean"
                key={angle}
                viewBox="0 0 40 56"
                aria-hidden="true"
                focusable="false"
                style={
                  {
                    left: `${left}em`,
                    top: `${top}em`,
                    "--mxac-coffee-toggle-angle": `${angle}deg`,
                    "--mxac-coffee-toggle-scale": scale,
                    "--mxac-coffee-toggle-order": index,
                  } as CSSProperties
                }
              >
                <defs>
                  <radialGradient id={`${beanId}-${index}`} cx="35%" cy="28%" r="80%">
                    <stop offset="0" stopColor="#8a5433" />
                    <stop offset="0.55" stopColor="#55301c" />
                    <stop offset="1" stopColor="#2c160c" />
                  </radialGradient>
                </defs>
                <ellipse cx="20" cy="28" rx="18" ry="26" fill={`url(#${beanId}-${index})`} />
                <path
                  d="M21 3C10 16 31 34 19 53"
                  fill="none"
                  stroke="#1c0d06"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                />
                <path
                  d="M24 5C14 18 34 34 22.5 52"
                  fill="none"
                  stroke="#a66f48"
                  strokeWidth="1.1"
                  strokeLinecap="round"
                />
              </svg>
            ))}
          </span>
          <span className="mxac-coffee-toggle-knob" aria-hidden="true">
            <span className="mxac-coffee-toggle-saucer" />
            <span className="mxac-coffee-toggle-spin">
              <span className="mxac-coffee-toggle-spoon" />
              <span className="mxac-coffee-toggle-handle" />
            </span>
            <span className="mxac-coffee-toggle-cup">
              <span className="mxac-coffee-toggle-bowl">
                <span className="mxac-coffee-toggle-slosh">
                  <span className="mxac-coffee-toggle-coffee">
                    <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
                      <circle
                        cx="50"
                        cy="50"
                        r="45"
                        fill="none"
                        stroke="#c48a4e"
                        strokeWidth="5"
                        opacity="0.8"
                      />
                      {CREMA.map((arm) => (
                        <path key={arm.fill} d={arm.d} fill={arm.fill} opacity={arm.opacity} />
                      ))}
                      {BUBBLES.map(([angle, distance, radius]) => (
                        <circle
                          key={angle}
                          cx={50 + distance}
                          cy="50"
                          r={radius}
                          fill="#e9bf85"
                          stroke="#7a4522"
                          strokeWidth="0.5"
                          transform={`rotate(${angle} 50 50)`}
                        />
                      ))}
                    </svg>
                  </span>
                </span>
              </span>
            </span>
            <span className="mxac-coffee-toggle-steam">
              {STEAM.map(({ d, left, seconds, phase }) => (
                <span
                  className="mxac-coffee-toggle-wisp"
                  key={d}
                  style={{
                    left: `${left}em`,
                    animationDuration: `${seconds}s`,
                    animationDelay: `${(-seconds * phase).toFixed(2)}s`,
                  }}
                >
                  <svg viewBox="0 0 40 94" aria-hidden="true" focusable="false">
                    <path d={d} fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
                  </svg>
                </span>
              ))}
            </span>
          </span>
        </span>
        {onLabel || offLabel ? (
          <span className="mxac-coffee-toggle-caption" aria-hidden="true">
            <span data-for="off">{offLabel}</span>
            <span data-for="on">{onLabel}</span>
          </span>
        ) : null}
      </div>
    </EffectRoot>
  );
}
