"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import type { BaseProps, SpeedProps } from "../core/types";
import { seededRandom, toNumber } from "../core/utils";

export interface HaloSpinnerProps extends BaseProps, SpeedProps {
  /** Colours of the halo, spread round the ring (1 to 6). @default ["#19d3ff", "#5a5cff", "#ff2fa8"] */
  colors?: readonly string[];
  /** Pale or dark wall. @default "light" */
  theme?: "light" | "dark";
  /** How much colour the halo throws on the tile and the wall (0–1). @default 0.8 */
  spill?: number;
  /** Show the raised blocks around the tile. @default true */
  blocks?: boolean;
  /**
   * Announced to screen readers; say what is loading. Pass `role="status"` too when the
   * spinner appears while the page is in use. @default "Loading"
   */
  label?: string;
}

const DEFAULT_COLORS = ["#19d3ff", "#5a5cff", "#ff2fa8"] as const;

interface Block {
  x: number;
  y: number;
  size: number;
  /** How far it stands out of the wall: 1 is normal. */
  high: number;
  /** Seconds the block lags behind the pulse that leaves the tile. */
  lag: number;
  /** How far the pulse pushes it in, weaker with distance; the outer blocks stand still. */
  push: number;
}

const PULSE = 5;
/** From one block to the next, and the joint between them: the tile fills three by three exactly. */
const CELL = 3.6;
const JOINT = 1;

/** Cells of the wall that some box shape can show: five rows in a wide box, a narrow strip in a tall one. */
const onWall = (column: number, row: number) =>
  Math.abs(row) <= 2 ||
  (Math.abs(row) === 3 && Math.abs(column) <= 6) ||
  (Math.abs(row) <= 7 && Math.abs(column) <= 3);

const BLOCKS: readonly Block[] = (() => {
  const random = seededRandom(23);
  const taken = new Set<string>();
  const isFree = (column: number, row: number) =>
    onWall(column, row) &&
    !(Math.abs(column) <= 1 && Math.abs(row) <= 1) &&
    !taken.has(`${column}|${row}`);
  const blocks: Block[] = [];
  for (let row = -7; row <= 7; row += 1) {
    for (let column = -10; column <= 10; column += 1) {
      const wantsBig = random() < 0.3;
      const high = 0.75 + random() * 0.6;
      if (!isFree(column, row)) continue;
      const big =
        wantsBig &&
        isFree(column + 1, row) &&
        isFree(column, row + 1) &&
        isFree(column + 1, row + 1);
      const span = big ? 2 : 1;
      for (let i = 0; i < span; i += 1)
        for (let k = 0; k < span; k += 1) taken.add(`${column + i}|${row + k}`);
      const x = (column + (span - 1) / 2) * CELL;
      const y = (row + (span - 1) / 2) * CELL;
      const distance = Math.hypot(x, y);
      blocks.push({
        x,
        y,
        size: span * CELL - JOINT,
        high,
        lag: distance * 0.085,
        push: (big ? 0.1 : 0.17) * Math.max(0, 1 - distance / 17),
      });
    }
  }
  return blocks;
})();

/*
 * Soft UI: everything is the colour of the wall and only light and shadow separate it. The
 * colour comes from one conic gradient, used three times: sharp in the ring, soft on the
 * tile, and wide and faint on the wall. They are painted once and only turn.
 */
const styles = {
  id: "halo-spinner",
  css: `
.mxac-root .mxac-halo-spinner {
  --mxac-halo-spinner-wall: #cdd6e4;
  --mxac-halo-spinner-lit: #eef3fa;
  --mxac-halo-spinner-shade: #a9b6cb;
  --mxac-halo-spinner-high: rgba(255, 255, 255, 0.85);
  --mxac-halo-spinner-low: rgba(96, 116, 150, 0.42);
  --mxac-halo-spinner-dome: #ffffff;
  position: absolute;
  inset: 0;
  overflow: hidden;
  isolation: isolate;
  font-size: clamp(5px, min(4.6cqw, 5.7cqh), 46px);
  background:
    radial-gradient(ellipse 90% 90% at 30% 15%, var(--mxac-halo-spinner-lit), transparent 75%),
    var(--mxac-halo-spinner-wall);
}
.mxac-root .mxac-halo-spinner[data-theme="dark"] {
  --mxac-halo-spinner-wall: #20242d;
  --mxac-halo-spinner-lit: #2e343f;
  --mxac-halo-spinner-shade: #14171d;
  --mxac-halo-spinner-high: rgba(150, 170, 210, 0.23);
  --mxac-halo-spinner-low: rgba(0, 0, 0, 0.62);
  --mxac-halo-spinner-dome: #333945;
}
.mxac-root .mxac-halo-spinner-stage {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 0;
  height: 0;
}
.mxac-root .mxac-halo-spinner-block {
  position: absolute;
  border-radius: var(--mxac-halo-spinner-round);
  background: linear-gradient(145deg,
    color-mix(in srgb, var(--mxac-halo-spinner-lit) 88%, var(--mxac-halo-spinner-wall)),
    color-mix(in srgb, var(--mxac-halo-spinner-wall) 84%, var(--mxac-halo-spinner-shade)));
  box-shadow:
    inset 0.06em 0.06em 0.1em var(--mxac-halo-spinner-high),
    calc(-0.2em * var(--mxac-halo-spinner-up)) calc(-0.2em * var(--mxac-halo-spinner-up)) 0.45em var(--mxac-halo-spinner-high),
    calc(0.3em * var(--mxac-halo-spinner-up)) calc(0.34em * var(--mxac-halo-spinner-up)) calc(0.7em * var(--mxac-halo-spinner-up)) var(--mxac-halo-spinner-low);
}
.mxac-root .mxac-halo-spinner-block[data-live="true"] {
  animation: mxac-halo-spinner-press ${PULSE}s ease-in-out infinite;
  animation-delay: var(--mxac-halo-spinner-delay);
}
/* One turning picture per depth. The colours run clockwise behind the head. */
.mxac-root .mxac-halo-spinner-light {
  position: absolute;
  border-radius: 50%;
  background: conic-gradient(var(--mxac-halo-spinner-air));
  animation: mxac-halo-spinner-turn 3.2s linear infinite;
  animation-delay: -0.7s;
  will-change: transform;
}
.mxac-root .mxac-halo-spinner-light[data-on="wall"] {
  left: -17em;
  top: -17em;
  width: 34em;
  height: 34em;
  opacity: calc(0.62 * var(--mxac-halo-spinner-spill));
  mix-blend-mode: multiply;
  -webkit-mask-image: radial-gradient(closest-side, #000 26%, rgba(0, 0, 0, 0.5) 44%, rgba(0, 0, 0, 0.16) 68%, transparent);
  mask-image: radial-gradient(closest-side, #000 26%, rgba(0, 0, 0, 0.5) 44%, rgba(0, 0, 0, 0.16) 68%, transparent);
}
.mxac-root .mxac-halo-spinner[data-theme="dark"] .mxac-halo-spinner-light[data-on="wall"] {
  mix-blend-mode: screen;
  opacity: calc(0.42 * var(--mxac-halo-spinner-spill));
}
.mxac-root .mxac-halo-spinner-tile {
  position: absolute;
  left: -4.9em;
  top: -4.9em;
  width: 9.8em;
  height: 9.8em;
  overflow: hidden;
  border-radius: 2.3em;
  background: linear-gradient(145deg, var(--mxac-halo-spinner-lit), var(--mxac-halo-spinner-wall) 90%);
}
.mxac-root .mxac-halo-spinner-cast {
  position: absolute;
  left: -4.9em;
  top: -4.9em;
  width: 9.8em;
  height: 9.8em;
  border-radius: 2.3em;
  box-shadow:
    -0.5em -0.5em 1.2em var(--mxac-halo-spinner-high),
    0.3em 0.35em 0.5em var(--mxac-halo-spinner-low),
    1em 1.15em 2.2em var(--mxac-halo-spinner-low);
}
.mxac-root .mxac-halo-spinner-light[data-on="tile"] {
  left: -0.7em;
  top: -0.7em;
  width: 11.2em;
  height: 11.2em;
  opacity: var(--mxac-halo-spinner-spill);
  -webkit-mask-image: radial-gradient(closest-side, #000 60%, rgba(0, 0, 0, 0.62) 66%, rgba(0, 0, 0, 0.26) 76%, rgba(0, 0, 0, 0.07) 88%, transparent);
  mask-image: radial-gradient(closest-side, #000 60%, rgba(0, 0, 0, 0.62) 66%, rgba(0, 0, 0, 0.26) 76%, rgba(0, 0, 0, 0.07) 88%, transparent);
}
/* The bevelled edge lies over the colour, as a real edge would. */
.mxac-root .mxac-halo-spinner-edge {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow:
    inset 0.12em 0.12em 0.16em var(--mxac-halo-spinner-high),
    inset 0.5em 0.5em 0.9em var(--mxac-halo-spinner-high),
    inset -0.28em -0.32em 0.6em var(--mxac-halo-spinner-low);
}
.mxac-root .mxac-halo-spinner-rim {
  position: absolute;
  inset: 1.28em;
  border-radius: 50%;
  background: linear-gradient(145deg, var(--mxac-halo-spinner-shade), var(--mxac-halo-spinner-lit) 70%);
  box-shadow: 0 0 0.3em rgba(255, 255, 255, 0.35);
}
.mxac-root .mxac-halo-spinner-light[data-on="ring"] {
  inset: 1.44em;
  background: conic-gradient(var(--mxac-halo-spinner-stops));
}
/* Rounds the flat gradient into a tube: lit from the upper left, darker where it turns away. */
.mxac-root .mxac-halo-spinner-tube {
  position: absolute;
  inset: 1.44em;
  border-radius: 50%;
  background: radial-gradient(closest-side,
    rgba(20, 16, 70, 0.42) 57%, rgba(255, 255, 255, 0.06) 66%, rgba(255, 255, 255, 0.5) 79%,
    rgba(255, 255, 255, 0.14) 88%, rgba(20, 16, 70, 0.26) 100%);
  box-shadow:
    inset 0.22em 0.26em 0.4em rgba(20, 16, 70, 0.34),
    inset -0.16em -0.18em 0.3em rgba(255, 255, 255, 0.5);
}
.mxac-root .mxac-halo-spinner-dome {
  position: absolute;
  inset: 2.98em;
  border-radius: 50%;
  background: radial-gradient(circle at 34% 28%,
    color-mix(in srgb, var(--mxac-halo-spinner-dome), #fff 40%) 0%,
    var(--mxac-halo-spinner-dome) 40%,
    color-mix(in srgb, var(--mxac-halo-spinner-dome) 62%, var(--mxac-halo-spinner-wall)) 100%);
  box-shadow:
    0 0 0.24em rgba(255, 255, 255, 0.5),
    0.2em 0.3em 0.6em rgba(20, 16, 70, 0.42),
    inset -0.14em -0.18em 0.4em rgba(70, 90, 140, 0.2);
}
/* The ring shines back on the foot of the dome. */
.mxac-root .mxac-halo-spinner-light[data-on="dome"] {
  inset: 2.98em;
  opacity: calc(0.55 * var(--mxac-halo-spinner-spill));
  -webkit-mask-image: radial-gradient(closest-side, transparent 52%, rgba(0, 0, 0, 0.3) 76%, #000 100%);
  mask-image: radial-gradient(closest-side, transparent 52%, rgba(0, 0, 0, 0.3) 76%, #000 100%);
}
@keyframes mxac-halo-spinner-turn {
  0% { transform: rotate(0deg); animation-timing-function: cubic-bezier(0.55, 0.1, 0.5, 0.9); }
  50% { transform: rotate(215deg); animation-timing-function: cubic-bezier(0.45, 0.25, 0.5, 0.75); }
  100% { transform: rotate(360deg); }
}
/* A soft push that leaves the tile and runs outwards from block to block. */
@keyframes mxac-halo-spinner-press {
  0%, 46%, 100% { transform: scale(1); }
  18% { transform: scale(calc(1 - var(--mxac-halo-spinner-push))); }
}
@container (aspect-ratio < 0.8) {
  .mxac-root .mxac-halo-spinner {
    font-size: clamp(5px, min(6.4cqw, 5.7cqh), 46px);
  }
}
`,
};

/** The ring itself: every colour in turn, then a white head that runs into the first one. */
function ringStops(colors: readonly string[]): string {
  const step = 330 / colors.length;
  return [
    ...colors.map((color, index) => `${color} ${Math.round(index * step)}deg`),
    `color-mix(in srgb, ${colors.at(-1)} 50%, #fff) 332deg`,
    "#fff 348deg",
    `${colors[0]} 360deg`,
  ].join(", ");
}

/** The light around it: the same colours without the head, closing softly into each other. */
function airStops(colors: readonly string[]): string {
  const step = 330 / colors.length;
  return [...colors, colors[0]]
    .map(
      (color, index) => `${color} ${index === colors.length ? 360 : Math.round(index * step)}deg`,
    )
    .join(", ");
}

/** A soft-UI tile with a glowing gradient ring turning inside, set in a pale wall of raised blocks. */
export function HaloSpinner({
  colors = DEFAULT_COLORS,
  theme = "light",
  spill = 0.8,
  blocks = true,
  label = "Loading",
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: HaloSpinnerProps) {
  const speedValue = toNumber(speed, 1, 0, 6);
  const stopped = useMotionPaused(paused, respectReducedMotion) || speedValue === 0;
  const halo = (colors.length > 0 ? colors : DEFAULT_COLORS).slice(0, 6);
  const stageRef = useRef<HTMLDivElement>(null);

  // The playback rate changes the pace without moving anything; a new duration would jump.
  // biome-ignore lint/correctness/useExhaustiveDependencies: new blocks start at the normal rate
  useEffect(() => {
    if (speedValue === 0) return;
    for (const animation of stageRef.current?.getAnimations({ subtree: true }) ?? []) {
      animation.playbackRate = speedValue;
    }
  }, [speedValue, blocks]);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={320}
      label={label}
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-halo-spinner-stops": ringStops(halo),
        "--mxac-halo-spinner-air": airStops(halo),
        "--mxac-halo-spinner-spill": toNumber(spill, 0.8, 0, 1),
      }}
    >
      <div
        className="mxac-halo-spinner"
        data-theme={theme === "dark" ? "dark" : "light"}
        aria-hidden="true"
      >
        <div ref={stageRef} className="mxac-halo-spinner-stage">
          {blocks
            ? BLOCKS.map(({ x, y, size, high, lag, push }, index) => (
                <div
                  className="mxac-halo-spinner-block"
                  key={index}
                  data-live={push > 0}
                  style={
                    {
                      left: `${(x - size / 2).toFixed(2)}em`,
                      top: `${(y - size / 2).toFixed(2)}em`,
                      width: `${size.toFixed(2)}em`,
                      height: `${size.toFixed(2)}em`,
                      "--mxac-halo-spinner-round": size > CELL ? "1.3em" : "0.72em",
                      "--mxac-halo-spinner-up": high.toFixed(2),
                      "--mxac-halo-spinner-push": push.toFixed(3),
                      "--mxac-halo-spinner-delay": `${(lag - PULSE).toFixed(2)}s`,
                    } as CSSProperties
                  }
                />
              ))
            : null}
          <div className="mxac-halo-spinner-light" data-on="wall" />
          <div className="mxac-halo-spinner-cast" />
          <div className="mxac-halo-spinner-tile">
            <div className="mxac-halo-spinner-light" data-on="tile" />
            <div className="mxac-halo-spinner-edge" />
            <div className="mxac-halo-spinner-rim" />
            <div className="mxac-halo-spinner-light" data-on="ring" />
            <div className="mxac-halo-spinner-tube" />
            <div className="mxac-halo-spinner-dome" />
            <div className="mxac-halo-spinner-light" data-on="dome" />
          </div>
        </div>
      </div>
    </EffectRoot>
  );
}
