"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useRef,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { estimateFit, type FitBox, splitWords, useFitText } from "../core/fitText";
import { useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import { observeResize } from "../core/observe";
import type { BaseProps, SpeedProps } from "../core/types";
import { type Point, toNumber } from "../core/utils";
import { createShadowCaster, type ShadowCaster } from "./LightShadowTextCaster";
import { styles } from "./LightShadowTextStyles";

export interface LightShadowTextProps extends BaseProps, SpeedProps {
  /** The words mounted on the wall. @default "Shadow" */
  text?: string;
  /** Colour of the letters. @default "#f7f4ee" */
  textColor?: string;
  /** Colour of the wall. @default "#808085" */
  wallColor?: string;
  /** Colour of the light. @default "#fff3dc" */
  lightColor?: string;
  /** How far the letters stand off the wall, which sets the length of the shadow (0–2). @default 1 */
  depth?: number;
  /** Width of the soft edge the shadow grows with distance (0–2). @default 1 */
  softness?: number;
  /** Where the lamp hangs at first, as fractions of the box. @default { x: 0.17, y: 0.24 } */
  defaultPosition?: Point;
  /** Controlled lamp position, as fractions of the box. Turns the idle swing off. */
  position?: Point;
  /** Called with the new position (fractions of the box) when the user moves the lamp. */
  onPositionChange?: (position: Point) => void;
  /** Accessible name of the lamp. @default "Lamp. Use the arrow keys to move it." */
  lampLabel?: string;
}

const SLUG = "light-shadow-text";
const START: Point = { x: 0.17, y: 0.24 };
const KEY_STEP = 0.05;
const FIT: FitBox = { wide: 70, tall: 60, largest: 46, lineHeight: 1.1 };

interface Scene {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  /** Where the cord leaves the ceiling. It trails behind the lamp. */
  hook: number;
  frame: number;
  phase: number;
  /** False once the user has taken the lamp. */
  idle: boolean;
  home: Point;
}

const place = ({ x, y }: Point): Point => ({
  x: toNumber(x, START.x, 0.02, 0.98),
  y: toNumber(y, START.y, 0.08, 0.95),
});

function cordPath({ x, y, hook }: Pick<Scene, "x" | "y" | "hook">): string {
  const top = Math.max(0, y - 0.03);
  const n = (value: number) => value.toFixed(4);
  return `M${n(hook)} -0.02 C${n(hook)} ${n(top * 0.5)} ${n(x + (hook - x) * 0.3)} ${n(top * 0.6)} ${n(x)} ${n(top)}`;
}

/** Thin letters on a wall, lit by a small bulb you can drag; they throw a long soft shadow. */
export function LightShadowText({
  text = "Shadow",
  textColor = "#f7f4ee",
  wallColor = "#808085",
  lightColor = "#fff3dc",
  depth = 1,
  softness = 1,
  defaultPosition = START,
  position,
  onPositionChange,
  lampLabel = "Lamp. Use the arrow keys to move it.",
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: LightShadowTextProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const wordsRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cordRef = useRef<SVGPathElement>(null);
  const casterRef = useRef<ShadowCaster | null>(null);
  const dragRef = useRef<{ id: number; dx: number; dy: number } | null>(null);
  const speedValue = toNumber(speed, 1, 0, 4);
  const depthValue = toNumber(depth, 1, 0, 2);
  const softnessValue = toNumber(softness, 1, 0, 2);
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const start = place(position ?? defaultPosition);
  useFitText(wordsRef, SLUG, text, FIT);

  const sceneRef = useRef<Scene | null>(null);
  sceneRef.current ??= {
    ...start,
    targetX: start.x,
    targetY: start.y,
    hook: start.x,
    frame: 0,
    phase: 0,
    idle: position === undefined,
    home: start,
  };
  const scene = sceneRef as { current: Scene };

  const draw = (withShadow = true) => {
    const stage = stageRef.current;
    if (!stage) return;
    const { x, y, hook } = scene.current;
    const lean = ((hook - x) * stage.clientWidth) / Math.max(1, y * stage.clientHeight);
    stage.style.setProperty("--mxac-light-shadow-text-x", x.toFixed(4));
    stage.style.setProperty("--mxac-light-shadow-text-y", y.toFixed(4));
    stage.style.setProperty(
      "--mxac-light-shadow-text-tilt",
      `${(Math.atan(lean) * 40).toFixed(2)}deg`,
    );
    cordRef.current?.setAttribute("d", cordPath(scene.current));
    if (withShadow) casterRef.current?.cast({ x, y, depth: depthValue, softness: softnessValue });
  };
  const live = useLatest({ draw, stopped, position, onPositionChange });

  const step = () => {
    const state = scene.current;
    if (state.idle) {
      state.phase += 0.0075 * speedValue;
      // An ellipse through the starting point, over to the far side of the word and back.
      state.targetX = 0.5 + (state.home.x - 0.5) * Math.cos(state.phase);
      state.targetY = state.home.y + 0.07 * Math.sin(state.phase * 2);
    }
    const ease = dragRef.current ? 0.34 : 0.1;
    const moveX = (state.targetX - state.x) * ease;
    const moveY = (state.targetY - state.y) * ease;
    const pull = (state.x - state.hook) * 0.05;
    if (Math.abs(moveX) + Math.abs(moveY) + Math.abs(pull) < 0.00004) return;
    state.x += moveX;
    state.y += moveY;
    state.hook += pull;
    state.frame += 1;
    // The slow idle swing does not need a new shadow in every frame; nobody can tell.
    draw(!state.idle || state.frame % 2 === 0);
  };
  useVisibleLoop(stageRef, step, { moving: !stopped });

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new text needs a new silhouette
  useEffect(() => {
    const canvas = canvasRef.current;
    const words = wordsRef.current;
    if (!canvas || !words) return undefined;
    casterRef.current = createShadowCaster(canvas, words);
    const resize = () => {
      casterRef.current?.resize();
      live.current.draw();
    };
    resize();
    const stopResize = observeResize(words, resize);
    const stopStage = observeResize(canvas, resize);
    return () => {
      stopResize();
      stopStage();
      casterRef.current = null;
    };
  }, [live, text]);

  // Redraw for props the loop does not see while it rests.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when a drawn value changed
  useEffect(() => {
    live.current.draw();
  }, [live, depthValue, softnessValue]);

  const settle = (next: Point) => {
    const state = scene.current;
    state.idle = false;
    state.targetX = next.x;
    state.targetY = next.y;
    if (!live.current.stopped) return;
    // Nothing glides while motion is off: the lamp is simply there.
    state.x = next.x;
    state.y = next.y;
    state.hook = next.x;
    live.current.draw();
  };

  const controlledX = position?.x;
  const controlledY = position?.y;
  // biome-ignore lint/correctness/useExhaustiveDependencies: follows the two numbers only
  useEffect(() => {
    if (controlledX === undefined || controlledY === undefined) return;
    settle(place({ x: controlledX, y: controlledY }));
  }, [controlledX, controlledY]);

  const moveLamp = (next: Point) => {
    const placed = place(next);
    if (position === undefined) settle(placed);
    onPositionChange?.(placed);
  };

  const pointerAt = (event: ReactPointerEvent<HTMLDivElement>): Point => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / Math.max(1, rect.width),
      y: (event.clientY - rect.top) / Math.max(1, rect.height),
    };
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    const at = pointerAt(event);
    const { x, y } = scene.current;
    const onLamp = (event.target as Element).closest("button") !== null;
    dragRef.current = {
      id: event.pointerId,
      dx: onLamp ? x - at.x : 0,
      dy: onLamp ? y - at.y : 0,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.dataset.dragging = "true";
    moveLamp({ x: at.x + dragRef.current.dx, y: at.y + dragRef.current.dy });
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (drag?.id !== event.pointerId) return;
    const at = pointerAt(event);
    moveLamp({ x: at.x + drag.dx, y: at.y + drag.dy });
  };
  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.id !== event.pointerId) return;
    dragRef.current = null;
    delete event.currentTarget.dataset.dragging;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = event.shiftKey ? KEY_STEP / 5 : KEY_STEP;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    const state = scene.current;
    // From the target, so quick presses add up; the idle path is left where the lamp is now.
    const from = state.idle ? state : { x: state.targetX, y: state.targetY };
    moveLamp({ x: from.x + move[0], y: from.y + move[1] });
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      defaultRole="group"
      label={text.trim() || "Light and shadow"}
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-light-shadow-text-ink": textColor,
        "--mxac-light-shadow-text-wall": wallColor,
        "--mxac-light-shadow-text-light": lightColor,
        "--mxac-light-shadow-text-x": start.x,
        "--mxac-light-shadow-text-y": start.y,
      }}
    >
      <div
        ref={stageRef}
        className="mxac-light-shadow-text mxac-follows-pointer"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
      >
        <div className="mxac-light-shadow-text-dark" aria-hidden="true" />
        <div className="mxac-light-shadow-text-glow" aria-hidden="true" />
        <div className="mxac-light-shadow-text-plaster" aria-hidden="true" />
        <canvas ref={canvasRef} className="mxac-light-shadow-text-shadow" />
        <div
          ref={wordsRef}
          className="mxac-light-shadow-text-words"
          style={estimateFit(SLUG, text, FIT) as CSSProperties}
        >
          {splitWords(text).map((word, index) => (
            <span className="mxac-light-shadow-text-word" data-word="" key={index}>
              {word}
            </span>
          ))}
        </div>
        <div
          className="mxac-light-shadow-text-dark mxac-light-shadow-text-dim"
          aria-hidden="true"
        />
        <svg
          className="mxac-light-shadow-text-cord"
          viewBox="0 0 1 1"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <path ref={cordRef} d={cordPath({ ...start, hook: start.x })} />
        </svg>
        <button
          type="button"
          className="mxac-light-shadow-text-lamp"
          aria-label={lampLabel}
          onKeyDown={onKeyDown}
        >
          <svg
            className="mxac-light-shadow-text-bulb"
            viewBox="0 0 26 44"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M9 0h8v4h2v9H7V4h2z" fill="#1b1b1f" />
            <path d="M8 6.5h10M8 9.5h10" stroke="#5c5c63" strokeWidth="1" />
            <path
              d="M8.5 13h9c.4 4 6.5 7.600 6.500 15.500A11 11 0 0 1 2 28.500C2 20.600 8.100 17 8.500 13z"
              fill="#fffdf6"
            />
            <path
              d="M9.500 29l2-5 1.500 4 1.500-4 2 5"
              fill="none"
              stroke="var(--mxac-light-shadow-text-light)"
              strokeWidth="1.400"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </EffectRoot>
  );
}
