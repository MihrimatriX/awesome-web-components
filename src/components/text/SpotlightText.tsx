"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { estimateFit, type FitBox, splitWords, useFitText } from "../core/fitText";
import { useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import type { BaseProps, SpeedProps } from "../core/types";
import { clamp, toNumber } from "../core/utils";

export interface SpotlightTextProps extends BaseProps, SpeedProps {
  /** The headline. Best with one to three words; longer text wraps into lines. @default "SPOTLIGHT" */
  text?: string;
  /** Different words to show inside the light only. Defaults to `text`. */
  revealText?: string;
  /** Colour of the light disc. @default "#ffffff" */
  color?: string;
  /** Colour of the letters inside the light. @default "#0b0b0d" */
  inkColor?: string;
  /** Wall colour. The unlit letters are a slightly lighter shade of it. @default "#232326" */
  background?: string;
  /** Size of the light (0.5–2). @default 1 */
  size?: number;
  /** How far the light trails behind the pointer: 0 sticks to it, 1 floats after it. @default 0.7 */
  smoothing?: number;
}

const SLUG = "spotlight-text";
const REST = { x: 0.7, y: 0.5 };
const DRIFT_X = 0.36;
/** Phase at which the drift path passes through `REST`. */
const DRIFT_START = Math.asin((REST.x - 0.5) / DRIFT_X);
/** Steps (60 per second) to wait after the pointer left before drifting again. */
const IDLE_STEPS = 110;
const PRESS_SCALE = 1.45;
const FIT: FitBox = { wide: 90, tall: 84, largest: 52 };

const styles = {
  id: SLUG,
  css: `
.mxac-root .mxac-spotlight-text {
  --mxac-spotlight-text-r: calc(min(35cqh, 25cqw) * var(--mxac-spotlight-text-size) * var(--mxac-spotlight-text-press, 1));
  --mxac-spotlight-text-at: calc(var(--mxac-spotlight-text-x) * 100%) calc(var(--mxac-spotlight-text-y) * 100%);
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--mxac-spotlight-text-wall);
  cursor: none;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-spotlight-text[data-held="true"] {
  cursor: auto;
}
.mxac-root .mxac-spotlight-text-halo,
.mxac-root .mxac-spotlight-text-words,
.mxac-root .mxac-spotlight-text-lens {
  position: absolute;
  inset: 0;
}
.mxac-root .mxac-spotlight-text-halo {
  background:
    radial-gradient(
      circle at var(--mxac-spotlight-text-at),
      var(--mxac-spotlight-text-light) calc(var(--mxac-spotlight-text-r) * 0.97),
      transparent calc(var(--mxac-spotlight-text-r) * 1.22)
    ),
    radial-gradient(
      circle at var(--mxac-spotlight-text-at),
      var(--mxac-spotlight-text-light) 0,
      transparent calc(var(--mxac-spotlight-text-r) * 2.6)
    );
  opacity: 0.2;
}
.mxac-root .mxac-spotlight-text-vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at center, transparent 35%, rgba(0, 0, 0, 0.42) 100%);
}
.mxac-root .mxac-spotlight-text-words {
  display: flex;
  flex-wrap: wrap;
  align-content: center;
  align-items: center;
  justify-content: center;
  gap: 0 0.3em;
  padding: 0 3cqw;
  font-family: "Arial Black", "Helvetica Neue", "Segoe UI Black", "Roboto", Arial, system-ui, sans-serif;
  font-size: var(--mxac-spotlight-text-fit);
  font-weight: 900;
  line-height: 1;
  white-space: nowrap;
}
.mxac-root .mxac-spotlight-text-word {
  display: inline-block;
  letter-spacing: -0.045em;
  /* The tracking after the last letter would push the word off centre. */
  margin-right: -0.045em;
}
.mxac-root .mxac-spotlight-text-dark {
  background:
    radial-gradient(
      circle at var(--mxac-spotlight-text-at),
      color-mix(in srgb, var(--mxac-spotlight-text-light) 50%, transparent) calc(var(--mxac-spotlight-text-r) * 0.9),
      rgba(255, 255, 255, 0.1) calc(var(--mxac-spotlight-text-r) * 2.1)
    );
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.mxac-root .mxac-spotlight-text-lens {
  background: var(--mxac-spotlight-text-light);
  color: var(--mxac-spotlight-text-ink);
  clip-path: circle(var(--mxac-spotlight-text-r) at var(--mxac-spotlight-text-at));
}
@media (forced-colors: active) {
  .mxac-root .mxac-spotlight-text-dark {
    forced-color-adjust: none;
  }
}
`,
};

function Words({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useFitText(ref, SLUG, text, FIT);
  return (
    <div
      ref={ref}
      className={`mxac-spotlight-text-words ${className ?? ""}`}
      style={estimateFit(SLUG, text, FIT) as CSSProperties}
    >
      {splitWords(text).map((word, index) => (
        <span className="mxac-spotlight-text-word" data-word="" key={index}>
          {word}
        </span>
      ))}
    </div>
  );
}

/** A huge word, barely visible on a dark wall, until a round spotlight turns it black on white. */
export function SpotlightText({
  text = "SPOTLIGHT",
  revealText,
  color = "#ffffff",
  inkColor = "#0b0b0d",
  background = "#232326",
  size = 1,
  smoothing = 0.7,
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: SpotlightTextProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const speedValue = toNumber(speed, 1, 0, 4);
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const lag = toNumber(smoothing, 0.7, 0, 1);
  const light = useRef({
    ...REST,
    targetX: REST.x,
    targetY: REST.y,
    press: 1,
    pressed: false,
    phase: DRIFT_START,
    /** Steps left before the drift takes over; Infinity while a pointer is here. */
    hold: 0,
  });

  const paint = () => {
    const stage = stageRef.current;
    if (!stage) return;
    const { x, y, press } = light.current;
    stage.style.setProperty("--mxac-spotlight-text-x", x.toFixed(4));
    stage.style.setProperty("--mxac-spotlight-text-y", y.toFixed(4));
    stage.style.setProperty("--mxac-spotlight-text-press", press.toFixed(3));
  };

  const step = () => {
    const state = light.current;
    if (state.hold > 0) {
      state.hold -= 1;
    } else {
      state.phase += 0.011 * speedValue;
      state.targetX = 0.5 + DRIFT_X * Math.sin(state.phase);
      state.targetY = 0.5 + 0.11 * Math.sin((state.phase - DRIFT_START) * 2);
    }
    const ease = 0.035 + 0.965 * (1 - lag) ** 2;
    const moveX = (state.targetX - state.x) * ease;
    const moveY = (state.targetY - state.y) * ease;
    const grow = ((state.pressed ? PRESS_SCALE : 1) - state.press) * 0.14;
    if (Math.abs(moveX) + Math.abs(moveY) < 0.00005 && Math.abs(grow) < 0.0005) return;
    state.x += moveX;
    state.y += moveY;
    state.press += grow;
    paint();
  };
  // Speed only scales the drift: a slow demo should still follow the pointer promptly.
  useVisibleLoop(stageRef, step, { moving: !stopped });

  // With reduced motion the light still answers the pointer, just without gliding.
  const live = useLatest({ jump: stopped && !paused, paint });
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const state = light.current;

    const aim = (event: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      state.targetX = clamp((event.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
      state.targetY = clamp((event.clientY - rect.top) / Math.max(1, rect.height), 0, 1);
      state.hold = Number.POSITIVE_INFINITY;
      if (!live.current.jump) return;
      state.x = state.targetX;
      state.y = state.targetY;
      live.current.paint();
    };
    const press = (event: PointerEvent) => {
      aim(event);
      state.pressed = event.button === 0;
    };
    const release = () => {
      state.pressed = false;
    };
    const leave = () => {
      release();
      state.hold = IDLE_STEPS;
    };

    stage.addEventListener("pointermove", aim);
    stage.addEventListener("pointerdown", press);
    stage.addEventListener("pointerup", release);
    stage.addEventListener("pointerleave", leave);
    stage.addEventListener("pointercancel", leave);
    return () => {
      stage.removeEventListener("pointermove", aim);
      stage.removeEventListener("pointerdown", press);
      stage.removeEventListener("pointerup", release);
      stage.removeEventListener("pointerleave", leave);
      stage.removeEventListener("pointercancel", leave);
    };
  }, [live]);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label={
        [...new Set([text, revealText])].filter((part) => part?.trim()).join(". ") || "Spotlight"
      }
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-spotlight-text-light": color,
        "--mxac-spotlight-text-ink": inkColor,
        "--mxac-spotlight-text-wall": background,
        "--mxac-spotlight-text-size": toNumber(size, 1, 0.5, 2),
        "--mxac-spotlight-text-x": REST.x,
        "--mxac-spotlight-text-y": REST.y,
      }}
    >
      <div
        ref={stageRef}
        className="mxac-spotlight-text mxac-follows-pointer"
        data-held={Boolean(paused)}
      >
        <div className="mxac-spotlight-text-halo" />
        <div className="mxac-spotlight-text-vignette" />
        <Words text={text} className="mxac-spotlight-text-dark" />
        <div className="mxac-spotlight-text-lens">
          <Words text={revealText || text} />
        </div>
      </div>
    </EffectRoot>
  );
}
