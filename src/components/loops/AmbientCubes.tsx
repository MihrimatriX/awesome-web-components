"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import type { BaseProps, SpeedProps } from "../core/types";
import { toNumber } from "../core/utils";

export interface AmbientCubesProps extends BaseProps, SpeedProps {
  /** One cube per colour (1 to 5); the first one is the biggest. @default ["#17ff9b", "#a24bff", "#ff4338"] */
  colors?: readonly string[];
  /** Strength of the light on the floor (0–1). @default 1 */
  glow?: number;
  /** How far the cubes hover up and down; 0 keeps them low and level (0–2). @default 1 */
  lift?: number;
  /** Draw tile joints on the floor; they show up where light falls on them. @default true */
  tiles?: boolean;
  /** Colour of the room. @default "#07080c" */
  background?: string;
}

const DEFAULT_COLORS = ["#17ff9b", "#a24bff", "#ff4338"] as const;

/** Where a cube stands on the floor: x, depth (positive is nearer) and edge length, in em. */
type Spot = readonly [x: number, z: number, size: number];

/** Arrangements for 1 to 5 cubes, in a landscape and in an upright box. */
const WIDE: readonly (readonly Spot[])[] = [
  [[0, 1.8, 6]],
  [
    [-4.4, 0.4, 6],
    [5.2, -0.6, 4.4],
  ],
  [
    [-4.9, 0.2, 6],
    [2.6, -6, 3.9],
    [6.7, 2, 4.2],
  ],
  [
    [-5.9, 0.8, 5.6],
    [0.2, -6.4, 3.4],
    [7.6, -1.4, 4.2],
    [2.2, 4, 3.1],
  ],
  [
    [-1.4, 0.2, 5.2],
    [-8.6, -3.6, 3.5],
    [4.8, -5.4, 3.4],
    [8, 2.4, 3.9],
    [-6.6, 4.8, 3],
  ],
];
const TALL: readonly (readonly Spot[])[] = [
  [[0, 0, 6]],
  [
    [-1, 3.6, 5.2],
    [1.9, -7, 3.8],
  ],
  [
    [-1.9, 0.6, 5],
    [1.9, -9.6, 3.5],
    [2.2, 9, 3.6],
  ],
  [
    [-2, 1.4, 4.6],
    [-1, -11, 3.1],
    [3, -5.4, 3.2],
    [2.5, 9, 3.5],
  ],
  [
    [0.2, 0.4, 4.4],
    [-2.7, -8, 3],
    [2.4, -11.6, 2.9],
    [2.6, 7.6, 3.2],
    [-2.9, 9.6, 2.9],
  ],
];

const SIDES = [0, 1, 2, 3] as const;

/*
 * One 3D world seen from above. The floor is a single flat plane, so the pools of light on
 * it can add up with a blend mode; they turn and swell together with the cube over them.
 */
const styles = {
  id: "ambient-cubes",
  css: `
.mxac-root .mxac-ambient-cubes {
  --mxac-ambient-cubes-spread: 1;
  --mxac-ambient-cubes-depth: 1;
  position: absolute;
  inset: 0;
  overflow: hidden;
  isolation: isolate;
  font-size: clamp(5px, min(4.25cqw, 6.5cqh), 60px);
  perspective: 46em;
  perspective-origin: 50% 40%;
  background:
    radial-gradient(ellipse 75% 60% at 50% 58%, color-mix(in srgb, var(--mxac-ambient-cubes-bg), #7f8dbb 9%), transparent),
    var(--mxac-ambient-cubes-bg);
}
.mxac-root .mxac-ambient-cubes-world {
  position: absolute;
  left: 50%;
  top: 62%;
  width: 0;
  height: 0;
  transform-style: preserve-3d;
  transform: rotateX(-31deg);
}
.mxac-root .mxac-ambient-cubes-floor {
  position: absolute;
  left: -32em;
  top: -24em;
  width: 64em;
  height: 48em;
  transform: rotateX(90deg);
}
.mxac-root .mxac-ambient-cubes-floor[data-tiles="true"]::after {
  content: "";
  position: absolute;
  inset: 0;
  background:
    repeating-linear-gradient(90deg, var(--mxac-ambient-cubes-bg) 0 0.09em, transparent 0.09em 2.56em),
    repeating-linear-gradient(0deg, var(--mxac-ambient-cubes-bg) 0 0.09em, transparent 0.09em 2.56em);
  opacity: 0.8;
}
.mxac-root .mxac-ambient-cubes-place {
  --mxac-ambient-cubes-px: calc(var(--mxac-ambient-cubes-x) * var(--mxac-ambient-cubes-spread) * 1em);
  --mxac-ambient-cubes-pz: calc(var(--mxac-ambient-cubes-z) * var(--mxac-ambient-cubes-depth) * 1em);
  position: absolute;
  width: 0;
  height: 0;
}
.mxac-root .mxac-ambient-cubes-place[data-on="floor"] {
  left: calc(50% + var(--mxac-ambient-cubes-px));
  top: calc(50% + var(--mxac-ambient-cubes-pz));
  mix-blend-mode: screen;
}
.mxac-root .mxac-ambient-cubes-place[data-on="world"] {
  left: 0;
  top: 0;
  transform-style: preserve-3d;
  transform: translate3d(var(--mxac-ambient-cubes-px), 0, var(--mxac-ambient-cubes-pz));
}
/* From here on 1em is the edge of this cube. */
.mxac-root .mxac-ambient-cubes-pool,
.mxac-root .mxac-ambient-cubes-cube {
  position: absolute;
  width: 0;
  height: 0;
  font-size: calc(var(--mxac-ambient-cubes-size) * 1em);
}
.mxac-root .mxac-ambient-cubes-pool {
  left: 0;
  top: 0;
  opacity: var(--mxac-ambient-cubes-glow);
}
/* The light is a stack of shadows of one square: painted once, then only turned and scaled. */
.mxac-root .mxac-ambient-cubes-light {
  position: absolute;
  left: -0.47em;
  top: -0.47em;
  width: 0.94em;
  height: 0.94em;
  border-radius: 0.12em;
  background: var(--mxac-ambient-cubes-color);
  box-shadow:
    inset 0 0 0.3em 0.02em color-mix(in srgb, var(--mxac-ambient-cubes-color), #fff 18%),
    0 0 0.16em 0.07em color-mix(in srgb, var(--mxac-ambient-cubes-color), #fff 12%),
    0 0 0.42em 0.14em color-mix(in srgb, var(--mxac-ambient-cubes-color) 92%, transparent),
    0 0 0.95em 0.24em color-mix(in srgb, var(--mxac-ambient-cubes-color) 66%, transparent),
    0 0 2.1em 0.5em color-mix(in srgb, var(--mxac-ambient-cubes-color) 42%, transparent);
  animation:
    mxac-ambient-cubes-turn 26s linear infinite reverse,
    mxac-ambient-cubes-swell 7s ease-in-out infinite;
  animation-delay: var(--mxac-ambient-cubes-delay-turn), var(--mxac-ambient-cubes-delay-lift);
  will-change: transform, opacity;
}
.mxac-root .mxac-ambient-cubes-cube {
  transform-style: preserve-3d;
  animation: mxac-ambient-cubes-hover 7s ease-in-out infinite;
  animation-delay: var(--mxac-ambient-cubes-delay-lift);
}
.mxac-root .mxac-ambient-cubes-cube[data-mirror="true"] {
  animation-name: mxac-ambient-cubes-sink;
}
.mxac-root .mxac-ambient-cubes-body {
  position: absolute;
  width: 0;
  height: 0;
  transform-style: preserve-3d;
  animation: mxac-ambient-cubes-spin 26s linear infinite;
  animation-delay: var(--mxac-ambient-cubes-delay-turn);
}
.mxac-root .mxac-ambient-cubes-side,
.mxac-root .mxac-ambient-cubes-top {
  position: absolute;
  left: -0.5em;
  top: -1em;
  width: 1em;
  height: 1em;
  backface-visibility: hidden;
}
/* A hair wider than the cube, so no light from behind shows through the corners. */
.mxac-root .mxac-ambient-cubes-side {
  left: -0.502em;
  width: 1.004em;
  transform: rotateY(calc(var(--mxac-ambient-cubes-side) * 90deg)) translateZ(0.5em);
  background:
    linear-gradient(90deg, rgba(0, 0, 0, 0.3), transparent 14% 86%, rgba(0, 0, 0, 0.3)),
    linear-gradient(0deg,
      color-mix(in srgb, var(--mxac-ambient-cubes-color), #fff 42%) 0%,
      var(--mxac-ambient-cubes-color) 9%,
      color-mix(in srgb, var(--mxac-ambient-cubes-color) 74%, #08090d) 30%,
      color-mix(in srgb, var(--mxac-ambient-cubes-color) 34%, #0a0b10) 58%,
      color-mix(in srgb, var(--mxac-ambient-cubes-color) 9%, #0d0e13) 86%,
      #101116 100%);
  box-shadow: inset 0 0.012em 0 rgba(255, 255, 255, 0.16);
}
/* Extra light that climbs the sides while the cube hovers low. */
.mxac-root .mxac-ambient-cubes-side::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(0deg,
    color-mix(in srgb, var(--mxac-ambient-cubes-color), #fff 30%) 0%,
    color-mix(in srgb, var(--mxac-ambient-cubes-color) 65%, transparent) 30%,
    transparent 78%);
  animation: mxac-ambient-cubes-flare 7s ease-in-out infinite;
  animation-delay: var(--mxac-ambient-cubes-delay-lift);
}
.mxac-root .mxac-ambient-cubes-top {
  transform: translateY(-0.5em) rotateX(90deg);
  background:
    radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.05), transparent 70%),
    linear-gradient(135deg, #2b2d36, #15161b 62%);
  box-shadow:
    inset 0 0 0 0.012em rgba(255, 255, 255, 0.17),
    inset 0 0 0.16em color-mix(in srgb, var(--mxac-ambient-cubes-color) 26%, transparent);
}
/* The polished floor mirrors the lit feet of the cubes. */
.mxac-root .mxac-ambient-cubes-cube[data-mirror="true"] .mxac-ambient-cubes-side {
  top: 0;
  background: linear-gradient(180deg,
    color-mix(in srgb, var(--mxac-ambient-cubes-color) 62%, transparent) 0%,
    color-mix(in srgb, var(--mxac-ambient-cubes-color) 22%, transparent) 26%,
    transparent 62%);
  box-shadow: none;
}
.mxac-root .mxac-ambient-cubes-cube[data-mirror="true"] .mxac-ambient-cubes-side::after {
  display: none;
}
@keyframes mxac-ambient-cubes-spin {
  to { transform: rotateY(360deg); }
}
@keyframes mxac-ambient-cubes-turn {
  to { rotate: 360deg; }
}
@keyframes mxac-ambient-cubes-hover {
  0%, 100% { transform: translateY(-0.05em); }
  50% { transform: translateY(calc(-0.05em - 0.17em * var(--mxac-ambient-cubes-lift))); }
}
@keyframes mxac-ambient-cubes-sink {
  0%, 100% { transform: translateY(0.05em); }
  50% { transform: translateY(calc(0.05em + 0.17em * var(--mxac-ambient-cubes-lift))); }
}
@keyframes mxac-ambient-cubes-swell {
  0%, 100% { scale: 1; opacity: 1; }
  50% { scale: calc(1 + 0.16 * var(--mxac-ambient-cubes-lift)); opacity: calc(1 - 0.17 * var(--mxac-ambient-cubes-lift)); }
}
@keyframes mxac-ambient-cubes-flare {
  0%, 100% { opacity: 0.85; }
  50% { opacity: 0.1; }
}
/* A letterbox: the cubes move apart and into one row. */
@container (aspect-ratio > 2.1) {
  .mxac-root .mxac-ambient-cubes {
    --mxac-ambient-cubes-spread: 1.45;
    --mxac-ambient-cubes-depth: 0.8;
    font-size: clamp(5px, 7cqh, 60px);
  }
}
@container (aspect-ratio > 3) {
  .mxac-root .mxac-ambient-cubes {
    --mxac-ambient-cubes-spread: 2;
  }
}
@container (aspect-ratio < 0.9) {
  .mxac-root .mxac-ambient-cubes {
    font-size: clamp(5px, min(7.6cqw, 4.5cqh), 60px);
  }
  .mxac-root .mxac-ambient-cubes-world {
    top: 54%;
  }
  .mxac-root .mxac-ambient-cubes-place {
    --mxac-ambient-cubes-px: calc(var(--mxac-ambient-cubes-tx) * 1em);
    --mxac-ambient-cubes-pz: calc(var(--mxac-ambient-cubes-tz) * 1em);
  }
  .mxac-root .mxac-ambient-cubes-pool,
  .mxac-root .mxac-ambient-cubes-cube {
    font-size: calc(var(--mxac-ambient-cubes-tsize) * 1em);
  }
}
`,
};

/** Dark cubes with glowing flanks that turn slowly, hover and throw pools of coloured light on the floor. */
export function AmbientCubes({
  colors = DEFAULT_COLORS,
  glow = 1,
  lift = 1,
  tiles = true,
  background = "#07080c",
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: AmbientCubesProps) {
  const speedValue = toNumber(speed, 1, 0, 6);
  const stopped = useMotionPaused(paused, respectReducedMotion) || speedValue === 0;
  const worldRef = useRef<HTMLDivElement>(null);
  const shown = (colors.length > 0 ? colors : DEFAULT_COLORS).slice(0, WIDE.length);

  // The playback rate changes the pace without moving anything; a new duration would jump.
  // biome-ignore lint/correctness/useExhaustiveDependencies: new cubes start at the normal rate
  useEffect(() => {
    if (speedValue === 0) return;
    for (const animation of worldRef.current?.getAnimations({ subtree: true }) ?? []) {
      animation.playbackRate = speedValue;
    }
  }, [speedValue, shown.length]);

  const cubes = shown.map((color, index) => {
    const wide = WIDE[shown.length - 1]?.[index] ?? [0, 0, 4];
    const tall = TALL[shown.length - 1]?.[index] ?? [0, 0, 4];
    return {
      "--mxac-ambient-cubes-color": color,
      "--mxac-ambient-cubes-x": wide[0],
      "--mxac-ambient-cubes-z": wide[1],
      "--mxac-ambient-cubes-size": wide[2],
      "--mxac-ambient-cubes-tx": tall[0],
      "--mxac-ambient-cubes-tz": tall[1],
      "--mxac-ambient-cubes-tsize": tall[2],
      // Every cube starts at another angle and another height.
      "--mxac-ambient-cubes-delay-turn": `${-(2.3 + index * 4.1)}s`,
      "--mxac-ambient-cubes-delay-lift": `${-(0.9 + index * 2.6)}s`,
    } as CSSProperties;
  });

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label="Glowing cubes turning above a dark floor"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-ambient-cubes-bg": background,
        "--mxac-ambient-cubes-glow": toNumber(glow, 1, 0, 1),
        "--mxac-ambient-cubes-lift": toNumber(lift, 1, 0, 2),
      }}
    >
      <div className="mxac-ambient-cubes" aria-hidden="true">
        {/* A cube added later would start its animation late and lose its place in the rhythm. */}
        <div ref={worldRef} className="mxac-ambient-cubes-world" key={shown.length}>
          {cubes.map((vars, index) => (
            <div className="mxac-ambient-cubes-place" data-on="world" style={vars} key={index}>
              <div className="mxac-ambient-cubes-cube" data-mirror="true">
                <div className="mxac-ambient-cubes-body">{renderSides()}</div>
              </div>
            </div>
          ))}
          <div className="mxac-ambient-cubes-floor" data-tiles={Boolean(tiles)}>
            {cubes.map((vars, index) => (
              <div className="mxac-ambient-cubes-place" data-on="floor" style={vars} key={index}>
                <div className="mxac-ambient-cubes-pool">
                  <div className="mxac-ambient-cubes-light" />
                </div>
              </div>
            ))}
          </div>
          {cubes.map((vars, index) => (
            <div className="mxac-ambient-cubes-place" data-on="world" style={vars} key={index}>
              <div className="mxac-ambient-cubes-cube">
                <div className="mxac-ambient-cubes-body">
                  {renderSides()}
                  <div className="mxac-ambient-cubes-top" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </EffectRoot>
  );
}

function renderSides() {
  return SIDES.map((side) => (
    <div
      className="mxac-ambient-cubes-side"
      key={side}
      style={{ "--mxac-ambient-cubes-side": side } as CSSProperties}
    />
  ));
}
