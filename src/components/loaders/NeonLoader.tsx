"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import type { BaseProps, SpeedProps } from "../core/types";
import { toNumber } from "../core/utils";

export type NeonLoaderVariant = "comet" | "dots" | "duo" | "pulse";

export interface NeonLoaderProps extends BaseProps, SpeedProps {
  /**
   * `"comet"`: one light with a long tail. `"dots"`: lamps that swell in a wave.
   * `"duo"`: two arcs running against each other. `"pulse"`: a tube that sends out rings.
   * @default "comet"
   */
  variant?: NeonLoaderVariant;
  /** Main neon colour. @default "#19e3ff" */
  color?: string;
  /** Second colour, at the end of the tail and on the second arc. @default "#ff2fb9" */
  accent?: string;
  /** Text inside the ring, also announced. Empty hides it; three dots at the end blink in turn. @default "Loading..." */
  label?: string;
  /** Width of the light; 1 is normal (0.5–2). @default 1 */
  thickness?: number;
  /** Mirror the ring in the polished floor. @default true */
  reflection?: boolean;
  /** Any CSS background for the room behind the ring. @default a blue-black gradient */
  background?: string;
}

const DOTS = 16;

/*
 * Lengths are in em of the scene: the ring has a radius of 5em and its figure is 14em wide,
 * which leaves 2em round it for the glow. Each moving layer is one element with a fixed
 * picture (mask for the shape, background for the fade), so a frame only moves textures.
 */
const styles = {
  id: "neon-loader",
  css: `
.mxac-root .mxac-neon-loader {
  position: absolute;
  inset: 0;
  overflow: hidden;
  isolation: isolate;
  font-size: clamp(6px, min(7.4cqw, 5.9cqh), 60px);
  background: var(--mxac-neon-loader-background,
    linear-gradient(180deg, #060a16 0%, #0a1122 52%, #070b17 100%));
}
.mxac-root .mxac-neon-loader-scene {
  position: absolute;
  left: 50%;
  top: calc(50% + 4em);
  width: 0;
  height: 0;
}
.mxac-root .mxac-neon-loader-wall {
  position: absolute;
  left: -19em;
  top: -21.6em;
  width: 38em;
  height: 32em;
  background:
    radial-gradient(closest-side,
      color-mix(in srgb, var(--mxac-neon-loader-color) 30%, transparent) 0%,
      color-mix(in srgb, var(--mxac-neon-loader-color) 13%, transparent) 38%,
      transparent 100%);
  opacity: 0.75;
}
/* The floor starts behind the ring and is lit where the ring stands on it. */
.mxac-root .mxac-neon-loader-floor {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(50% + 2.6em);
  bottom: 0;
  background:
    radial-gradient(ellipse 13em 2.6em at 50% 1.4em,
      color-mix(in srgb, var(--mxac-neon-loader-color) 34%, transparent) 0%,
      color-mix(in srgb, var(--mxac-neon-loader-color) 12%, transparent) 50%,
      transparent 100%),
    radial-gradient(ellipse 26em 7em at 50% 0,
      color-mix(in srgb, var(--mxac-neon-loader-accent) 16%, transparent) 0%,
      transparent 100%),
    linear-gradient(180deg, rgba(4, 7, 15, 0.92) 0%, rgba(3, 5, 11, 0.6) 60%, rgba(2, 3, 8, 0.85) 100%);
}
.mxac-root .mxac-neon-loader-floor::before {
  content: "";
  position: absolute;
  left: calc(50% - 22em);
  top: 0;
  width: 44em;
  height: max(1px, 0.05em);
  background: linear-gradient(90deg, transparent,
    color-mix(in srgb, var(--mxac-neon-loader-color) 55%, transparent) 50%, transparent);
}
.mxac-root .mxac-neon-loader-stand,
.mxac-root .mxac-neon-loader-mirror {
  position: absolute;
  left: -14em;
  top: -16em;
  width: 28em;
  height: 16em;
  overflow: hidden;
}
/* Turned over at the floor line and a little shorter, because we look down on it. */
.mxac-root .mxac-neon-loader-mirror {
  transform-origin: 50% 100%;
  transform: scaleY(-0.62);
  opacity: 0.62;
  -webkit-mask-image: linear-gradient(0deg, #000 0%, rgba(0, 0, 0, 0.5) 34%, rgba(0, 0, 0, 0.1) 72%, transparent 88%);
  mask-image: linear-gradient(0deg, #000 0%, rgba(0, 0, 0, 0.5) 34%, rgba(0, 0, 0, 0.1) 72%, transparent 88%);
}
.mxac-root .mxac-neon-loader-figure {
  position: absolute;
  left: 7em;
  bottom: -1.6em;
  width: 14em;
  height: 14em;
}
.mxac-root .mxac-neon-loader-figure[data-variant="pulse"] {
  transform: translateY(0.4em) scale(0.8);
}
.mxac-root .mxac-neon-loader-layer {
  position: absolute;
  inset: 0;
}
/* A glass tube, so the ring is there even where no light is. */
.mxac-root .mxac-neon-loader-track {
  --mxac-neon-loader-w: calc(0.24em * var(--mxac-neon-loader-thickness));
  background: linear-gradient(200deg,
    color-mix(in srgb, var(--mxac-neon-loader-color) 42%, #ffffff14),
    color-mix(in srgb, var(--mxac-neon-loader-color) 12%, transparent) 46%,
    color-mix(in srgb, var(--mxac-neon-loader-accent) 30%, transparent));
  opacity: 0.5;
}
.mxac-root .mxac-neon-loader-inner {
  position: absolute;
  inset: 0;
  transform: scale(-0.74, 0.74);
}
.mxac-root .mxac-neon-loader-track,
.mxac-root .mxac-neon-loader-tube {
  -webkit-mask-image: radial-gradient(circle closest-side,
    transparent calc(4.95em - var(--mxac-neon-loader-w)), #000 calc(5.01em - var(--mxac-neon-loader-w)),
    #000 calc(4.99em + var(--mxac-neon-loader-w)), transparent calc(5.05em + var(--mxac-neon-loader-w)));
  mask-image: radial-gradient(circle closest-side,
    transparent calc(4.95em - var(--mxac-neon-loader-w)), #000 calc(5.01em - var(--mxac-neon-loader-w)),
    #000 calc(4.99em + var(--mxac-neon-loader-w)), transparent calc(5.05em + var(--mxac-neon-loader-w)));
}
.mxac-root .mxac-neon-loader-glow {
  --mxac-neon-loader-w: calc(0.24em * var(--mxac-neon-loader-thickness));
  -webkit-mask-image: radial-gradient(circle closest-side,
    transparent 2.9em, rgba(0, 0, 0, 0.05) 3.5em, rgba(0, 0, 0, 0.18) 4.1em,
    rgba(0, 0, 0, 0.44) calc(4.7em - var(--mxac-neon-loader-w)),
    rgba(0, 0, 0, 0.9) calc(5em - var(--mxac-neon-loader-w)),
    rgba(0, 0, 0, 0.9) calc(5em + var(--mxac-neon-loader-w)),
    rgba(0, 0, 0, 0.44) calc(5.3em + var(--mxac-neon-loader-w)),
    rgba(0, 0, 0, 0.18) 5.9em, rgba(0, 0, 0, 0.05) 6.4em, transparent 6.95em);
  mask-image: radial-gradient(circle closest-side,
    transparent 2.9em, rgba(0, 0, 0, 0.05) 3.5em, rgba(0, 0, 0, 0.18) 4.1em,
    rgba(0, 0, 0, 0.44) calc(4.7em - var(--mxac-neon-loader-w)),
    rgba(0, 0, 0, 0.9) calc(5em - var(--mxac-neon-loader-w)),
    rgba(0, 0, 0, 0.9) calc(5em + var(--mxac-neon-loader-w)),
    rgba(0, 0, 0, 0.44) calc(5.3em + var(--mxac-neon-loader-w)),
    rgba(0, 0, 0, 0.18) 5.9em, rgba(0, 0, 0, 0.05) 6.4em, transparent 6.95em);
}

/* Comet and duo: the light runs clockwise and its head is at the top of the layer. */
.mxac-root .mxac-neon-loader-run {
  animation: mxac-neon-loader-spin 1.9s linear infinite;
  animation-delay: -0.35s;
  will-change: transform;
}
.mxac-root .mxac-neon-loader-run.mxac-neon-loader-glow {
  background: conic-gradient(
    color-mix(in srgb, var(--mxac-neon-loader-from) 60%, transparent) 0deg,
    color-mix(in srgb, var(--mxac-neon-loader-from) 18%, transparent) 9deg,
    transparent 20deg, transparent calc(360deg - var(--mxac-neon-loader-tail)),
    color-mix(in srgb, var(--mxac-neon-loader-to) 30%, transparent) calc(360deg - var(--mxac-neon-loader-tail) * 0.72),
    color-mix(in srgb, var(--mxac-neon-loader-to) 75%, transparent) calc(360deg - var(--mxac-neon-loader-tail) * 0.45),
    var(--mxac-neon-loader-from) calc(360deg - var(--mxac-neon-loader-tail) * 0.14),
    var(--mxac-neon-loader-from) 360deg);
}
.mxac-root .mxac-neon-loader-run.mxac-neon-loader-tube {
  --mxac-neon-loader-w: calc(0.17em * var(--mxac-neon-loader-thickness));
  background: conic-gradient(
    transparent 0deg, transparent calc(360deg - var(--mxac-neon-loader-tail)),
    color-mix(in srgb, var(--mxac-neon-loader-to) 55%, transparent) calc(360deg - var(--mxac-neon-loader-tail) * 0.75),
    color-mix(in srgb, var(--mxac-neon-loader-to) 85%, #fff) calc(360deg - var(--mxac-neon-loader-tail) * 0.45),
    color-mix(in srgb, var(--mxac-neon-loader-from) 60%, #fff) calc(360deg - var(--mxac-neon-loader-tail) * 0.18),
    #fff 360deg);
}
/* The round, white-hot tip with its own halo. */
.mxac-root .mxac-neon-loader-run.mxac-neon-loader-tip {
  --mxac-neon-loader-r: calc(0.2em + 0.24em * var(--mxac-neon-loader-thickness));
  background: radial-gradient(circle 2em at 50% 2em,
    #fff calc(var(--mxac-neon-loader-r) * 0.9),
    color-mix(in srgb, var(--mxac-neon-loader-from) 85%, transparent) calc(var(--mxac-neon-loader-r) * 1.12),
    color-mix(in srgb, var(--mxac-neon-loader-from) 42%, transparent) calc(var(--mxac-neon-loader-r) * 1.35 + 0.25em),
    color-mix(in srgb, var(--mxac-neon-loader-from) 14%, transparent) calc(var(--mxac-neon-loader-r) + 0.91em),
    transparent 2em);
}
.mxac-root .mxac-neon-loader-figure[data-variant="duo"] .mxac-neon-loader-run {
  animation-duration: 2.2s;
  animation-timing-function: cubic-bezier(0.55, 0.2, 0.4, 0.85);
}
.mxac-root .mxac-neon-loader-inner .mxac-neon-loader-run {
  animation-delay: -0.9s;
}
@keyframes mxac-neon-loader-spin {
  to { transform: rotate(1turn); }
}

.mxac-root .mxac-neon-loader-dot {
  position: absolute;
  left: 5.4em;
  top: 5.4em;
  width: 3.2em;
  height: 3.2em;
  transform: rotate(var(--mxac-neon-loader-angle)) translateY(-5em);
}
.mxac-root .mxac-neon-loader-dot::before,
.mxac-root .mxac-neon-loader-dot::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: radial-gradient(circle closest-side,
    #fff calc(13% + 7% * var(--mxac-neon-loader-thickness)),
    color-mix(in srgb, var(--mxac-neon-loader-hue) 92%, #fff) calc(21% + 13% * var(--mxac-neon-loader-thickness)),
    color-mix(in srgb, var(--mxac-neon-loader-hue) 94%, transparent) calc(25% + 14% * var(--mxac-neon-loader-thickness)),
    color-mix(in srgb, var(--mxac-neon-loader-hue) 46%, transparent) calc(29% + 15% * var(--mxac-neon-loader-thickness)),
    color-mix(in srgb, var(--mxac-neon-loader-hue) 17%, transparent) 72%,
    transparent 100%);
  animation: mxac-neon-loader-swell 2s linear infinite;
  animation-delay: calc(-2s * var(--mxac-neon-loader-phase));
  will-change: transform, opacity;
}
/* The unlit lamp, so the ring never falls apart. */
.mxac-root .mxac-neon-loader-dot::before {
  inset: 1.36em;
  background: color-mix(in srgb, var(--mxac-neon-loader-hue) 60%, #0a1122);
  animation: none;
  opacity: 0.55;
}
@keyframes mxac-neon-loader-swell {
  0% { transform: scale(0.2); opacity: 0; }
  14% { transform: scale(1); opacity: 1; }
  40% { transform: scale(0.66); opacity: 0.85; }
  82%, 100% { transform: scale(0.2); opacity: 0; }
}

.mxac-root .mxac-neon-loader-ring.mxac-neon-loader-glow {
  background: linear-gradient(135deg, var(--mxac-neon-loader-color) 24%, var(--mxac-neon-loader-accent) 78%);
}
.mxac-root .mxac-neon-loader-ring.mxac-neon-loader-tube {
  --mxac-neon-loader-w: calc(0.2em * var(--mxac-neon-loader-thickness));
  background: linear-gradient(135deg,
    color-mix(in srgb, var(--mxac-neon-loader-color) 48%, #fff) 24%,
    color-mix(in srgb, var(--mxac-neon-loader-accent) 48%, #fff) 78%);
}
.mxac-root .mxac-neon-loader-breath {
  animation: mxac-neon-loader-breathe 2.4s cubic-bezier(0.45, 0, 0.4, 1) infinite;
  animation-delay: -0.5s;
  will-change: transform, opacity;
}
.mxac-root .mxac-neon-loader-ring.mxac-neon-loader-echo {
  animation: mxac-neon-loader-echo 2.4s cubic-bezier(0.2, 0.55, 0.4, 1) infinite;
  animation-delay: calc(-0.5s - 0.8s * var(--mxac-neon-loader-phase));
  will-change: transform, opacity;
}
@keyframes mxac-neon-loader-breathe {
  0%, 100% { transform: scale(0.965); opacity: 0.72; }
  22% { transform: scale(1.02); opacity: 1; }
}
@keyframes mxac-neon-loader-echo {
  0% { transform: scale(0.98); opacity: 0; }
  12% { opacity: 0.85; }
  100% { transform: scale(1.62); opacity: 0; }
}

.mxac-root .mxac-neon-loader-label {
  position: absolute;
  left: 50%;
  top: 50%;
  width: max-content;
  max-width: 7.6em;
  overflow-wrap: anywhere;
  transform: translate(-50%, -50%);
  text-align: center;
  font: 500 max(11px, 1.02em)/1.3 ui-sans-serif, "Segoe UI", system-ui, -apple-system, Roboto, sans-serif;
  letter-spacing: 0.06em;
  color: color-mix(in srgb, var(--mxac-neon-loader-color) 24%, #fff);
  text-shadow: 0 0 0.9em color-mix(in srgb, var(--mxac-neon-loader-color) 70%, transparent);
}
.mxac-root .mxac-neon-loader-figure[data-variant="duo"] .mxac-neon-loader-label {
  max-width: 6em;
  font-size: max(11px, 0.92em);
}
.mxac-root .mxac-neon-loader-figure[data-variant="pulse"] .mxac-neon-loader-label {
  font-size: max(13.75px, 1.2em);
}
.mxac-root .mxac-neon-loader-blink {
  letter-spacing: 0.06em;
  animation: mxac-neon-loader-blink 1.5s linear infinite;
  animation-delay: calc(0.2s * var(--mxac-neon-loader-phase) - 1s);
}
@keyframes mxac-neon-loader-blink {
  0%, 60%, 100% { opacity: 1; }
  15%, 35% { opacity: 0.18; }
}
`,
};

const vars = (values: Record<string, string | number>) => values as CSSProperties;

function Runner({ from, to, tail }: { from: string; to: string; tail: number }) {
  return ["glow", "tube", "tip"].map((layer) => (
    <div
      className={`mxac-neon-loader-layer mxac-neon-loader-run mxac-neon-loader-${layer}`}
      key={layer}
      style={vars({
        "--mxac-neon-loader-from": `var(--mxac-neon-loader-${from})`,
        "--mxac-neon-loader-to": `var(--mxac-neon-loader-${to})`,
        "--mxac-neon-loader-tail": `${tail}deg`,
      })}
    />
  ));
}

const TRACK = <div className="mxac-neon-loader-layer mxac-neon-loader-track" />;

const FIGURES: Record<NeonLoaderVariant, () => React.ReactNode> = {
  comet: () => (
    <>
      {TRACK}
      <Runner from="color" to="accent" tail={318} />
    </>
  ),
  duo: () => (
    <>
      {TRACK}
      <Runner from="color" to="color" tail={235} />
      <div className="mxac-neon-loader-inner">
        {TRACK}
        <Runner from="accent" to="accent" tail={235} />
      </div>
    </>
  ),
  dots: () =>
    Array.from({ length: DOTS }, (_, index) => {
      const turn = index / DOTS;
      const mix = Math.round(50 + 50 * Math.cos(turn * Math.PI * 2));
      return (
        <div
          className="mxac-neon-loader-dot"
          key={index}
          style={vars({
            "--mxac-neon-loader-angle": `${turn * 360}deg`,
            // Two waves on opposite sides of the ring, both running clockwise.
            "--mxac-neon-loader-phase": (2.12 - turn * 2).toFixed(3),
            "--mxac-neon-loader-hue": `color-mix(in oklch, var(--mxac-neon-loader-color) ${mix}%, var(--mxac-neon-loader-accent))`,
          })}
        />
      );
    }),
  pulse: () => (
    <>
      {[0, 1, 2].map((index) => (
        <div
          className="mxac-neon-loader-layer mxac-neon-loader-ring mxac-neon-loader-glow mxac-neon-loader-echo"
          key={index}
          style={vars({ "--mxac-neon-loader-phase": index })}
        />
      ))}
      <div className="mxac-neon-loader-layer mxac-neon-loader-ring mxac-neon-loader-glow mxac-neon-loader-breath" />
      <div className="mxac-neon-loader-layer mxac-neon-loader-ring mxac-neon-loader-tube" />
    </>
  ),
};

function Figure({ variant, label }: { variant: NeonLoaderVariant; label: string }) {
  const waiting = label.endsWith("...");
  return (
    <div className="mxac-neon-loader-figure" data-variant={variant}>
      {FIGURES[variant]()}
      {label ? (
        <div className="mxac-neon-loader-label">
          {waiting ? label.slice(0, -3) : label}
          {waiting
            ? [0, 1, 2].map((index) => (
                <span
                  className="mxac-neon-loader-blink"
                  key={index}
                  style={vars({ "--mxac-neon-loader-phase": index })}
                >
                  .
                </span>
              ))
            : null}
        </div>
      ) : null}
    </div>
  );
}

/** A neon ring that stands on a polished floor while something loads, in four variants. */
export function NeonLoader({
  variant = "comet",
  color = "#19e3ff",
  accent = "#ff2fb9",
  label = "Loading...",
  thickness = 1,
  reflection = true,
  background,
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: NeonLoaderProps) {
  const speedValue = toNumber(speed, 1, 0, 6);
  const stopped = useMotionPaused(paused, respectReducedMotion) || speedValue === 0;
  const kind = variant in FIGURES ? variant : "comet";
  const sceneRef = useRef<HTMLDivElement>(null);

  // A new animation-duration would make every light jump; the playback rate does not.
  // biome-ignore lint/correctness/useExhaustiveDependencies: new layers start at the normal rate
  useEffect(() => {
    if (speedValue === 0) return;
    for (const animation of sceneRef.current?.getAnimations({ subtree: true }) ?? []) {
      animation.playbackRate = speedValue;
    }
  }, [speedValue, kind, reflection, label]);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={360}
      label="Loading indicator"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-neon-loader-color": color,
        "--mxac-neon-loader-accent": accent,
        "--mxac-neon-loader-thickness": toNumber(thickness, 1, 0.5, 2),
        "--mxac-neon-loader-background": background,
      }}
    >
      <div className="mxac-neon-loader" role="status" aria-label={label || "Loading"}>
        <div className="mxac-neon-loader-floor" />
        {/* Ring and mirror image share a key, so their animations always start together. */}
        <div className="mxac-neon-loader-scene" ref={sceneRef} key={`${kind}-${reflection}`}>
          <div className="mxac-neon-loader-wall" />
          {reflection ? (
            <div className="mxac-neon-loader-mirror" aria-hidden="true">
              <Figure variant={kind} label={label} />
            </div>
          ) : null}
          <div className="mxac-neon-loader-stand">
            <Figure variant={kind} label={label} />
          </div>
        </div>
      </div>
    </EffectRoot>
  );
}
