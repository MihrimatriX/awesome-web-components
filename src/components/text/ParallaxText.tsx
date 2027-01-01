"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { estimateFit, type FitBox, splitWords, useFitText } from "../core/fitText";
import { useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import type { BaseProps, SpeedProps } from "../core/types";
import { clamp, cx, toNumber } from "../core/utils";

export interface ParallaxTextProps extends BaseProps, SpeedProps {
  /** The words that run around the corner. @default "OTHER SIDE" */
  text?: string;
  /** Colour of the solid half. @default "#ff4a2b" */
  fillColor?: string;
  /** Colour of the outlined half. @default "#ffc9ae" */
  outlineColor?: string;
  /** Colour of the left wall. @default "#ffe2d1" */
  leftBackground?: string;
  /** Colour of the right wall. @default "#2b1259" */
  rightBackground?: string;
  /** Slope of the two walls in degrees (0–20). @default 11 */
  angle?: number;
  /** How far the layers slide against the divider (0–2). @default 1 */
  strength?: number;
}

const SLUG = "parallax-text";
const FIT: FitBox = { wide: 78, tall: 58, largest: 42, lineHeight: 0.94 };
/** Furthest the divider travels from the middle, as a share of the width. */
const TRAVEL = 0.34;
/** Where the idle sweep stands in the first frame, which is also the still picture. */
const START_TIME = 463;
/** A finger leaves at once; the effect of its tap stays this long. */
const TAP_MS = 1100;
/** Steps to wait after the pointer left before the idle motion returns. */
const IDLE_STEPS = 60;
const ECHOES = [2, 1] as const;
const GHOST_ROWS = [0, 1, 2, 3, 4];

interface View {
  /** Divider and eye level, both from -1 to 1. */
  x: number;
  y: number;
}

const idleView = (time: number): View => ({
  x: Math.sin(time * 0.0118) * 0.62,
  y: Math.sin(time * 0.0083 + 1) * 0.5,
});

/** Every moving part's transform. Container units make them right at any size, on the server too. */
function sceneTransforms({ x, y }: View, angle: number, strength: number) {
  const fold = 50 + x * TRAVEL * 100;
  const tilt = angle * (1 - y * 0.62);
  const slope = Math.tan((tilt * Math.PI) / 180);
  // Both walls fall away from the corner; lifting them keeps the words in the middle.
  const lift = slope * (17 + Math.abs(x) * 7);
  const px = (value: number) => value.toFixed(3);
  const wall = (side: -1 | 1) =>
    `translate(${px(side < 0 ? fold : 0)}cqw, ${px(-lift)}cqw) skewY(${px(side * tilt)}deg) translateX(${px(-fold)}cqw)`;
  const layer = (depth: number, side: number) => {
    const slide = x * strength * (-3.4 - depth * 2.1 * (side < 0 ? 1 : 0.8));
    const drop = depth * (0.045 + y * strength * 0.035);
    return `translate(calc(${px(slide)}cqw + ${px(depth * side * 0.03)}em), ${px(drop)}em)`;
  };
  return {
    fold: `translateX(${px(fold)}cqw)`,
    left: wall(-1),
    right: wall(1),
    ghostLeft: `translateX(${px(x * strength * 9)}cqw)`,
    ghostRight: `translateX(${px(x * strength * 15)}cqw)`,
    layer,
  };
}

const styles = {
  id: SLUG,
  css: `
.mxac-root .mxac-parallax-text {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--mxac-parallax-text-left);
  font-family: "Arial Black", "Segoe UI Black", "Avenir Next", "Helvetica Neue", Roboto, system-ui, sans-serif;
  font-size: var(--mxac-parallax-text-fit);
  font-weight: 900;
  line-height: 0.94;
  white-space: nowrap;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-parallax-text-pane,
.mxac-root .mxac-parallax-text-plane,
.mxac-root .mxac-parallax-text-layer {
  position: absolute;
  inset: 0;
}
.mxac-root .mxac-parallax-text-pane {
  overflow: hidden;
}
.mxac-root .mxac-parallax-text-pane-right {
  background: var(--mxac-parallax-text-right);
  will-change: transform;
}
.mxac-root .mxac-parallax-text-plane {
  transform-origin: 0 50%;
  will-change: transform;
}
.mxac-root .mxac-parallax-text-layer {
  display: flex;
  flex-wrap: wrap;
  align-content: center;
  align-items: center;
  justify-content: center;
  gap: 0 0.3em;
  padding-inline: 6cqw;
  will-change: transform;
}
.mxac-root .mxac-parallax-text-word {
  display: block;
}
.mxac-root .mxac-parallax-text-solid {
  color: var(--mxac-parallax-text-fill);
}
.mxac-root .mxac-parallax-text-solid[data-depth="1"] {
  color: color-mix(in oklab, var(--mxac-parallax-text-fill) 46%, var(--mxac-parallax-text-left));
}
.mxac-root .mxac-parallax-text-solid[data-depth="2"] {
  color: color-mix(in oklab, var(--mxac-parallax-text-fill) 22%, var(--mxac-parallax-text-left));
}
.mxac-root .mxac-parallax-text-outline {
  color: transparent;
  -webkit-text-stroke: max(1.2px, 0.022em) var(--mxac-parallax-text-line);
}
.mxac-root .mxac-parallax-text-outline[data-depth="1"] { opacity: 0.42; }
.mxac-root .mxac-parallax-text-outline[data-depth="2"] { opacity: 0.18; }
/* Giant faint rows painted on the walls, far behind the words. */
.mxac-root .mxac-parallax-text-ghost {
  position: absolute;
  inset: -40cqh -30cqw;
  display: flex;
  flex-direction: column;
  justify-content: center;
  font-size: min(36cqh, 42cqw);
  line-height: 1;
  opacity: 0.09;
  will-change: transform;
}
.mxac-root .mxac-parallax-text-ghost span {
  display: block;
}
.mxac-root .mxac-parallax-text-ghost span:nth-child(even) {
  margin-inline-start: -0.9em;
}
.mxac-root .mxac-parallax-text-pane-left .mxac-parallax-text-ghost {
  color: var(--mxac-parallax-text-fill);
}
.mxac-root .mxac-parallax-text-pane-right .mxac-parallax-text-ghost {
  color: var(--mxac-parallax-text-line);
  opacity: 0.055;
}
/* Light falls on the left wall, the right one starts in shade. */
.mxac-root .mxac-parallax-text-light {
  position: absolute;
  inset: 0;
  background: linear-gradient(100deg, rgba(255, 255, 255, 0) 20%, rgba(255, 255, 255, 0.5) 100%);
}
.mxac-root .mxac-parallax-text-shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, rgba(0, 0, 0, 0.42), rgba(0, 0, 0, 0.12) 12cqw, transparent 34cqw);
}
.mxac-root .mxac-parallax-text-edge {
  position: absolute;
  inset: 0 auto 0 0;
  width: max(1px, 0.25cqmin);
  background: color-mix(in srgb, var(--mxac-parallax-text-left) 75%, #fff);
}
`,
};

/** Words that run around a moving corner: solid on the lit wall, outlined on the dark one. */
export function ParallaxText({
  text = "OTHER SIDE",
  fillColor = "#ff4a2b",
  outlineColor = "#ffc9ae",
  leftBackground = "#ffe2d1",
  rightBackground = "#2b1259",
  angle = 11,
  strength = 1,
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: ParallaxTextProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const speedValue = toNumber(speed, 1, 0, 4);
  const angleValue = toNumber(angle, 11, 0, 20);
  const strengthValue = toNumber(strength, 1, 0, 2);
  const stopped = useMotionPaused(paused, respectReducedMotion) || speedValue === 0;
  useFitText(stageRef, SLUG, text, FIT);

  const scene = useRef({
    ...idleView(START_TIME),
    time: START_TIME,
    hold: 0,
    pointer: null as View | null,
  });

  const paint = () => {
    const stage = stageRef.current;
    if (!stage) return;
    const move = sceneTransforms(scene.current, angleValue, strengthValue);
    for (const node of stage.querySelectorAll<HTMLElement>("[data-part]")) {
      const part = node.dataset.part as Exclude<keyof typeof move, "layer"> | "layer";
      node.style.transform =
        part === "layer"
          ? move.layer(Number(node.dataset.depth), Number(node.dataset.side))
          : move[part];
    }
  };

  const step = () => {
    const state = scene.current;
    if (!state.pointer && state.hold > 0) {
      state.hold -= 1;
      return;
    }
    if (!state.pointer) state.time += 1;
    const target = state.pointer ?? idleView(state.time);
    const ease = state.pointer ? 0.085 : 0.05;
    const dx = target.x - state.x;
    const dy = target.y - state.y;
    if (Math.abs(dx) + Math.abs(dy) < 0.0005) return;
    state.x += dx * ease;
    state.y += dy * ease;
    paint();
  };
  useVisibleLoop(stageRef, step, { moving: !stopped, speed: speedValue });

  const live = useLatest({ paint, jump: stopped && !paused });

  // Covers the start values React writes again for new props, also while nothing moves.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when one of them changed
  useEffect(() => live.current.paint(), [live, angleValue, strengthValue, text]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const state = scene.current;
    const settle = () => {
      if (!live.current.jump) return;
      // With reduced motion the divider goes straight to the pointer and stays there.
      if (state.pointer) Object.assign(state, state.pointer);
      live.current.paint();
    };
    let tapTimer: ReturnType<typeof setTimeout> | undefined;
    const move = (event: PointerEvent) => {
      clearTimeout(tapTimer);
      const rect = stage.getBoundingClientRect();
      state.pointer = {
        x: clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1),
        y: clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1),
      };
      settle();
    };
    const release = () => {
      state.pointer = null;
      state.hold = IDLE_STEPS;
    };
    const leave = (event: PointerEvent) => {
      clearTimeout(tapTimer);
      if (event.pointerType === "touch") tapTimer = setTimeout(release, TAP_MS);
      else release();
    };

    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerdown", move);
    stage.addEventListener("pointerleave", leave);
    stage.addEventListener("pointercancel", leave);
    return () => {
      clearTimeout(tapTimer);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerdown", move);
      stage.removeEventListener("pointerleave", leave);
      stage.removeEventListener("pointercancel", leave);
    };
  }, [live]);

  const words = splitWords(text);
  const phrase = `${words.join(" ")} `;
  const row = phrase.repeat(clamp(Math.ceil(26 / phrase.length), 1, 26));
  const start = sceneTransforms(idleView(START_TIME), angleValue, strengthValue);

  const wall = (side: -1 | 1) => (
    <div
      className="mxac-parallax-text-plane"
      data-part={side < 0 ? "left" : "right"}
      style={{ transform: side < 0 ? start.left : start.right }}
    >
      <div
        className="mxac-parallax-text-ghost"
        data-part={side < 0 ? "ghostLeft" : "ghostRight"}
        style={{ transform: side < 0 ? start.ghostLeft : start.ghostRight }}
      >
        {GHOST_ROWS.map((index) => (
          <span key={index}>{row}</span>
        ))}
      </div>
      {[...ECHOES, 0].map((depth) => (
        <div
          className={cx(
            "mxac-parallax-text-layer",
            side < 0 ? "mxac-parallax-text-solid" : "mxac-parallax-text-outline",
          )}
          data-part="layer"
          data-depth={depth}
          data-side={side}
          key={depth}
          style={{ transform: start.layer(depth, side) }}
        >
          {words.map((word, index) => (
            <span
              className="mxac-parallax-text-word"
              // The solid front layer is the one the headline is measured from.
              data-word={side < 0 && depth === 0 ? "" : undefined}
              key={index}
            >
              {word}
            </span>
          ))}
        </div>
      ))}
    </div>
  );

  return (
    <EffectRoot
      {...rest}
      defaultHeight={380}
      label={text.trim() || "Parallax text"}
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-parallax-text-fill": fillColor,
        "--mxac-parallax-text-line": outlineColor,
        "--mxac-parallax-text-left": leftBackground,
        "--mxac-parallax-text-right": rightBackground,
      }}
    >
      <div
        ref={stageRef}
        className="mxac-parallax-text mxac-follows-pointer"
        style={estimateFit(SLUG, text, FIT) as CSSProperties}
      >
        <div className="mxac-parallax-text-pane mxac-parallax-text-pane-left">
          <div className="mxac-parallax-text-light" />
          {wall(-1)}
        </div>
        <div
          className="mxac-parallax-text-pane mxac-parallax-text-pane-right"
          data-part="fold"
          style={{ transform: start.fold }}
        >
          <div className="mxac-parallax-text-shade" />
          {wall(1)}
          <div className="mxac-parallax-text-edge" />
        </div>
      </div>
    </EffectRoot>
  );
}
