"use client";

import {
  type CSSProperties,
  type ReactNode,
  type RefObject,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useLatest, useMotionPaused } from "../core/hooks";
import { Icon, type IconName } from "../core/icons";
import { type Loop, runLoop } from "../core/loop";
import { observeResize, observeVisibility } from "../core/observe";
import type { BaseProps } from "../core/types";
import { clamp, type Point, renderBudget, toNumber } from "../core/utils";
import {
  type Burst,
  type ClickSparkVariant,
  createBurst,
  drawBurst,
  VARIANTS,
} from "./ClickSparkBursts";

export type { ClickSparkVariant };

export interface ClickSparkProps extends Omit<BaseProps, "color"> {
  /** What every click sets off. @default "party" */
  variant?: ClickSparkVariant;
  /** Colours of the pieces. @default ["#ff3d71", "#ffb300", "#00b894", "#2f7bff", "#8b3dff"] */
  colors?: string[];
  /** Size of a burst. @default 1 */
  size?: number;
  /** Multiplier for the number of pieces. @default 1 */
  amount?: number;
  /**
   * Clicks by itself until someone clicks for real.
   * Defaults to on for the built-in scene and off for your own `children`.
   */
  autoPlay?: boolean;
  /** Any CSS background. Defaults to none around your own `children`. */
  background?: string;
  /** The content the sparks fly over. It stays fully usable. Without it a small scene is shown. */
  children?: ReactNode;
}

const DEFAULT_COLORS = ["#ff3d71", "#ffb300", "#00b894", "#2f7bff", "#8b3dff"];
const DEFAULT_BACKGROUND =
  "radial-gradient(ellipse 60% 75% at 12% 12%, #ffe3c2, transparent 70%), radial-gradient(ellipse 60% 80% at 92% 96%, #ffd0df, transparent 70%), radial-gradient(ellipse 50% 60% at 88% 4%, #e6dcff, transparent 70%), #fff8ef";
/** A page that is clicked wildly still draws a bounded number of pieces. */
const MAX_BURSTS = 12;
const BEAT_MS = 900;
const TRAVEL_MS = 480;

const styles = {
  id: "click-spark",
  css: `
.mxac-root .mxac-click-spark {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--mxac-click-spark-background);
}
.mxac-root .mxac-click-spark-content {
  position: absolute;
  inset: 0;
  overflow: auto;
  scrollbar-width: thin;
}
.mxac-root .mxac-click-spark-layer {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  max-width: none;
  pointer-events: none;
}
.mxac-root .mxac-click-spark-ghost {
  position: absolute;
  left: 0;
  top: 0;
  width: clamp(22px, 7cqmin, 40px);
  height: clamp(22px, 7cqmin, 40px);
  transform: translate(calc(var(--mxac-click-spark-x) * 100cqw), calc(var(--mxac-click-spark-y) * 100cqh));
  transition: transform ${TRAVEL_MS}ms cubic-bezier(0.5, 0, 0.15, 1);
  pointer-events: none;
}
.mxac-root .mxac-click-spark-ghost svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  /* The tip of the arrow sits on the point that is clicked. */
  transform-origin: 0 0;
  transition: transform 220ms cubic-bezier(0.2, 1.7, 0.4, 1);
  filter: drop-shadow(0 3px 4px rgba(43, 26, 61, 0.28));
}
.mxac-root .mxac-click-spark-ghost[data-pressed] svg {
  transform: scale(0.78);
  transition-duration: 70ms;
}
.mxac-root .mxac-click-spark-scene {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: safe center;
  min-height: 100%;
  gap: 1.15em;
  padding: 1em;
  color: #2b1a3d;
  cursor: pointer;
  font-family: "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif;
  font-size: clamp(9px, min(2.9cqw, 4.9cqh), 34px);
  text-align: center;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-click-spark-title {
  margin: 0;
  padding: 0;
  font: inherit;
  font-size: 4.5em;
  font-weight: 800;
  line-height: 0.96;
  letter-spacing: -0.045em;
  text-wrap: balance;
  color: inherit;
}
.mxac-root .mxac-click-spark-text {
  margin: 0;
  padding: 0;
  font: inherit;
  font-size: max(11px, 1.12em);
  line-height: 1.35;
  color: #6d5a80;
}
.mxac-root .mxac-click-spark-row {
  display: flex;
  gap: 0.9em;
  margin-top: 0.35em;
}
.mxac-root .mxac-click-spark-button {
  display: grid;
  place-items: center;
  width: max(34px, 3.5em);
  height: max(34px, 3.5em);
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 34%;
  background: #fff;
  appearance: none;
  color: #2b1a3d;
  font: inherit;
  cursor: pointer;
  box-shadow:
    0 0.1em 0 rgba(43, 26, 61, 0.05),
    0 0.55em 1.3em rgba(97, 52, 130, 0.14);
  transition:
    transform 320ms cubic-bezier(0.2, 1.8, 0.4, 1),
    background-color 200ms,
    color 200ms;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-click-spark-button:active {
  transform: scale(0.9);
  transition-duration: 80ms;
}
.mxac-root .mxac-click-spark-button:focus-visible {
  outline: 3px solid #2b1a3d;
  outline-offset: 3px;
}
.mxac-root .mxac-click-spark-button[aria-pressed="true"] {
  background: var(--mxac-click-spark-tint);
  color: #fff;
}
.mxac-root .mxac-click-spark-button svg {
  width: 1.65em;
  height: 1.65em;
}
.mxac-root .mxac-click-spark-button[aria-pressed="true"] svg path {
  fill: currentColor;
}
@container (max-width: 420px) and (min-height: 420px) {
  .mxac-root .mxac-click-spark-scene {
    font-size: clamp(9px, min(4cqw, 4cqh), 34px);
  }
}
@container (max-height: 200px) {
  .mxac-root .mxac-click-spark-text {
    display: none;
  }
}
`,
};

const ACTIONS: ReadonlyArray<{ icon: IconName; label: string; tint: string }> = [
  { icon: "heart", label: "Like", tint: "#e0245e" },
  { icon: "star", label: "Save as favourite", tint: "#c47a00" },
  { icon: "bell", label: "Notify me", tint: "#2a66e8" },
];

interface SceneHandle {
  button: (index: number) => HTMLButtonElement | null;
  toggle: (index: number) => void;
}

/** What is shown when no `children` are passed: something worth clicking. */
function DemoScene({ handle }: { handle: RefObject<SceneHandle | null> }) {
  const [pressed, setPressed] = useState<readonly boolean[]>([false, false, false]);
  const rowRef = useRef<HTMLDivElement>(null);
  const toggle = (index: number) =>
    setPressed((now) => now.map((on, i) => (i === index ? !on : on)));
  useImperativeHandle(handle, () => ({
    button: (index) => rowRef.current?.querySelectorAll("button")[index] ?? null,
    toggle,
  }));

  return (
    <div className="mxac-click-spark-scene">
      <p className="mxac-click-spark-title">Click anywhere.</p>
      <p className="mxac-click-spark-text">Every tap deserves a little celebration.</p>
      <div ref={rowRef} className="mxac-click-spark-row">
        {ACTIONS.map(({ icon, label, tint }, index) => (
          <button
            key={icon}
            type="button"
            className="mxac-click-spark-button"
            aria-label={label}
            aria-pressed={pressed[index]}
            style={{ "--mxac-click-spark-tint": tint } as CSSProperties}
            onClick={() => toggle(index)}
          >
            <Icon name={icon} />
          </button>
        ))}
      </div>
    </div>
  );
}

/** Where the automatic clicks land: a share of the box, or one of the scene's buttons. */
const ROUTE: ReadonlyArray<Point & { button?: number }> = [
  { x: 0.2, y: 0.3 },
  { x: 0.79, y: 0.33 },
  { x: 0.42, y: 0.72, button: 0 },
  { x: 0.16, y: 0.74 },
  { x: 0.5, y: 0.22 },
  { x: 0.58, y: 0.72, button: 2 },
  { x: 0.84, y: 0.7 },
  { x: 0.5, y: 0.72, button: 1 },
];
/** The frozen moments of a component that holds still, clear of the words in the middle. */
const STILL: ReadonlyArray<Point & { age: number }> = [
  { x: 0.14, y: 0.76, age: 21 },
  { x: 0.86, y: 0.74, age: 13 },
  { x: 0.5, y: 0.06, age: 30 },
];

/** Every click or tap sets off a small firework of rings, rays and confetti over your content. */
export function ClickSpark({
  variant = "party",
  colors = DEFAULT_COLORS,
  size = 1,
  amount = 1,
  autoPlay,
  background,
  children,
  paused,
  respectReducedMotion,
  ...rest
}: ClickSparkProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const ownScene = children === undefined || children === null;
  const demo = autoPlay ?? ownScene;
  const [used, setUsed] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<SceneHandle | null>(null);
  const burstsRef = useRef<Burst[]>([]);
  const loopRef = useRef<Loop | null>(null);
  const redrawRef = useRef<(() => void) | null>(null);
  const pressTimers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const routeAt = useRef(0);
  /** The bursts on show are the frozen picture, which follows the size of the box. */
  const posedRef = useRef(false);

  const usable = colors.filter(Boolean);
  const live = useLatest({
    variant: VARIANTS.includes(variant) ? variant : "party",
    colors: usable.length > 0 ? usable : DEFAULT_COLORS,
    size: toNumber(size, 1, 0.2, 4),
    amount: toNumber(amount, 1, 0, 4),
    stopped,
  });

  const spark = (x: number, y: number, age = 0) => {
    const stage = stageRef.current;
    if (!stage) return;
    const bursts = burstsRef.current;
    if (bursts.length >= MAX_BURSTS) bursts.shift();
    const short = Math.min(stage.clientWidth, stage.clientHeight);
    const burst = createBurst(x, y, {
      ...live.current,
      reach: clamp(short * 0.29, 46, 150) * live.current.size,
    });
    burst.age = age;
    bursts.push(burst);
    loopRef.current?.wake();
  };
  const sparkRef = useLatest(spark);
  const pose = () => {
    const stage = stageRef.current;
    if (!stage) return;
    burstsRef.current = [];
    for (const { x, y, age } of STILL) {
      spark(x * stage.clientWidth, y * stage.clientHeight, age);
    }
    redrawRef.current?.();
  };
  const poseRef = useLatest(pose);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!stage || !canvas || !ctx) return undefined;

    let visible = false;
    let built: { width: number; height: number } | null = null;
    let lastClick = Number.NEGATIVE_INFINITY;
    const render = () => {
      ctx.clearRect(0, 0, stage.clientWidth, stage.clientHeight);
      for (const burst of burstsRef.current) drawBurst(ctx, burst);
    };
    const resize = () => {
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      if (width === 0 || height === 0) return;
      // Sparks in flight, or frozen by a pause, stay over the content they belong to.
      for (const burst of built ? burstsRef.current : []) {
        burst.x *= width / built!.width;
        burst.y *= height / built!.height;
      }
      built = { width, height };
      const { dpr } = renderBudget("auto", width, height);
      const wide = Math.round(width * dpr);
      const tall = Math.round(height * dpr);
      if (canvas.width === wide && canvas.height === tall) return;
      canvas.width = wide;
      canvas.height = tall;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (posedRef.current) poseRef.current();
      else render();
    };
    const step = () => {
      for (const burst of burstsRef.current) burst.age += 1;
      burstsRef.current = burstsRef.current.filter((burst) => burst.age < burst.life);
    };
    resize();
    const loop = runLoop(step, {
      // No frames at all between clicks.
      isActive: () => visible && !live.current.stopped && burstsRef.current.length > 0,
      render,
      warmup: 0,
    });
    loopRef.current = loop;
    redrawRef.current = render;
    const stopVisibility = observeVisibility(canvas, (isVisible) => {
      visible = isVisible;
      if (visible) loop.wake();
    });
    const stopResize = observeResize(stage, resize);

    // Captured, so content that stops its clicks from bubbling still sparks.
    const onClick = (event: MouseEvent) => {
      // A click on a label is followed by one on its input: that is a single press.
      if (event.timeStamp - lastClick < 30) return;
      lastClick = event.timeStamp;
      setUsed(true);
      if (live.current.stopped) return;
      const rect = stage.getBoundingClientRect();
      const zoom = rect.width / stage.clientWidth || 1;
      let { clientX, clientY } = event;
      if (event.detail === 0 && event.target instanceof Element) {
        // Pressed with the keyboard: there is no pointer position, so use the control itself.
        const box = event.target.getBoundingClientRect();
        clientX = box.left + box.width / 2;
        clientY = box.top + box.height / 2;
      }
      sparkRef.current((clientX - rect.left) / zoom, (clientY - rect.top) / zoom);
    };
    stage.addEventListener("click", onClick, true);

    return () => {
      stage.removeEventListener("click", onClick, true);
      stopVisibility();
      stopResize();
      loop.stop();
      loopRef.current = null;
      redrawRef.current = null;
    };
  }, [live, sparkRef, poseRef]);

  const playing = demo && !used;
  useEffect(() => {
    if (!stopped) {
      posedRef.current = false;
      loopRef.current?.wake();
    } else if (playing && burstsRef.current.length === 0) {
      posedRef.current = true;
      poseRef.current();
    }
  }, [stopped, playing, poseRef]);

  // The frozen picture shows other settings at once.
  const look = [variant, size, amount, ...usable].join("|");
  // biome-ignore lint/correctness/useExhaustiveDependencies: only the look matters here
  useEffect(() => {
    if (posedRef.current) poseRef.current();
  }, [look, poseRef]);

  useEffect(() => {
    const timers = pressTimers.current;
    if (!playing || stopped) return undefined;
    return () => {
      for (const timer of timers) clearTimeout(timer);
      timers.length = 0;
    };
  }, [playing, stopped]);

  const demoClick = () => {
    const stage = stageRef.current;
    const ghost = ghostRef.current;
    if (!stage || !ghost) return;
    const stop = ROUTE[routeAt.current % ROUTE.length]!;
    routeAt.current += 1;
    let { x, y } = stop;
    const button = stop.button === undefined ? null : sceneRef.current?.button(stop.button);
    if (button) {
      const box = button.getBoundingClientRect();
      const rect = stage.getBoundingClientRect();
      x = (box.left + box.width * 0.55 - rect.left) / rect.width;
      y = (box.top + box.height * 0.55 - rect.top) / rect.height;
    }
    ghost.style.setProperty("--mxac-click-spark-x", String(x));
    ghost.style.setProperty("--mxac-click-spark-y", String(y));
    pressTimers.current.length = 0;
    pressTimers.current.push(
      setTimeout(() => {
        ghost.toggleAttribute("data-pressed", true);
        sparkRef.current(x * stage.clientWidth, y * stage.clientHeight);
        if (button && stop.button !== undefined) sceneRef.current?.toggle(stop.button);
      }, TRAVEL_MS),
      setTimeout(() => ghost.toggleAttribute("data-pressed", false), TRAVEL_MS + 130),
    );
  };
  useDemoTimer(stageRef, demoClick, {
    playing: playing && !stopped,
    everyMs: BEAT_MS,
    firstMs: 380,
  });

  return (
    <EffectRoot
      {...rest}
      defaultHeight={380}
      label="Content that answers every click with a burst of confetti"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-click-spark-background": background ?? (ownScene ? DEFAULT_BACKGROUND : "none"),
      }}
    >
      <div ref={stageRef} className="mxac-click-spark">
        <div className="mxac-click-spark-content">
          {ownScene ? <DemoScene handle={sceneRef} /> : children}
        </div>
        <canvas ref={canvasRef} className="mxac-click-spark-layer" />
        {playing ? (
          <div
            ref={ghostRef}
            className="mxac-click-spark-ghost"
            aria-hidden="true"
            style={{ "--mxac-click-spark-x": 0.8, "--mxac-click-spark-y": 0.3 } as CSSProperties}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M0 0 L6.2 20.4 L10.3 12.6 L18.6 10.2 Z"
                fill="#fff"
                stroke="#2b1a3d"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        ) : null}
      </div>
    </EffectRoot>
  );
}
