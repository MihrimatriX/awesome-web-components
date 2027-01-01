"use client";

import { type KeyboardEvent, type PointerEvent, useEffect, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import { observeResize } from "../core/observe";
import type { BaseProps, InteractiveProps, SpeedProps } from "../core/types";
import { clamp, cx, toInt, toNumber } from "../core/utils";
import { CubeEngine, type CubeLook, FACES, START_PITCH, START_YAW } from "./PixelCubeEngine";

export interface PixelCubeProps extends BaseProps, SpeedProps, InteractiveProps {
  /** Cells along one edge of the cube (3–14). @default 8 */
  cells?: number;
  /** Share of the cells that are lit at any time (0.02–0.7). @default 0.16 */
  litRatio?: number;
  /** Colour of the lit cells. @default "#ffffff" */
  color?: string;
  /** Colour of about one lit cell in four. @default "#ffd29a" */
  accentColor?: string;
  /** Colour of the cube itself. @default "#1d2129" */
  cubeColor?: string;
  /** Backdrop colour. @default "#08090c" */
  background?: string;
}

interface Drag {
  id: number;
  x: number;
  y: number;
  time: number;
  travelled: number;
  yawSpeed: number;
  pitchSpeed: number;
  /** Cell point that was pressed, if the press hit the cube. */
  from: readonly [number, number, number] | null;
}

const CLICK_SLOP = 6;
/** Push an arrow key gives, and the degrees it turns the cube before it has worn off. */
const KEY_PUSH = 1.5;
const KEY_TURN = 37;

const styles = {
  id: "pixel-cube",
  css: `
.mxac-root .mxac-pixel-cube {
  position: absolute;
  inset: 0;
  overflow: hidden;
  /* 1em is the edge of the cube. */
  font-size: min(46cqh, 47cqw);
  background: var(--mxac-pixel-cube-background);
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  outline: none;
}
.mxac-root .mxac-pixel-cube-live {
  cursor: grab;
}
.mxac-root .mxac-pixel-cube-live:active {
  cursor: grabbing;
}
.mxac-root .mxac-pixel-cube:focus-visible::after {
  content: "";
  position: absolute;
  inset: 4px;
  border: 2px solid var(--mxac-pixel-cube-color);
  border-radius: 8px;
  pointer-events: none;
}
.mxac-root .mxac-pixel-cube-wall {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(rgba(255, 255, 255, .075) 1px, transparent 1px) 50% 50% / .25em .25em,
    linear-gradient(90deg, rgba(255, 255, 255, .075) 1px, transparent 1px) 50% 50% / .25em .25em;
  -webkit-mask-image: radial-gradient(closest-side, #000, transparent);
  mask-image: radial-gradient(closest-side, #000, transparent);
}
.mxac-root .mxac-pixel-cube-halo,
.mxac-root .mxac-pixel-cube-floor {
  position: absolute;
  top: 50%;
  left: 50%;
  background: var(--mxac-pixel-cube-color);
  -webkit-mask-image: radial-gradient(closest-side, #000, rgba(0, 0, 0, .55) 25%, rgba(0, 0, 0, .2) 52%, rgba(0, 0, 0, .05) 78%, transparent);
  mask-image: radial-gradient(closest-side, #000, rgba(0, 0, 0, .55) 25%, rgba(0, 0, 0, .2) 52%, rgba(0, 0, 0, .05) 78%, transparent);
  opacity: calc(var(--mxac-pixel-cube-light, .2) * .6);
  pointer-events: none;
}
.mxac-root .mxac-pixel-cube-halo {
  width: 4.6em;
  height: 3.6em;
  margin: -1.8em 0 0 -2.3em;
}
.mxac-root .mxac-pixel-cube-floor {
  width: 2.9em;
  height: .42em;
  margin: .76em 0 0 -1.45em;
  opacity: calc(var(--mxac-pixel-cube-light, .2) * 1.3);
}
.mxac-root .mxac-pixel-cube-view {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 1em;
  height: 1em;
  margin: -.52em 0 0 -.5em;
  perspective: 4em;
}
.mxac-root .mxac-pixel-cube-body {
  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
  will-change: transform;
}
.mxac-root .mxac-pixel-cube-face {
  position: absolute;
  inset: 0;
  display: block;
  width: 1em;
  height: 1em;
  max-width: none;
  background: var(--mxac-pixel-cube-body);
  backface-visibility: hidden;
}
`,
};

const turnCss = (yaw: number, pitch: number) =>
  `rotateX(${pitch.toFixed(2)}deg) rotateY(${yaw.toFixed(2)}deg)`;

const degrees = (yaw: number) => Math.round(((yaw % 360) + 360) % 360) % 360;

/** A dark cube whose faces are grids of little windows that light up and go out, like a city at night. */
export function PixelCube({
  cells = 8,
  litRatio = 0.16,
  color = "#ffffff",
  accentColor = "#ffd29a",
  cubeColor = "#1d2129",
  background = "#08090c",
  interactive = true,
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: PixelCubeProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const facesRef = useRef<(HTMLCanvasElement | null)[]>([]);
  const engineRef = useRef<CubeEngine | null>(null);
  const dragRef = useRef<Drag | null>(null);

  const cellCount = toInt(cells, 8, 3, 14);
  const lit = toNumber(litRatio, 0.16, 0.02, 0.7);
  const speedValue = toNumber(speed, 1, 0, 4);
  const stopped = useMotionPaused(paused, respectReducedMotion) || speedValue === 0;
  const live = Boolean(interactive);
  const look: CubeLook = { cells: cellCount, litRatio: lit, color, accentColor, cubeColor };
  const latest = useLatest(look);

  const draw = () => {
    const engine = engineRef.current;
    const body = bodyRef.current;
    if (!engine || !body) return;
    body.style.transform = turnCss(engine.yaw, engine.pitch);
    engine.draw(facesRef.current, latest.current);
    stageRef.current?.style.setProperty(
      "--mxac-pixel-cube-light",
      (0.1 + engine.brightness * 0.9).toFixed(3),
    );
  };
  const drawRef = useLatest(draw);

  // One canvas pixel per screen pixel, so the grid stays crisp and does not shimmer.
  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return undefined;
    engineRef.current ??= new CubeEngine();
    return observeResize(body, () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const size = clamp(Math.round(body.offsetWidth * ratio * 1.1), 48, 720);
      for (const face of facesRef.current) {
        if (!face || face.width === size) continue;
        face.width = size;
        face.height = size;
      }
      drawRef.current();
    });
  }, [drawRef]);

  // Switched off in the middle of a drag, the handlers never see it end.
  useEffect(() => {
    if (live) return;
    dragRef.current = null;
    if (engineRef.current) engineRef.current.held = false;
  }, [live]);

  // Props also apply while the cube stands still.
  // biome-ignore lint/correctness/useExhaustiveDependencies: redraw exactly when the look changes
  useEffect(() => drawRef.current(), [cellCount, lit, color, accentColor, cubeColor]);

  useVisibleLoop(
    bodyRef,
    () => {
      engineRef.current?.step(speedValue, latest.current);
      draw();
    },
    { moving: !stopped },
  );

  const announce = (ahead = 0) => {
    const yaw = degrees((engineRef.current?.yaw ?? START_YAW) + ahead);
    stageRef.current?.setAttribute("aria-valuenow", String(yaw));
    stageRef.current?.setAttribute("aria-valuetext", `${yaw} degrees`);
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const engine = engineRef.current;
    if (!engine || dragRef.current || event.button !== 0) return;
    const faceIndex = facesRef.current.indexOf(event.target as HTMLCanvasElement);
    const face = facesRef.current[faceIndex];
    const { offsetX, offsetY } = event.nativeEvent;
    dragRef.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      time: event.timeStamp,
      travelled: 0,
      yawSpeed: 0,
      pitchSpeed: 0,
      from: face
        ? engine.pointOn(faceIndex, offsetX / face.offsetWidth, offsetY / face.offsetHeight)
        : null,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    engine.held = true;
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const engine = engineRef.current;
    const drag = dragRef.current;
    if (!engine || !drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    // Roughly what keeps the grabbed cell under the finger.
    const perPixel = 72 / Math.max(40, bodyRef.current?.offsetWidth ?? 160);
    const steps = Math.max(0.25, (event.timeStamp - drag.time) / (1000 / 60));
    engine.turn(dx * perPixel, -dy * perPixel);
    drag.yawSpeed += ((dx * perPixel) / steps - drag.yawSpeed) * 0.4;
    drag.pitchSpeed += ((-dy * perPixel) / steps - drag.pitchSpeed) * 0.4;
    drag.travelled += Math.abs(dx) + Math.abs(dy);
    drag.x = event.clientX;
    drag.y = event.clientY;
    drag.time = event.timeStamp;
    if (stopped) draw();
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    const engine = engineRef.current;
    const drag = dragRef.current;
    if (!engine || !drag || drag.id !== event.pointerId) return;
    dragRef.current = null;
    engine.held = false;
    // A rest before letting go means "leave it here", not "throw it".
    const resting = event.timeStamp - drag.time > 90;
    engine.fling(resting ? 0 : drag.yawSpeed, resting ? 0 : drag.pitchSpeed);
    if (event.type === "pointerup" && drag.travelled < CLICK_SLOP && drag.from && !stopped) {
      engine.wave(drag.from);
    }
    announce();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const engine = engineRef.current;
    if (!engine || event.altKey || event.ctrlKey || event.metaKey) return;
    const turns: Record<string, readonly [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, 1],
      ArrowDown: [0, -1],
    };
    const turn = turns[event.key];
    if (turn) {
      if (stopped) {
        engine.turn(turn[0] * 15, turn[1] * 15);
        draw();
        announce();
      } else {
        engine.fling(turn[0] * KEY_PUSH, turn[1] * KEY_PUSH);
        // The cube is only setting off: say where it is going, not where it was.
        announce(turn[0] * KEY_TURN);
      }
    } else if (event.key === "Enter" || event.key === " ") {
      const from = engine.pointOn(engine.frontFace(), 0.5, 0.5);
      if (from && !stopped) engine.wave(from);
    } else {
      return;
    }
    event.preventDefault();
  };

  const controls = live
    ? {
        role: "slider",
        tabIndex: 0,
        "aria-label": "Turn the cube",
        "aria-valuemin": 0,
        "aria-valuemax": 359,
        "aria-valuenow": START_YAW,
        "aria-valuetext": `${START_YAW} degrees`,
        onPointerDown,
        onPointerMove,
        onPointerUp: endDrag,
        onPointerCancel: endDrag,
        onLostPointerCapture: endDrag,
        onKeyDown,
      }
    : {};

  return (
    <EffectRoot
      {...rest}
      defaultHeight={380}
      label="Dark cube with lights switching on and off"
      defaultRole={live ? "group" : "img"}
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-pixel-cube-color": color,
        "--mxac-pixel-cube-body": cubeColor,
        "--mxac-pixel-cube-background": background,
      }}
    >
      <div
        {...controls}
        ref={stageRef}
        className={cx(
          "mxac-pixel-cube",
          live && "mxac-pixel-cube-live",
          live && "mxac-follows-pointer",
        )}
      >
        <div className="mxac-pixel-cube-wall" />
        <div className="mxac-pixel-cube-halo" />
        <div className="mxac-pixel-cube-floor" />
        <div className="mxac-pixel-cube-view" aria-hidden="true">
          <div
            ref={bodyRef}
            className="mxac-pixel-cube-body"
            style={{ transform: turnCss(START_YAW, START_PITCH) }}
          >
            {FACES.map((face, index) => (
              <canvas
                key={face.transform}
                ref={(node) => {
                  facesRef.current[index] = node;
                }}
                className="mxac-pixel-cube-face"
                style={{ transform: face.transform }}
              />
            ))}
          </div>
        </div>
      </div>
    </EffectRoot>
  );
}
