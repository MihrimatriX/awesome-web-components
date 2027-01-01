"use client";

import { type CSSProperties, useEffect, useId, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import type { BaseProps, SpeedProps } from "../core/types";
import { toInt, toNumber } from "../core/utils";

export type WavyRingsVariant = "cone" | "spindle" | "hourglass";

export interface WavyRingsProps extends BaseProps, SpeedProps {
  /** Outline of the tower. @default "cone" */
  variant?: WavyRingsVariant;
  /** Number of rings (6–28). @default 16 */
  rings?: number;
  /** Height of the wave; 0 stacks the rings evenly (0–1.5). @default 1 */
  wave?: number;
  /** Colours from the lowest to the highest ring, blended in between (1 to 6). @default ["#4a2be0", "#ff3d81", "#ffc93c"] */
  colors?: readonly string[];
  /** Show the ball that rides on top of the wave. @default true */
  ball?: boolean;
  /** Any CSS background for the box. @default a warm cream gradient */
  background?: string;
}

const DEFAULT_COLORS = ["#4a2be0", "#ff3d81", "#ffc93c"] as const;

/** Heights and radii are in em; the SVG of a ring uses ten units for one. */
const UNIT = 10;
const TOWER = 11.2;
const WIDEST = 8.8;
/** One breath, and how far apart the lowest and the highest ring are in it. */
const BREATH = 4.6;
const PHASES = 1.15;

/** Radius of the ring at height `t` (0 bottom, 1 top), as a part of the widest one. */
const PROFILES: Record<WavyRingsVariant, (t: number) => number> = {
  cone: (t) => 1 - 0.86 * t ** 0.92,
  spindle: (t) => 0.1 + 0.66 * Math.sin(Math.PI * t) ** 1.25,
  hourglass: (t) => 0.2 + 0.7 * Math.abs(2 * t - 1) ** 1.25,
};

/*
 * The rings lie in parallel planes and are seen from above, so drawing them from the lowest
 * to the highest is all the depth sorting needed. Each one is a still picture that only
 * moves and scales; the beads on it turn inside a flattened box.
 */
const styles = {
  id: "wavy-rings",
  css: `
.mxac-root .mxac-wavy-rings {
  position: absolute;
  inset: 0;
  overflow: hidden;
  isolation: isolate;
  font-size: clamp(5px, min(4.9cqw, 4.5cqh), 64px);
  background: var(--mxac-wavy-rings-background,
    radial-gradient(circle at 50% 42%, rgba(255, 255, 255, 0.85), rgba(255, 255, 255, 0) 58%),
    linear-gradient(165deg, #fff8ec 0%, #ffead2 50%, #ffd3c4 100%));
}
.mxac-root .mxac-wavy-rings-tower {
  position: absolute;
  left: 50%;
  top: calc(50% + var(--mxac-wavy-rings-drop) * 1em);
  width: 0;
  height: 0;
}
.mxac-root .mxac-wavy-rings-shadow {
  position: absolute;
  left: -13em;
  top: -5em;
  width: 26em;
  height: 11em;
  background: radial-gradient(closest-side, rgba(74, 34, 110, 0.5), rgba(74, 34, 110, 0.24) 45%, rgba(74, 34, 110, 0.07) 74%, transparent);
  transform: scale(var(--mxac-wavy-rings-foot));
}
.mxac-root .mxac-wavy-rings-ripple {
  position: absolute;
  left: -20em;
  top: -8.8em;
  width: 40em;
  height: 17.6em;
  border: 0.16em solid color-mix(in srgb, var(--mxac-wavy-rings-accent) 42%, transparent);
  border-radius: 50%;
  animation: mxac-wavy-rings-ripple ${BREATH * 2}s linear infinite;
  animation-delay: var(--mxac-wavy-rings-delay);
  will-change: transform, opacity;
}
.mxac-root .mxac-wavy-rings-ring {
  position: absolute;
  left: 0;
  top: calc(var(--mxac-wavy-rings-y) * -1em);
  width: 0;
  height: 0;
  animation: mxac-wavy-rings-breathe ${BREATH}s cubic-bezier(0.45, 0.02, 0.55, 0.98) infinite alternate;
  animation-duration: ${BREATH / 2}s;
  animation-delay: var(--mxac-wavy-rings-delay);
  will-change: transform;
}
.mxac-root .mxac-wavy-rings-body {
  position: absolute;
  display: block;
  max-width: none;
  overflow: visible;
  fill: none;
}
.mxac-root .mxac-wavy-rings-plane {
  position: absolute;
  left: calc(var(--mxac-wavy-rings-r) * -1em);
  top: calc(var(--mxac-wavy-rings-r) * -1em);
  width: calc(var(--mxac-wavy-rings-r) * 2em);
  height: calc(var(--mxac-wavy-rings-r) * 2em);
  transform: scaleY(var(--mxac-wavy-rings-tilt));
}
.mxac-root .mxac-wavy-rings-beads {
  position: absolute;
  left: 0;
  top: 0;
  display: block;
  width: 100%;
  height: 100%;
  max-width: none;
  overflow: visible;
  fill: none;
  animation: mxac-wavy-rings-turn 38s linear infinite;
  will-change: transform;
}
.mxac-root .mxac-wavy-rings-ball {
  position: absolute;
  left: -0.85em;
  top: -2.35em;
  width: 1.7em;
  height: 1.7em;
  border-radius: 50%;
  background:
    radial-gradient(circle at 34% 26%, #fff 0 6%, rgba(255, 255, 255, 0) 30%),
    radial-gradient(circle at 38% 32%,
      color-mix(in srgb, var(--mxac-wavy-rings-accent), #fff 45%) 0%,
      var(--mxac-wavy-rings-accent) 48%,
      color-mix(in srgb, var(--mxac-wavy-rings-accent), #3d0a1e 48%) 100%);
  animation: mxac-wavy-rings-bounce ${BREATH / 2}s cubic-bezier(0.45, 0.02, 0.55, 0.98) infinite alternate;
  animation-delay: var(--mxac-wavy-rings-delay);
  will-change: transform;
}
@keyframes mxac-wavy-rings-breathe {
  from { transform: translateY(calc(var(--mxac-wavy-rings-wave) * 1.05em)) scale(calc(1 + 0.07 * var(--mxac-wavy-rings-wave))); }
  to { transform: translateY(calc(var(--mxac-wavy-rings-wave) * -1.05em)) scale(calc(1 - 0.07 * var(--mxac-wavy-rings-wave))); }
}
@keyframes mxac-wavy-rings-bounce {
  from { transform: translateY(calc(var(--mxac-wavy-rings-wave) * 1.05em)); }
  to { transform: translateY(calc(var(--mxac-wavy-rings-wave) * -1.5em)); }
}
/* Starts hidden under the lowest ring. */
@keyframes mxac-wavy-rings-ripple {
  from { transform: scale(calc(0.4 * var(--mxac-wavy-rings-foot))); opacity: 0.9; }
  to { transform: scale(1); opacity: 0; }
}
@keyframes mxac-wavy-rings-turn {
  to { transform: rotate(360deg); }
}
`,
};

/** Colour at `t` (0–1) along the list, blended by the browser so every CSS colour works. */
function colorAt(colors: readonly string[], t: number): string {
  const position = t * (colors.length - 1);
  const index = Math.min(Math.floor(position), Math.max(0, colors.length - 2));
  const from = colors[index] ?? DEFAULT_COLORS[0];
  const to = colors[index + 1];
  if (!to) return from;
  return `color-mix(in oklab, ${to} ${Math.round((position - index) * 100)}%, ${from})`;
}

/** A tower of flat enamel rings that breathe one after another, so a wave climbs through it. */
export function WavyRings({
  variant = "cone",
  rings = 16,
  wave = 1,
  colors = DEFAULT_COLORS,
  ball = true,
  background,
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: WavyRingsProps) {
  const speedValue = toNumber(speed, 1, 0, 6);
  const stopped = useMotionPaused(paused, respectReducedMotion) || speedValue === 0;
  const count = toInt(rings, 16, 6, 28);
  const palette = (colors.length > 0 ? colors : DEFAULT_COLORS).slice(0, 6);
  const profile = PROFILES[variant] ?? PROFILES.cone;
  const towerRef = useRef<HTMLDivElement>(null);
  const sheenId = `mxac-wavy-rings-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  // The playback rate changes the pace without moving anything; a new duration would jump.
  // biome-ignore lint/correctness/useExhaustiveDependencies: new rings start at the normal rate
  useEffect(() => {
    if (speedValue === 0) return;
    for (const animation of towerRef.current?.getAnimations({ subtree: true }) ?? []) {
      animation.playbackRate = speedValue;
    }
  }, [speedValue, count, ball]);

  const band = Math.min(0.78, 11.5 / count);
  const stack = Array.from({ length: count }, (_, index) => {
    const t = index / (count - 1);
    return {
      t,
      radius: WIDEST * profile(t),
      // Seen from above: the lower a ring lies, the more open it looks.
      tilt: 0.44 - 0.17 * t,
      delay: `${(-(1.9 - t * PHASES) * BREATH).toFixed(3)}s`,
    };
  });
  const thickness = Math.min(0.42, 5.6 / count);
  const foot = (stack[0]?.radius ?? WIDEST) * 0.44;
  const topDelay = stack[count - 1]?.delay;

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label="A tower of rings with a wave travelling through it"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-wavy-rings-wave": toNumber(wave, 1, 0, 1.5),
        "--mxac-wavy-rings-background": background,
        "--mxac-wavy-rings-drop": ((TOWER - foot) / 2 + (ball ? 1.1 : 0)).toFixed(2),
        "--mxac-wavy-rings-foot": (0.35 + 0.65 * profile(0)).toFixed(3),
        "--mxac-wavy-rings-accent": palette[0],
      }}
    >
      <div className="mxac-wavy-rings" aria-hidden="true">
        {/* A ring added later would start its animation late and break the wave. */}
        <div ref={towerRef} className="mxac-wavy-rings-tower" key={`${count}-${ball}`}>
          {[0, 1].map((ripple) => (
            <div
              className="mxac-wavy-rings-ripple"
              key={`ripple-${ripple}`}
              style={
                {
                  "--mxac-wavy-rings-delay": `${-(0.9 + ripple) * BREATH}s`,
                } as CSSProperties
              }
            />
          ))}
          <div className="mxac-wavy-rings-shadow" />
          {stack.map(({ t, radius, tilt, delay }, index) => (
            <div
              className="mxac-wavy-rings-ring"
              key={index}
              style={
                {
                  "--mxac-wavy-rings-y": (t * TOWER).toFixed(3),
                  "--mxac-wavy-rings-r": radius.toFixed(3),
                  "--mxac-wavy-rings-tilt": tilt.toFixed(3),
                  "--mxac-wavy-rings-delay": delay,
                } as CSSProperties
              }
            >
              <RingBody
                radius={radius * UNIT}
                tilt={tilt}
                band={band * UNIT}
                thickness={thickness * UNIT}
                color={colorAt(palette, t)}
                sheen={`${sheenId}-${index}`}
              />
              <div className="mxac-wavy-rings-plane">
                <Beads radius={radius * UNIT} band={band * UNIT} />
              </div>
            </div>
          ))}
          {ball ? (
            <div
              className="mxac-wavy-rings-ring"
              style={
                {
                  "--mxac-wavy-rings-y": TOWER,
                  "--mxac-wavy-rings-delay": topDelay,
                  animationName: "none",
                } as CSSProperties
              }
            >
              <div className="mxac-wavy-rings-ball" />
            </div>
          ) : null}
        </div>
      </div>
    </EffectRoot>
  );
}

interface RingBodyProps {
  radius: number;
  tilt: number;
  band: number;
  thickness: number;
  color: string;
  sheen: string;
}

/** The ring with its thickness: the same flat ring drawn a few times, each a little higher. */
function RingBody({ radius, tilt, band, thickness, color, sheen }: RingBodyProps) {
  const reach = radius + band;
  const width = (reach * 2) / UNIT;
  const height = (reach * 2 * tilt) / UNIT;
  const flat = `scale(1 ${tilt})`;
  const dark = `color-mix(in oklab, ${color} 68%, #5c0f5e)`;

  return (
    <svg
      className="mxac-wavy-rings-body"
      aria-hidden="true"
      viewBox={`${-reach} ${-reach * tilt} ${reach * 2} ${reach * 2 * tilt}`}
      style={{
        left: `${-width / 2}em`,
        top: `${-height / 2}em`,
        width: `${width}em`,
        height: `${height}em`,
      }}
    >
      <defs>
        <linearGradient
          id={sheen}
          gradientUnits="userSpaceOnUse"
          x1={-radius}
          y1={-radius}
          x2={radius}
          y2={radius}
        >
          <stop offset="0" stopColor="#fff" stopOpacity="0.1" />
          <stop offset="0.22" stopColor="#fff" stopOpacity="0.5" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.8" stopColor="#3a0a5c" stopOpacity="0.22" />
          <stop offset="1" stopColor="#3a0a5c" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {[1, 0.66, 0.33].map((level) => (
        <g transform={`translate(0 ${thickness * level}) ${flat}`} key={level}>
          <circle r={radius} strokeWidth={band} style={{ stroke: dark }} />
        </g>
      ))}
      <g transform={flat}>
        <circle r={radius} strokeWidth={band} style={{ stroke: color }} />
        <circle r={radius} strokeWidth={band} stroke={`url(#${sheen})`} />
        <circle r={radius + band * 0.46} strokeWidth={band * 0.09} stroke="#fff" opacity="0.45" />
      </g>
    </svg>
  );
}

/** Round studs along the ring, which make its turning visible. */
function Beads({ radius, band }: { radius: number; band: number }) {
  const length = Math.PI * 2 * radius;
  const studs = Math.max(6, Math.round(length / (band * 1.5)));
  const box = `${-radius} ${-radius} ${radius * 2} ${radius * 2}`;
  return (
    <svg className="mxac-wavy-rings-beads" aria-hidden="true" viewBox={box}>
      <circle
        r={radius}
        stroke="#fff"
        strokeWidth={band * 0.4}
        strokeLinecap="round"
        strokeDasharray={`0 ${length / studs}`}
        opacity="0.82"
      />
    </svg>
  );
}
