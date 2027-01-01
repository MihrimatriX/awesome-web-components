"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import type { BaseProps, SpeedProps } from "../core/types";
import { toNumber } from "../core/utils";

export interface InfinityLoopProps extends BaseProps, SpeedProps {
  /** One light per colour (1 to 6), spread evenly over the loop. @default ["#16f2ff", "#3dff7a", "#ff2bd6"] */
  colors?: readonly string[];
  /** Length of the light tails in degrees of one ring (20–160). Shorter when many lights share the loop. @default 150 */
  tail?: number;
  /** Width of the light line; 1 is normal (0.4–2). @default 1 */
  thickness?: number;
  /** Show the dark glass tube the lights run through. @default true */
  track?: boolean;
  /** Any CSS background for the box. @default a dark blue-black gradient */
  background?: string;
}

const DEFAULT_COLORS = ["#16f2ff", "#3dff7a", "#ff2bd6"] as const;
const MAX_LIGHTS = 6;

/** Seconds one light needs for the whole figure at speed 1. */
const LAP = 6;

/*
 * A light leaves the touching point upwards, rounds one ring, comes back to the same point
 * with the same direction and goes on into the other ring. That handover has to be seamless,
 * so each ring is cut along its horizontal axis and each half shows the light only during
 * its own part of the lap. The windows open 18 degrees early: that is how far the glow of
 * the head reaches past the cut. Only transform and opacity move, never paint.
 */
const styles = {
  id: "infinity-loop",
  css: `
.mxac-root .mxac-infinity-loop {
  position: absolute;
  inset: 0;
  overflow: hidden;
  isolation: isolate;
  font-size: clamp(5px, min(4.15cqw, 7.3cqh), 64px);
  /* Whole pixels for 2.5em and its multiples: the cut halves would not line up otherwise. */
  font-size: round(down, clamp(5px, min(4.15cqw, 7.3cqh), 64px), 0.4px);
  background: var(--mxac-infinity-loop-background,
    radial-gradient(ellipse 70% 90% at 50% 46%, #141c2b 0%, #0a0e17 55%, #05070c 100%));
}
.mxac-root .mxac-infinity-loop-figure {
  position: absolute;
  left: calc(50% - 10em);
  top: calc(50% - 5em);
  left: round(50cqw - 10em, 1px);
  top: round(50cqh - 5em, 1px);
  width: 20em;
  height: 10em;
}
.mxac-root .mxac-infinity-loop-track {
  position: absolute;
  left: -2em;
  top: -2em;
  display: block;
  width: 24em;
  height: 14em;
  max-width: none;
  overflow: visible;
  fill: none;
}
.mxac-root .mxac-infinity-loop-ring {
  position: absolute;
  top: -2.5em;
  left: 7.5em;
  width: 15em;
  height: 15em;
  /* Light adds up where the rings touch, so a fading tail never dulls a passing head. */
  mix-blend-mode: screen;
}
.mxac-root .mxac-infinity-loop-ring[data-side="left"] {
  left: -2.5em;
  transform: scaleX(-1);
}
.mxac-root .mxac-infinity-loop-half {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: 50%;
  overflow: hidden;
}
.mxac-root .mxac-infinity-loop-half[data-half="lower"] {
  top: 50%;
}
.mxac-root .mxac-infinity-loop-light {
  position: absolute;
  left: 0;
  top: 0;
  width: 15em;
  height: 15em;
  animation: mxac-infinity-loop-upper ${LAP}s linear infinite;
  animation-delay: calc(-${LAP}s * var(--mxac-infinity-loop-phase));
  will-change: transform, opacity;
}
.mxac-root .mxac-infinity-loop-half[data-half="lower"] .mxac-infinity-loop-light {
  top: -7.5em;
  animation-name: mxac-infinity-loop-lower;
}
/*
 * Every moving layer is one element without children: an animated parent would make the
 * browser work out the gradients of everything inside it again on every frame. The masks
 * hold the shape (ring plus head), the backgrounds only the fade along the tail.
 */
.mxac-root .mxac-infinity-loop-light[data-layer="halo"] {
  --mxac-infinity-loop-w: calc(0.27em * var(--mxac-infinity-loop-thickness));
  background:
    radial-gradient(circle 1.7em at 2.5em 50%,
      var(--mxac-infinity-loop-color) 30%, transparent 100%),
    conic-gradient(from calc(270deg - var(--mxac-infinity-loop-tail)),
      transparent 0deg,
      color-mix(in srgb, var(--mxac-infinity-loop-color) 16%, transparent) calc(var(--mxac-infinity-loop-tail) * 0.25),
      color-mix(in srgb, var(--mxac-infinity-loop-color) 52%, transparent) calc(var(--mxac-infinity-loop-tail) * 0.58),
      color-mix(in srgb, var(--mxac-infinity-loop-color) 96%, transparent) calc(var(--mxac-infinity-loop-tail) * 0.9),
      color-mix(in srgb, var(--mxac-infinity-loop-color) 62%, transparent) var(--mxac-infinity-loop-tail),
      color-mix(in srgb, var(--mxac-infinity-loop-color) 20%, transparent) calc(var(--mxac-infinity-loop-tail) + 6deg),
      transparent calc(var(--mxac-infinity-loop-tail) + 14deg));
  -webkit-mask-image:
    radial-gradient(circle 1.7em at 2.5em 50%, #000 20%, rgba(0, 0, 0, 0.5) 42%, rgba(0, 0, 0, 0.14) 70%, transparent 100%),
    radial-gradient(circle closest-side,
      transparent 2.7em, rgba(0, 0, 0, 0.06) 3.3em, rgba(0, 0, 0, 0.2) 4em,
      rgba(0, 0, 0, 0.46) calc(4.66em - var(--mxac-infinity-loop-w)),
      rgba(0, 0, 0, 0.82) calc(5em - var(--mxac-infinity-loop-w)),
      rgba(0, 0, 0, 0.82) calc(5em + var(--mxac-infinity-loop-w)),
      rgba(0, 0, 0, 0.46) calc(5.34em + var(--mxac-infinity-loop-w)),
      rgba(0, 0, 0, 0.2) 6em, rgba(0, 0, 0, 0.06) 6.7em, transparent 7.3em);
  mask-image:
    radial-gradient(circle 1.7em at 2.5em 50%, #000 20%, rgba(0, 0, 0, 0.5) 42%, rgba(0, 0, 0, 0.14) 70%, transparent 100%),
    radial-gradient(circle closest-side,
      transparent 2.7em, rgba(0, 0, 0, 0.06) 3.3em, rgba(0, 0, 0, 0.2) 4em,
      rgba(0, 0, 0, 0.46) calc(4.66em - var(--mxac-infinity-loop-w)),
      rgba(0, 0, 0, 0.82) calc(5em - var(--mxac-infinity-loop-w)),
      rgba(0, 0, 0, 0.82) calc(5em + var(--mxac-infinity-loop-w)),
      rgba(0, 0, 0, 0.46) calc(5.34em + var(--mxac-infinity-loop-w)),
      rgba(0, 0, 0, 0.2) 6em, rgba(0, 0, 0, 0.06) 6.7em, transparent 7.3em);
}
/* The line itself: coloured at the end of the tail, white-hot towards the head. */
.mxac-root .mxac-infinity-loop-light[data-layer="line"] {
  --mxac-infinity-loop-w: calc(0.12em * var(--mxac-infinity-loop-thickness));
  --mxac-infinity-loop-head: calc(0.2em + 0.19em * var(--mxac-infinity-loop-thickness));
  background:
    radial-gradient(circle calc(var(--mxac-infinity-loop-head) * 0.96) at 2.5em 50%, #fff 98%, transparent),
    conic-gradient(from calc(270deg - var(--mxac-infinity-loop-tail)),
      transparent 0deg,
      color-mix(in srgb, var(--mxac-infinity-loop-color) 30%, transparent) calc(var(--mxac-infinity-loop-tail) * 0.25),
      color-mix(in srgb, var(--mxac-infinity-loop-color) 85%, #fff) calc(var(--mxac-infinity-loop-tail) * 0.55),
      color-mix(in srgb, var(--mxac-infinity-loop-color) 25%, #fff) calc(var(--mxac-infinity-loop-tail) * 0.85),
      #fff var(--mxac-infinity-loop-tail),
      transparent 0deg);
  -webkit-mask-image:
    radial-gradient(circle var(--mxac-infinity-loop-head) at 2.5em 50%, #000 82%, transparent 100%),
    radial-gradient(circle closest-side,
      transparent calc(4.96em - var(--mxac-infinity-loop-w)), #000 calc(5.02em - var(--mxac-infinity-loop-w)),
      #000 calc(4.98em + var(--mxac-infinity-loop-w)), transparent calc(5.04em + var(--mxac-infinity-loop-w)));
  mask-image:
    radial-gradient(circle var(--mxac-infinity-loop-head) at 2.5em 50%, #000 82%, transparent 100%),
    radial-gradient(circle closest-side,
      transparent calc(4.96em - var(--mxac-infinity-loop-w)), #000 calc(5.02em - var(--mxac-infinity-loop-w)),
      #000 calc(4.98em + var(--mxac-infinity-loop-w)), transparent calc(5.04em + var(--mxac-infinity-loop-w)));
}
@keyframes mxac-infinity-loop-upper {
  0% { transform: rotate(-18deg); opacity: 1; }
  49.99% { opacity: 1; }
  50%, 99.99% { opacity: 0; }
  100% { transform: rotate(702deg); opacity: 1; }
}
@keyframes mxac-infinity-loop-lower {
  0%, 24.99% { opacity: 0; }
  0% { transform: rotate(-18deg); }
  25%, 74.99% { opacity: 1; }
  75%, 100% { opacity: 0; }
  100% { transform: rotate(702deg); }
}
`,
};

/** Both rings as one path, so the tube is not painted twice where they touch. */
const TRACK_PATH =
  "M120 70a50 50 0 1 1 100 0a50 50 0 1 1-100 0a50 50 0 1 0-100 0a50 50 0 1 0 100 0";

const SIDES = ["right", "left"] as const;
const HALVES = ["upper", "lower"] as const;
const LAYERS = ["halo", "line"] as const;

/** Neon lights with fading tails that chase each other round two touching rings, an endless infinity sign. */
export function InfinityLoop({
  colors = DEFAULT_COLORS,
  tail = 150,
  thickness = 1,
  track = true,
  background,
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: InfinityLoopProps) {
  const speedValue = toNumber(speed, 1, 0, 6);
  const stopped = useMotionPaused(paused, respectReducedMotion) || speedValue === 0;
  const lights = (colors.length > 0 ? colors : DEFAULT_COLORS).slice(0, MAX_LIGHTS);
  const thicknessValue = toNumber(thickness, 1, 0.4, 2);
  const figureRef = useRef<HTMLDivElement>(null);

  // A new animation-duration would throw every light to another place on the loop; the
  // playback rate changes the pace and leaves them where they are.
  // biome-ignore lint/correctness/useExhaustiveDependencies: new lights start at the normal rate
  useEffect(() => {
    if (speedValue === 0) return;
    for (const animation of figureRef.current?.getAnimations({ subtree: true }) ?? []) {
      animation.playbackRate = speedValue;
    }
  }, [speedValue, lights.length]);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={360}
      label="Neon lights running round an infinity sign"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-infinity-loop-tail": `${Math.min(toNumber(tail, 150, 20, 160), 720 / lights.length - 14)}deg`,
        "--mxac-infinity-loop-thickness": thicknessValue,
        "--mxac-infinity-loop-background": background,
      }}
    >
      <div className="mxac-infinity-loop" aria-hidden="true">
        <div ref={figureRef} className="mxac-infinity-loop-figure">
          {track ? (
            <svg className="mxac-infinity-loop-track" viewBox="0 0 240 140" aria-hidden="true">
              <path d={TRACK_PATH} stroke="#0003" strokeWidth={6.4 + 4 * thicknessValue} />
              <path d={TRACK_PATH} stroke="#8fb4ff1f" strokeWidth={4.4 + 4 * thicknessValue} />
              <path d={TRACK_PATH} stroke="#070b13" strokeWidth={3 + 4 * thicknessValue} />
              <path d={TRACK_PATH} stroke="#a9c6ff14" strokeWidth={1.2} />
            </svg>
          ) : null}
          {SIDES.map((side, sideIndex) => (
            <div
              className="mxac-infinity-loop-ring"
              data-side={side}
              // A light added later would start its animation late and lose its place in the row.
              key={`${side}-${lights.length}`}
            >
              {HALVES.map((half) => (
                <div className="mxac-infinity-loop-half" data-half={half} key={half}>
                  {lights.map((color, index) =>
                    LAYERS.map((layer) => (
                      <div
                        className="mxac-infinity-loop-light"
                        data-layer={layer}
                        key={`${index}-${layer}`}
                        style={
                          {
                            "--mxac-infinity-loop-color": color,
                            "--mxac-infinity-loop-phase": index / lights.length + sideIndex / 2,
                          } as CSSProperties
                        }
                      />
                    )),
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </EffectRoot>
  );
}
