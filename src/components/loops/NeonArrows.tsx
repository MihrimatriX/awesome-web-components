"use client";

import { useEffect, useId, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused, useVisibleLoop } from "../core/hooks";
import type { BaseProps, SpeedProps } from "../core/types";
import { clamp, TAU, toInt, toNumber } from "../core/utils";

export interface NeonArrowsProps extends BaseProps, SpeedProps {
  /** Number of arrows (1–12). @default 8 */
  count?: number;
  /** Arrow colours, used in turn. @default ["#2fb4ff", "#3dff8f", "#ff3d9a", "#ff9a2e"] */
  colors?: readonly string[];
  /** Line width multiplier (0.5–2). @default 1 */
  thickness?: number;
  /** Strength of the neon glow (0–1.5). @default 1 */
  glow?: number;
  /** Backdrop colour. @default "#07070f" */
  background?: string;
}

const DEFAULT_COLORS = ["#2fb4ff", "#3dff8f", "#ff3d9a", "#ff9a2e"] as const;
const STEPS_PER_CYCLE = 384;
/** Where the loop begins: several arrows are in mid-flight, which also makes the best still. */
const FIRST_CLOCK = 0.45;

/** Stacked strokes make the glow: far cheaper to animate than a blur filter. */
const LAYERS = [
  { width: 44, opacity: 0.026, lag: 0.4, kind: "glow" },
  { width: 34, opacity: 0.036, lag: 0.5, kind: "glow" },
  { width: 25.5, opacity: 0.05, lag: 0.6, kind: "glow" },
  { width: 18.5, opacity: 0.075, lag: 0.7, kind: "glow" },
  { width: 12.5, opacity: 0.12, lag: 0.81, kind: "glow" },
  { width: 8, opacity: 0.24, lag: 0.91, kind: "glow" },
  { width: 4.4, opacity: 0.95, lag: 1, kind: "line" },
  { width: 1.7, opacity: 0.9, lag: 0.64, kind: "core" },
] as const;

/** A thicker line keeps the same reach of glow: stretching it would pull its steps apart. */
const strokeWidth = (layer: (typeof LAYERS)[number], thickness: number) =>
  layer.kind === "glow" ? layer.width + (thickness - 1) * 7 : layer.width * thickness;

const HEAD = "M-20 -14.5L2 0L-20 14.5";

interface Track {
  /** Size of the whole double spiral. */
  scale: number;
  /** Turns wound up at each end. */
  turns: number;
  mirrored: boolean;
  reversed: boolean;
  /** Start, as a share of the cycle. */
  start: number;
}

/**
 * Two waves, half a cycle apart. In each, two arrows leave from either side, cross in the
 * middle and wind up opposite. Two more follow on a slightly smaller spiral, just behind the
 * tails of the first: nose to tail, and the middle never stays empty for long.
 */
const TRACKS: readonly Track[] = [
  { scale: 1, turns: 1.2, mirrored: false, reversed: false, start: 0 },
  { scale: 1, turns: 1.2, mirrored: true, reversed: true, start: 0.04 },
  { scale: 0.84, turns: 1.05, mirrored: false, reversed: false, start: 0.2 },
  { scale: 0.84, turns: 1.05, mirrored: true, reversed: true, start: 0.24 },
  { scale: 0.95, turns: 1.25, mirrored: true, reversed: false, start: 0.5 },
  { scale: 0.95, turns: 1.25, mirrored: false, reversed: true, start: 0.54 },
  { scale: 0.8, turns: 1.1, mirrored: true, reversed: false, start: 0.7 },
  { scale: 0.8, turns: 1.1, mirrored: false, reversed: true, start: 0.74 },
  { scale: 0.68, turns: 1, mirrored: false, reversed: false, start: 0.35 },
  { scale: 0.68, turns: 1, mirrored: true, reversed: true, start: 0.39 },
  { scale: 0.64, turns: 1, mirrored: true, reversed: false, start: 0.85 },
  { scale: 0.64, turns: 1, mirrored: false, reversed: true, start: 0.89 },
];

interface Sample {
  x: number;
  y: number;
  /** Direction of travel in radians. */
  angle: number;
}

interface Curve {
  path: string;
  length: number;
  /** Evenly spaced along the path. */
  samples: readonly Sample[];
}

const PIECES = 26;
const SAMPLES_PER_PIECE = 12;

/**
 * A clothoid: its curvature grows evenly from the middle to both ends, so it unwinds out of
 * one vortex, sweeps across and winds up in the other without a single kink.
 */
function clothoid({ scale, turns, mirrored, reversed }: Track): Curve {
  const total = PIECES * SAMPLES_PER_PIECE;
  const end = Math.sqrt(4 * turns);
  const ds = (2 * end) / total;
  const size = 470 * scale;
  const tilt = 0.06 - TAU / 8;
  const flip = mirrored ? -1 : 1;
  const back = reversed ? Math.PI : 0;

  const samples: Sample[] = [];
  let x = 0;
  let y = 0;
  for (let i = 0; i <= total; i += 1) {
    const s = -end + i * ds;
    samples.push({ x, y, angle: flip * ((Math.PI * s * s) / 2 + tilt) + back });
    const between = s + ds / 2;
    const heading = (Math.PI * between * between) / 2 + tilt;
    x += Math.cos(heading) * ds * size;
    y += Math.sin(heading) * ds * size * flip;
  }

  const { x: midX, y: midY } = samples[total / 2] as Sample;
  for (const sample of samples) {
    sample.x += 500 - midX;
    sample.y += 200 - midY;
  }
  if (reversed) samples.reverse();

  const handle = (SAMPLES_PER_PIECE * ds * size) / 3;
  const point = (from: Sample, along: number) =>
    `${(from.x + Math.cos(from.angle) * along).toFixed(1)} ${(from.y + Math.sin(from.angle) * along).toFixed(1)}`;
  let path = "";
  for (let i = 0; i <= total; i += SAMPLES_PER_PIECE) {
    const at = samples[i] as Sample;
    const before = samples[i - SAMPLES_PER_PIECE];
    path += before
      ? `C${point(before, handle)} ${point(at, -handle)} ${point(at, 0)}`
      : `M${point(at, 0)}`;
  }
  return { path, length: 2 * end * size, samples };
}

const CURVES = TRACKS.map(clothoid);

/** Share of the cycle an arrow travels, and how far the tail runs behind the head. */
const TRAVEL = 0.74;
const TAIL_LAG = 0.17;

/** Leaves the vortex briskly, is fastest across the middle and settles at the end. */
function headAt(phase: number): number {
  const t = clamp(phase / TRAVEL, 0, 1);
  return t * (0.5 + t * (1.9 - t * 1.4));
}

interface Pose {
  opacity: string;
  head: string;
  dashes: { strokeDasharray: string; strokeDashoffset: string }[];
}

/** Everything that changes about one arrow, for a clock that counts cycles. */
function poseAt(index: number, clock: number): Pose | null {
  const track = TRACKS[index] as Track;
  const phase = (((clock - track.start) % 1) + 1) % 1;
  const opacity = Math.min(phase / 0.06, 1, (TRAVEL + 0.15 - phase) / 0.15);
  if (opacity <= 0) return null;

  const head = headAt(phase);
  const { samples, length } = CURVES[index] as Curve;
  const exact = head * (samples.length - 1);
  const a = samples[Math.floor(exact)] as Sample;
  const b = samples[Math.ceil(exact)] as Sample;
  const mix = exact % 1;
  const x = a.x + (b.x - a.x) * mix;
  const y = a.y + (b.y - a.y) * mix;
  const degrees = ((a.angle + (b.angle - a.angle) * mix) * 360) / TAU;
  return {
    opacity: opacity.toFixed(3),
    head: `translate(${(x / 100).toFixed(4)}em, ${(y / 100).toFixed(4)}em) rotate(${degrees.toFixed(2)}deg)`,
    dashes: LAYERS.map(({ lag }) => {
      const tail = headAt(phase - TAIL_LAG * lag);
      return {
        strokeDasharray: `${((head - tail) * length).toFixed(1)} 9999`,
        strokeDashoffset: (-tail * length).toFixed(1),
      };
    }),
  };
}

const HIDDEN: Pose = {
  opacity: "0",
  head: "none",
  dashes: LAYERS.map(() => ({ strokeDasharray: "0 9999", strokeDashoffset: "0" })),
};
/** Rendered by React, which then never sees them change: the loop owns these values. */
const FIRST_POSES = TRACKS.map((_, index) => poseAt(index, FIRST_CLOCK) ?? HIDDEN);

interface ArrowNodes {
  arrow: SVGGElement;
  head: HTMLElement | undefined;
  trails: Element[];
  /** Last one written: it only changes while an arrow appears or fades. */
  opacity: string;
}

const styles = {
  id: "neon-arrows",
  css: `
.mxac-root .mxac-neon-arrows {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background:
    radial-gradient(60% 80% at 50% 50%, rgba(120, 130, 255, .1), rgba(120, 130, 255, 0)),
    var(--mxac-neon-arrows-background);
}
/* 1em is 100 units of the drawing, which is 1000 x 400. */
.mxac-root .mxac-neon-arrows-stage {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 10em;
  height: 4em;
  font-size: min(10cqw, 25cqh);
  transform: translate(-50%, -50%);
}
@container (aspect-ratio < 1) {
  .mxac-root .mxac-neon-arrows-stage {
    font-size: min(10cqh, 25cqw);
    transform: translate(-50%, -50%) rotate(90deg);
  }
}
.mxac-root .mxac-neon-arrows-stage svg {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  max-width: none;
  overflow: visible;
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
}
/* Boxes of their own: the compositor moves them without laying out the drawing again. */
.mxac-root .mxac-neon-arrows-head {
  position: absolute;
  top: -.75em;
  left: -.75em;
  width: 1.5em;
  height: 1.5em;
  will-change: transform;
}
.mxac-root .mxac-neon-arrows-glow,
.mxac-root .mxac-neon-arrows-line {
  stroke: currentColor;
}
.mxac-root .mxac-neon-arrows-glow {
  stroke-opacity: var(--mxac-neon-arrows-strength);
}
.mxac-root .mxac-neon-arrows-halo {
  opacity: calc(var(--mxac-neon-arrows-strength) * .66);
}
.mxac-root .mxac-neon-arrows-core {
  stroke: #fff;
}
`,
};

/** Curved neon arrows that swirl out of one vortex, sweep across and wind up in another, chasing each other. */
export function NeonArrows({
  count = 8,
  colors = DEFAULT_COLORS,
  thickness = 1,
  glow = 1,
  background = "#07070f",
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: NeonArrowsProps) {
  const id = useId().replace(/[^\w-]/g, "");
  const stageRef = useRef<HTMLDivElement>(null);
  const nodesRef = useRef<ArrowNodes[]>([]);
  const clockRef = useRef(FIRST_CLOCK);
  const arrowCount = toInt(count, 8, 1, TRACKS.length);
  const width = toNumber(thickness, 1, 0.5, 2);
  const speedValue = toNumber(speed, 1, 0, 4);
  const stopped = useMotionPaused(paused, respectReducedMotion) || speedValue === 0;
  const palette = colors.length > 0 ? colors : DEFAULT_COLORS;
  const colorOf = (index: number) => palette[index % palette.length];
  const poses = FIRST_POSES.slice(0, arrowCount);

  const draw = () => {
    nodesRef.current.forEach((nodes, index) => {
      const pose = poseAt(index, clockRef.current);
      const opacity = pose?.opacity ?? "0";
      if (opacity !== nodes.opacity) {
        nodes.opacity = opacity;
        nodes.arrow.style.opacity = opacity;
        if (nodes.head) nodes.head.style.opacity = opacity;
      }
      if (!pose) return;
      if (nodes.head) nodes.head.style.transform = pose.head;
      nodes.trails.forEach((trail, layer) => {
        const dash = pose.dashes[layer];
        if (!dash) return;
        trail.setAttribute("stroke-dasharray", dash.strokeDasharray);
        trail.setAttribute("stroke-dashoffset", dash.strokeDashoffset);
      });
    });
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: only a new number of arrows changes the nodes
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const heads = stage.querySelectorAll<HTMLElement>(".mxac-neon-arrows-head");
    const arrows = stage.querySelectorAll<SVGGElement>(".mxac-neon-arrows-arrow");
    nodesRef.current = Array.from(arrows, (arrow, index) => ({
      arrow,
      head: heads[index],
      trails: Array.from(arrow.querySelectorAll(".mxac-neon-arrows-trail")),
      opacity: "",
    }));
    draw();
  }, [arrowCount]);

  useVisibleLoop(
    stageRef,
    () => {
      // Speed goes into the step: as a step rate it would redraw several times a frame.
      clockRef.current += speedValue / STEPS_PER_CYCLE;
      draw();
    },
    { moving: !stopped },
  );

  return (
    <EffectRoot
      {...rest}
      defaultHeight={360}
      label="Neon arrows chasing each other along swirling paths"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-neon-arrows-background": background,
        "--mxac-neon-arrows-strength": toNumber(glow, 1, 0, 1.5),
      }}
    >
      <div className="mxac-neon-arrows">
        <div ref={stageRef} className="mxac-neon-arrows-stage" aria-hidden="true">
          <svg viewBox="0 0 1000 400" aria-hidden="true">
            {poses.map((pose, index) => (
              <g
                key={index}
                className="mxac-neon-arrows-arrow"
                style={{ color: colorOf(index), opacity: pose.opacity }}
              >
                {LAYERS.map((layer, layerIndex) => (
                  <path
                    key={layer.width}
                    className={`mxac-neon-arrows-trail mxac-neon-arrows-${layer.kind}`}
                    d={CURVES[index]?.path}
                    strokeWidth={strokeWidth(layer, width)}
                    opacity={layer.opacity}
                    {...pose.dashes[layerIndex]}
                  />
                ))}
              </g>
            ))}
          </svg>
          {poses.map((pose, index) => (
            <div
              key={index}
              className="mxac-neon-arrows-head"
              style={{ color: colorOf(index), opacity: pose.opacity, transform: pose.head }}
            >
              <svg viewBox="-75 -75 150 150" aria-hidden="true">
                <radialGradient id={`mxac-neon-arrows-${id}-${index}`}>
                  <stop offset="0" stopColor="currentColor" stopOpacity="0.6" />
                  <stop offset="0.35" stopColor="currentColor" stopOpacity="0.2" />
                  <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                </radialGradient>
                <circle
                  className="mxac-neon-arrows-halo"
                  r={74}
                  fill={`url(#mxac-neon-arrows-${id}-${index})`}
                />
                {LAYERS.slice(3).map((layer) => (
                  <path
                    key={layer.width}
                    className={`mxac-neon-arrows-${layer.kind}`}
                    d={HEAD}
                    strokeWidth={strokeWidth(layer, width) * 1.1}
                    opacity={layer.opacity}
                  />
                ))}
              </svg>
            </div>
          ))}
        </div>
      </div>
    </EffectRoot>
  );
}
