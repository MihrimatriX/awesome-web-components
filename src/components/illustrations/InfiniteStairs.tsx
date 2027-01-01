"use client";

import { Fragment, type ReactNode, useEffect, useId, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import type { BaseProps, SpeedProps } from "../core/types";
import { toNumber } from "../core/utils";
import {
  ARCADES,
  FAR,
  FAR_NICHES,
  floorLight,
  holes,
  LIT_NICHES,
  NICHES,
  NOSING,
  type Opening,
  RISERS,
  SCENE_H,
  SCENE_W,
  SIDE,
  styles,
  TALL,
  TREADS,
  u,
  WALL_BOX,
} from "./InfiniteStairsArt";

export interface InfiniteStairsProps extends BaseProps, SpeedProps {
  /** How high the ball jumps, from `0.5` to `1.6`. @default 1 */
  bounce?: number;
  /** Colour of the ball. @default "#f4623f" */
  ballColor?: string;
  /** Colour of the stairs and the window frames; their shades are mixed with the sky. @default "#fff0d6" */
  stairColor?: string;
  /** Colour of the sky. @default "#22386f" */
  skyColor?: string;
  /** Colour of the sun and of the lit niches. @default "#fbb84a" */
  sunColor?: string;
  /** Colour of the wall around the window. @default "#e9765b" */
  wallColor?: string;
}

const CLOUDS = [
  [-560, -400, 1],
  [-250, -330, 0.72],
  [-40, -438, 0.9],
  [270, -372, 0.8],
  [520, -452, 1],
] as const;

function Cloud({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <path
      d="M-44 0H46a15 15 0 0 0 0 -30h-6a25 25 0 0 0 -46 -12a19 19 0 0 0 -28 15h-10a13.5 13.5 0 0 0 0 27z"
      transform={`translate(${x} ${y}) scale(${size})`}
    />
  );
}

/** A poster of an arched window: a ball hops up a staircase that never ends. */
export function InfiniteStairs({
  bounce = 1,
  ballColor = "#f4623f",
  stairColor = "#fff0d6",
  skyColor = "#22386f",
  sunColor = "#fbb84a",
  wallColor = "#e9765b",
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: InfiniteStairsProps) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const speedValue = toNumber(speed, 1, 0, 4);
  const stopped = useMotionPaused(paused, respectReducedMotion) || speedValue === 0;
  const fade = `mxac-infinite-stairs-${useId().replace(/[^\w-]/g, "")}`;

  // A playback rate keeps the position in the loop, a new duration would make it jump.
  useEffect(() => {
    if (speedValue === 0) return;
    for (const animation of sceneRef.current?.getAnimations({ subtree: true }) ?? []) {
      animation.playbackRate = speedValue;
    }
  }, [speedValue]);

  const wall = (openings: readonly Opening[], className: string) => (
    <g className={className}>
      {/* The thickness of the wall, then its face with the frames around the openings. */}
      <path
        d={`${WALL_BOX}${holes(openings, 11, 8)}`}
        fill="color-mix(in oklab, var(--mxac-infinite-stairs-wall), var(--mxac-infinite-stairs-sky) 46%)"
        fillRule="evenodd"
      />
      <path
        d={`${WALL_BOX}${holes(openings)}`}
        fillRule="evenodd"
        fill="var(--mxac-infinite-stairs-wall)"
      />
      <path
        d={holes(openings)}
        fill="none"
        stroke="var(--mxac-infinite-stairs-stair)"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <path
        d="M-2400 0H2400V800H-2400Z"
        fill="color-mix(in oklab, var(--mxac-infinite-stairs-wall), var(--mxac-infinite-stairs-sky) 30%)"
      />
      <path d={floorLight(openings)} fill={`url(#${fade})`} />
      <path d="M-2400 0H2400V7H-2400Z" fill="var(--mxac-infinite-stairs-stair)" />
    </g>
  );

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label="A ball hopping up an endless staircase behind an arched window"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-infinite-stairs-ball": ballColor,
        "--mxac-infinite-stairs-stair": stairColor,
        "--mxac-infinite-stairs-sky": skyColor,
        "--mxac-infinite-stairs-sun": sunColor,
        "--mxac-infinite-stairs-wall": wallColor,
        "--mxac-infinite-stairs-bounce": toNumber(bounce, 1, 0.5, 1.6),
      }}
    >
      <div className="mxac-infinite-stairs" aria-hidden="true">
        <div className="mxac-infinite-stairs-origin">
          <div className="mxac-infinite-stairs-scene" ref={sceneRef}>
            <div className="mxac-infinite-stairs-sun" />

            <div className="mxac-infinite-stairs-layer mxac-infinite-stairs-clouds">
              <Sheet x={-SCENE_W / 2} y={-SCENE_H} width={SCENE_W * 2} height={SCENE_H}>
                <g fill="var(--mxac-infinite-stairs-stair)" opacity="0.3">
                  {[0, SCENE_W].map((shift) =>
                    CLOUDS.map(([x, y, size]) => (
                      <Cloud key={`${shift}-${x}`} x={x + shift} y={y} size={size} />
                    )),
                  )}
                </g>
              </Sheet>
            </div>

            <div className="mxac-infinite-stairs-layer mxac-infinite-stairs-far">
              <Sheet x={-760} y={-SCENE_H - 200} width={SCENE_W + 200} height={SCENE_H + 200}>
                <path
                  d={FAR}
                  fill="color-mix(in oklab, var(--mxac-infinite-stairs-sky), var(--mxac-infinite-stairs-wall) 34%)"
                />
                <path
                  d={FAR_NICHES}
                  fill="color-mix(in oklab, var(--mxac-infinite-stairs-sky), var(--mxac-infinite-stairs-wall) 10%)"
                />
              </Sheet>
            </div>

            <div className="mxac-infinite-stairs-layer mxac-infinite-stairs-near">
              <Sheet x={-760} y={-SCENE_H - 200} width={1800} height={SCENE_H + 200} rise>
                <path d={SIDE} fill="var(--mxac-infinite-stairs-stair-dark)" />
                <path
                  d={NICHES}
                  fill="color-mix(in oklab, var(--mxac-infinite-stairs-sky), var(--mxac-infinite-stairs-stair) 12%)"
                />
                <path d={LIT_NICHES} fill="var(--mxac-infinite-stairs-sun)" />
                <path d={RISERS} fill="var(--mxac-infinite-stairs-stair-mid)" />
                <path d={TREADS} fill="var(--mxac-infinite-stairs-stair)" />
                <path d={NOSING} stroke="var(--mxac-infinite-stairs-stair)" strokeWidth="5" />
              </Sheet>
            </div>

            <div className="mxac-infinite-stairs-spot">
              <div className="mxac-infinite-stairs-shadow" />
              <div className="mxac-infinite-stairs-ring" />
              <div className="mxac-infinite-stairs-hop">
                <div className="mxac-infinite-stairs-ball" />
              </div>
            </div>
          </div>

          <svg
            className="mxac-infinite-stairs-wall"
            viewBox="-2400 -1600 4800 2400"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id={fade}
                x1="0"
                y1="0"
                x2="0"
                y2="120"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0" stopColor="var(--mxac-infinite-stairs-stair)" stopOpacity="0.6" />
                <stop offset="1" stopColor="var(--mxac-infinite-stairs-stair)" stopOpacity="0" />
              </linearGradient>
            </defs>
            {ARCADES.map(({ openings, name }) => (
              <Fragment key={name}>{wall(openings, `mxac-infinite-stairs-${name}`)}</Fragment>
            ))}
            {wall(TALL, "mxac-infinite-stairs-tall")}
          </svg>
        </div>
        <div className="mxac-infinite-stairs-light" />
      </div>
    </EffectRoot>
  );
}

interface SheetProps {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Lifts the drawing with the ball in the tall window. */
  rise?: boolean;
  children: ReactNode;
}

/** An SVG placed in drawing units around the layer's origin. */
function Sheet({ x, y, width, height, rise, children }: SheetProps) {
  return (
    <svg
      viewBox={`${x} ${y} ${width} ${height}`}
      aria-hidden="true"
      style={{
        top: rise
          ? `calc(var(--mxac-infinite-stairs-u) * (${y} + var(--mxac-infinite-stairs-rise)))`
          : u(y),
        left: u(x),
        width: u(width),
        height: u(height),
      }}
    >
      {children}
    </svg>
  );
}
