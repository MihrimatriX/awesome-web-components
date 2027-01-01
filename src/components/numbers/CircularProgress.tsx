"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import { observeVisibility } from "../core/observe";
import type { BaseProps } from "../core/types";
import { TAU, toInt, toNumber } from "../core/utils";

export interface CircularProgressItem {
  /** Progress from 0 to 100. */
  value: number;
  /** Name under the ring, also read out by screen readers. */
  label?: string;
  /** Neon colour of the ring. Falls back to a built-in palette. */
  color?: string;
}

export interface CircularProgressProps extends BaseProps {
  /** One ring per entry. Changing a value animates from the old one. */
  items?: readonly CircularProgressItem[];
  /** Ring width in percent of its diameter (3–16). @default 8 */
  thickness?: number;
  /** Tick marks that make up the empty track; 0 draws a plain track (0–120). @default 60 */
  tickCount?: number;
  /** Seconds the rings take to fill (0.2–6). @default 1.6 */
  duration?: number;
  /** Sign after the number. @default "%" */
  unit?: string;
  /** Background behind the rings, any CSS background. @default a dark slate gradient */
  background?: string;
}

const DEFAULT_ITEMS: readonly CircularProgressItem[] = [
  { value: 85, label: "Design", color: "#2cf58c" },
  { value: 62, label: "Motion", color: "#23d3ff" },
  { value: 35, label: "Research", color: "#ff3f86" },
  { value: 78, label: "Testing", color: "#ffd02e" },
];
const PALETTE = ["#2cf58c", "#23d3ff", "#ff3f86", "#ffd02e", "#b57bff", "#ff8a3c"];

const styles = {
  id: "circular-progress",
  css: `
/* Registered numbers can be transitioned, so the gauge needs no script. They are not
   inherited: a frame then restyles the arc and the digits, nothing around them. */
@property --mxac-circular-progress-value {
  syntax: "<number>";
  inherits: false;
  initial-value: 0;
}

/* Whole numbers only: frames in between cause no new text and no layout. */
@property --mxac-circular-progress-count {
  syntax: "<integer>";
  inherits: false;
  initial-value: 0;
}

/* Registered so that descendants inherit finished values, not formulas to redo. */
@property --mxac-circular-progress-ring {
  syntax: "<length>";
  inherits: true;
  initial-value: 0px;
}

@property --mxac-circular-progress-width {
  syntax: "<length>";
  inherits: true;
  initial-value: 0px;
}

@property --mxac-circular-progress-tail {
  syntax: "<color>";
  inherits: true;
  initial-value: transparent;
}

@property --mxac-circular-progress-head {
  syntax: "<color>";
  inherits: true;
  initial-value: transparent;
}

.mxac-root .mxac-circular-progress {
  --mxac-circular-progress-cols: var(--mxac-circular-progress-row-cols);
  --mxac-circular-progress-rows: var(--mxac-circular-progress-row-rows);
  --mxac-circular-progress-cell: min(
    calc(95cqw / var(--mxac-circular-progress-cols)),
    calc(92cqh / var(--mxac-circular-progress-rows) * 0.84),
    290px
  );
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--mxac-circular-progress-background, radial-gradient(110% 100% at 50% 0%, #252b36, transparent 70%), linear-gradient(#171b22, #0c0e13));
  color: #f4f7fb;
  font-family: ui-rounded, "SF Pro Rounded", "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif;
}

/* Close to square or upright boxes: a grid fills them better than one thin row. */
@container (max-aspect-ratio: 3 / 2) {
  .mxac-root .mxac-circular-progress {
    --mxac-circular-progress-cols: var(--mxac-circular-progress-grid-cols);
    --mxac-circular-progress-rows: var(--mxac-circular-progress-grid-rows);
  }
}

.mxac-root .mxac-circular-progress-rings {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  row-gap: calc(var(--mxac-circular-progress-cell) * 0.06);
  width: calc(var(--mxac-circular-progress-cell) * var(--mxac-circular-progress-cols) + 1px);
}

.mxac-root .mxac-circular-progress-item {
  --mxac-circular-progress-ring: calc(var(--mxac-circular-progress-cell) * 0.84);
  --mxac-circular-progress-width: calc(var(--mxac-circular-progress-ring) * var(--mxac-circular-progress-thickness));
  --mxac-circular-progress-tail: color-mix(in srgb, var(--mxac-circular-progress-color) 52%, #0b0d12);
  --mxac-circular-progress-head: color-mix(in srgb, var(--mxac-circular-progress-color) 72%, #fff);
  position: relative;
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  width: var(--mxac-circular-progress-cell);
  font-size: calc(var(--mxac-circular-progress-ring) / 10);
  line-height: 1;
}

/* The three moving parts share one curve. The tip only turns, which the compositor does. */
.mxac-root :is(.mxac-circular-progress-arc, .mxac-circular-progress-tip, .mxac-circular-progress-count) {
  transition: 0s cubic-bezier(0.38, 0.25, 0.12, 1) var(--mxac-circular-progress-delay);
  transition-duration: var(--mxac-circular-progress-duration);
}

.mxac-root .mxac-circular-progress-arc {
  --mxac-circular-progress-value: var(--mxac-circular-progress-target);
  transition-property: --mxac-circular-progress-value;
}

.mxac-root .mxac-circular-progress-tip {
  transform: rotate(calc(var(--mxac-circular-progress-target) * 3.6deg));
  transition-property: transform;
}

.mxac-root .mxac-circular-progress-count {
  --mxac-circular-progress-count: var(--mxac-circular-progress-whole);
  transition-property: --mxac-circular-progress-count;
}

/* The first show counts up from zero. Transitions, not keyframes: a value that changes
   half way continues from where the ring is. */
@starting-style {
  .mxac-root .mxac-circular-progress-arc {
    --mxac-circular-progress-value: 0;
  }

  .mxac-root .mxac-circular-progress-tip {
    transform: rotate(0deg);
  }

  .mxac-root .mxac-circular-progress-count {
    --mxac-circular-progress-count: 0;
  }
}

.mxac-root[data-mxac-stopped="true"] :is(.mxac-circular-progress-arc, .mxac-circular-progress-tip, .mxac-circular-progress-count) {
  transition: none;
}

/* Rings further down the page wait at zero, so they fill up when they first come into view. */
@media screen {
  .mxac-root[data-mxac-offscreen]:not([data-mxac-stopped="true"]) .mxac-circular-progress:not([data-seen]) :is(.mxac-circular-progress-arc, .mxac-circular-progress-tip, .mxac-circular-progress-count) {
    --mxac-circular-progress-value: 0;
    --mxac-circular-progress-count: 0;
    transition: none;
  }

  .mxac-root[data-mxac-offscreen]:not([data-mxac-stopped="true"]) .mxac-circular-progress:not([data-seen]) .mxac-circular-progress-tip {
    transform: rotate(0deg);
  }
}

.mxac-root .mxac-circular-progress-dial {
  position: relative;
  width: var(--mxac-circular-progress-ring);
  height: var(--mxac-circular-progress-ring);
  border-radius: 50%;
}

/* Recessed face with a hint of the ring's own light. */
.mxac-root .mxac-circular-progress-dial::before {
  content: "";
  position: absolute;
  inset: calc(var(--mxac-circular-progress-width) + 0.5em);
  border-radius: 50%;
  background:
    radial-gradient(circle at 50% 115%, color-mix(in srgb, var(--mxac-circular-progress-color) 24%, transparent), transparent 60%),
    linear-gradient(160deg, #0d1015, #1b2029);
  box-shadow:
    inset 0 0.15em 0.45em rgb(0 0 0 / 0.65),
    0 0.05em 0.05em rgb(255 255 255 / 0.08);
}

.mxac-root .mxac-circular-progress-track {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  fill: none;
  stroke: #94a0b8;
  stroke-opacity: 0.3;
}

/* One mask for arc and glow, which needs no blur filter: the ring itself, plus a haze on both
   sides of it that also fades in after the start and out before the tip. */
.mxac-root .mxac-circular-progress-arc {
  --mxac-circular-progress-fade: min(5%, calc(var(--mxac-circular-progress-value) * 0.5%));
  --mxac-circular-progress-solid: radial-gradient(
    closest-side,
    transparent calc(100% - var(--mxac-circular-progress-width) - 0.6em - 0.5px),
    #000 calc(100% - var(--mxac-circular-progress-width) - 0.6em + 0.5px) calc(100% - 0.6em - 0.5px),
    transparent calc(100% - 0.6em + 0.5px)
  );
  --mxac-circular-progress-haze: radial-gradient(
    closest-side,
    transparent calc(100% - var(--mxac-circular-progress-width) - 1.2em),
    rgb(0 0 0 / 0.1) calc(100% - var(--mxac-circular-progress-width) - 0.9em),
    rgb(0 0 0 / 0.32) calc(100% - var(--mxac-circular-progress-width) - 0.6em),
    rgb(0 0 0 / 0.32) calc(100% - 0.6em),
    rgb(0 0 0 / 0.1) calc(100% - 0.3em),
    transparent 100%
  );
  --mxac-circular-progress-ends: conic-gradient(
    transparent,
    #000 var(--mxac-circular-progress-fade) calc(var(--mxac-circular-progress-value) * 1% - var(--mxac-circular-progress-fade)),
    transparent calc(var(--mxac-circular-progress-value) * 1%)
  );
  position: absolute;
  inset: -0.6em;
  -webkit-mask-image: var(--mxac-circular-progress-solid), var(--mxac-circular-progress-haze), var(--mxac-circular-progress-ends);
  mask-image: var(--mxac-circular-progress-solid), var(--mxac-circular-progress-haze), var(--mxac-circular-progress-ends);
  -webkit-mask-composite: source-over, source-in;
  mask-composite: add, intersect;
  /* The mask lets a hairline through along the very edge of its box, so nothing is painted there. */
  padding: 1px;
  background: conic-gradient(
    var(--mxac-circular-progress-tail) 0%,
    var(--mxac-circular-progress-color) calc(var(--mxac-circular-progress-value) * 0.72%),
    var(--mxac-circular-progress-head) calc(var(--mxac-circular-progress-value) * 1%),
    transparent calc(var(--mxac-circular-progress-value) * 1%)
  ) content-box;
}

/* Round ends: one dot stays at the top, the other rides the end of the arc. */
.mxac-root :is(.mxac-circular-progress-cap, .mxac-circular-progress-tip, .mxac-circular-progress-dot) {
  position: absolute;
  inset: 0;
}

.mxac-root :is(.mxac-circular-progress-cap, .mxac-circular-progress-dot) {
  transition: opacity 0.4s;
}

/* An empty ring shows no dot; it fades once the arc has nearly run back to the top. */
.mxac-root .mxac-circular-progress-item[aria-valuenow="0"] :is(.mxac-circular-progress-cap, .mxac-circular-progress-dot) {
  opacity: 0;
  transition-delay: calc(var(--mxac-circular-progress-duration) * 0.5 + var(--mxac-circular-progress-delay));
}

.mxac-root .mxac-circular-progress-cap::before,
.mxac-root .mxac-circular-progress-dot::before,
.mxac-root .mxac-circular-progress-dot::after {
  content: "";
  position: absolute;
  top: 0;
  left: calc(50% - var(--mxac-circular-progress-width) / 2);
  width: var(--mxac-circular-progress-width);
  height: var(--mxac-circular-progress-width);
  border-radius: 50%;
}

/* Only its left half, plus a pixel to hide the seam: the right one would cover the arc with a flat patch. */
.mxac-root .mxac-circular-progress-cap::before {
  background: var(--mxac-circular-progress-tail);
  clip-path: inset(0 calc(50% - 1px) 0 0);
}

.mxac-root .mxac-circular-progress-dot::after {
  background: radial-gradient(circle, #fff 0 24%, var(--mxac-circular-progress-head) 46%);
}

.mxac-root .mxac-circular-progress-dot::before {
  top: calc(var(--mxac-circular-progress-width) * -0.1 - 0.75em);
  left: calc(50% - var(--mxac-circular-progress-width) * 0.6 - 0.75em);
  width: calc(var(--mxac-circular-progress-width) * 1.2 + 1.5em);
  height: calc(var(--mxac-circular-progress-width) * 1.2 + 1.5em);
  background: radial-gradient(closest-side, color-mix(in srgb, var(--mxac-circular-progress-color) 85%, transparent) 20%, color-mix(in srgb, var(--mxac-circular-progress-color) 32%, transparent) 48%, transparent);
  animation: mxac-circular-progress-breathe 2.8s ease-in-out infinite alternate;
  animation-delay: var(--mxac-circular-progress-phase);
}

.mxac-root .mxac-circular-progress-number {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: baseline;
  justify-content: center;
  contain: strict;
  font-size: 2.7em;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.03em;
  line-height: calc(var(--mxac-circular-progress-ring) * 0.985);
}

.mxac-root .mxac-circular-progress-count {
  counter-reset: mxac-circular-progress var(--mxac-circular-progress-count);
}

.mxac-root .mxac-circular-progress-count::before {
  content: counter(mxac-circular-progress);
}

.mxac-root .mxac-circular-progress-unit {
  margin-left: 0.12em;
  color: var(--mxac-circular-progress-color);
  font-size: 0.48em;
  font-weight: 700;
  letter-spacing: 0;
}

.mxac-root .mxac-circular-progress-label {
  display: block;
  max-width: 100%;
  margin-top: 0.75em;
  overflow: hidden;
  color: #b4bdcc;
  font-size: clamp(11px, 1em, 19px);
  font-weight: 500;
  letter-spacing: 0.02em;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@keyframes mxac-circular-progress-breathe {
  from {
    opacity: 0.65;
    transform: scale(0.85);
  }

  to {
    opacity: 1;
    transform: scale(1.1);
  }
}
`,
};

/** The track's tick marks as one path in a 100 x 100 box. */
function trackPath(count: number, thickness: number): string {
  let path = "";
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * TAU;
    const x = Math.sin(angle);
    const y = -Math.cos(angle);
    const outer = 50 - thickness * 0.1;
    const inner = 50 - thickness * 0.9;
    path += `M${(50 + x * inner).toFixed(2)} ${(50 + y * inner).toFixed(2)}L${(50 + x * outer).toFixed(2)} ${(50 + y * outer).toFixed(2)}`;
  }
  return path;
}

/** Glowing progress rings on a tick-mark track that fill up while their numbers count along. */
export function CircularProgress({
  items = DEFAULT_ITEMS,
  thickness = 8,
  tickCount = 60,
  duration = 1.6,
  unit = "%",
  background,
  paused,
  respectReducedMotion,
  ...rest
}: CircularProgressProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const stageRef = useRef<HTMLDivElement>(null);

  // Set on the element itself: the rings count up once, not on every scroll back to them.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    return observeVisibility(stage, (visible) => {
      if (visible) stage.toggleAttribute("data-seen", true);
    });
  }, []);

  const width = toNumber(thickness, 8, 3, 16);
  const ticks = toInt(tickCount, 60, 0, 120);
  const count = Math.max(items.length, 1);
  const rowCols = count > 6 ? Math.ceil(count / 2) : count;
  const gridCols = Math.ceil(Math.sqrt(count));
  const path = ticks > 0 ? trackPath(ticks, width) : "";

  return (
    <EffectRoot
      {...rest}
      defaultHeight={320}
      label="Progress"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-circular-progress-background": background,
        "--mxac-circular-progress-duration": `${toNumber(duration, 1.6, 0.2, 6)}s`,
        "--mxac-circular-progress-thickness": width / 100,
        "--mxac-circular-progress-row-cols": rowCols,
        "--mxac-circular-progress-row-rows": Math.ceil(count / rowCols),
        "--mxac-circular-progress-grid-cols": gridCols,
        "--mxac-circular-progress-grid-rows": Math.ceil(count / gridCols),
      }}
    >
      <div ref={stageRef} className="mxac-circular-progress">
        <div className="mxac-circular-progress-rings">
          {items.map((item, index) => {
            const value = toNumber(item.value, 0, 0, 100);
            const style = {
              "--mxac-circular-progress-target": value,
              "--mxac-circular-progress-whole": Math.round(value),
              "--mxac-circular-progress-color": item.color ?? PALETTE[index % PALETTE.length],
              "--mxac-circular-progress-delay": `${Math.min(index * 0.07, 0.35)}s`,
              "--mxac-circular-progress-phase": `${index * -0.9 - 1.4}s`,
            } as CSSProperties;
            return (
              <div
                className="mxac-circular-progress-item"
                key={index}
                role="progressbar"
                aria-label={item.label || `Progress ${index + 1}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={value}
                aria-valuetext={`${Math.round(value)}${unit}`}
                style={style}
              >
                <div className="mxac-circular-progress-dial" aria-hidden="true">
                  <svg
                    className="mxac-circular-progress-track"
                    viewBox="0 0 100 100"
                    aria-hidden="true"
                  >
                    {path ? (
                      <path d={path} strokeWidth={Math.min(1.1, 110 / ticks)} />
                    ) : (
                      <circle
                        cx="50"
                        cy="50"
                        r={50 - width / 2}
                        strokeOpacity="0.16"
                        strokeWidth={width}
                      />
                    )}
                  </svg>
                  <div className="mxac-circular-progress-arc" />
                  <div className="mxac-circular-progress-cap" />
                  <div className="mxac-circular-progress-tip">
                    <div className="mxac-circular-progress-dot" />
                  </div>
                  <div className="mxac-circular-progress-number">
                    <span className="mxac-circular-progress-count" />
                    <span className="mxac-circular-progress-unit">{unit}</span>
                  </div>
                </div>
                {item.label ? (
                  <span className="mxac-circular-progress-label" aria-hidden="true">
                    {item.label}
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </EffectRoot>
  );
}
