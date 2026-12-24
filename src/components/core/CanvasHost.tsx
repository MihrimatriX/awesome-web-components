"use client";

import { useEffect, useRef } from "react";
import { EffectRoot, type EffectRootProps } from "./EffectRoot";
import { useLatest, useMotionPaused } from "./hooks";
import { type Loop, runLoop } from "./loop";
import { observeResize, observeVisibility } from "./observe";
import type { CanvasEffectProps } from "./types";
import { cx, type Point, renderBudget, toNumber } from "./utils";

export interface CanvasLoopConfig {
  /** Set when the effect applies `speed` itself instead of having its step rate scaled. */
  nativeSpeed?: boolean;
  /** Draws the frame, once per frame after its steps. For effects that repaint everything. */
  render?: () => void;
  /** Steps to run before the first frame. */
  warmup?: number;
}

export interface CanvasEnv<O> {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  /** CSS pixel size of the drawing surface. */
  width: number;
  height: number;
  dpr: number;
  /** Particle-count multiplier from the quality budget (0.35–1). */
  density: number;
  /**
   * 1 for a medium box (about 1200 × 340), down to 0.5 on phones and up to 1.6 on
   * full-screen heroes. Multiply fixed pixel sizes by it so shapes keep their proportions.
   */
  scale: number;
  host: HTMLDivElement;
  /**
   * True when the scene is built paused or with reduced motion, so its first frame is the
   * only one. Effects that fill up over time warm up longer then.
   */
  still: boolean;
  /** Latest options. Read inside the frame or a listener to pick up prop changes live. */
  options: () => O;
  /** Pointer position in drawing coordinates, whatever CSS transforms are applied. */
  pointer: (event: PointerEvent) => Point;
  /** Starts the frame loop. By default the `speed` prop scales the step rate. */
  loop: (step: () => void, config?: CanvasLoopConfig) => () => void;
}

export type CanvasSetup<O> = (env: CanvasEnv<O>) => (() => void) | undefined;

export interface CanvasHostProps<O>
  extends CanvasEffectProps,
    Pick<EffectRootProps, "defaultHeight" | "label"> {
  setup: CanvasSetup<O>;
  /** Normalised component options, handed to `setup` through `options()`. */
  options: O;
  /** Changing this string rebuilds the scene. Use it only for structural options. */
  resetKey?: string;
  surfaceClassName?: string;
  /** The effect follows the pointer: sideways drags reach it, vertical ones still scroll. */
  followsPointer?: boolean;
}

const RESIZE_SETTLE_MS = 150;

interface BuiltSize {
  width: number;
  height: number;
  deviceRatio: number;
}

/**
 * Mobile browsers resize viewport-height boxes whenever the URL bar slides. Restarting
 * the scene on every scroll would be jarring, so a small height change is absorbed by
 * the canvas's `object-fit: cover` instead.
 */
function isUrlBarResize(built: BuiltSize, next: BuiltSize): boolean {
  return (
    built.width === next.width &&
    built.deviceRatio === next.deviceRatio &&
    Math.abs(next.height - built.height) < built.height * 0.2 &&
    window.matchMedia("(pointer: coarse)").matches
  );
}

/** Shared canvas surface: sizing, DPR, resize, visibility, pause and live options. */
export function CanvasHost<O>({
  setup,
  options,
  resetKey = "",
  surfaceClassName,
  followsPointer,
  paused,
  respectReducedMotion,
  speed,
  quality = "auto",
  ...rootProps
}: CanvasHostProps<O>) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<Loop | null>(null);
  const speedValue = toNumber(speed, 1, 0, 4);
  const moving = !useMotionPaused(paused, respectReducedMotion) && speedValue > 0;
  const live = useLatest({ options, moving, speed: speedValue });

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new resetKey must rebuild the scene
  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return undefined;

    let built: BuiltSize | null = null;
    let disposeEffect: (() => void) | undefined;
    let visible = false;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;

    const build = () => {
      // Layout size, not getBoundingClientRect: a modal that scales in would otherwise
      // leave the canvas at the size it had mid-animation.
      const width = host.clientWidth;
      const height = host.clientHeight;
      if (width === 0 || height === 0) return;

      const next = { width, height, deviceRatio: window.devicePixelRatio };
      if (built) {
        const unchanged =
          built.width === width &&
          built.height === height &&
          built.deviceRatio === next.deviceRatio;
        if (unchanged || isUrlBarResize(built, next)) return;
      }

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      disposeEffect?.();
      built = next;

      const { dpr, density } = renderBudget(quality, width, height);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      disposeEffect = setup({
        canvas,
        ctx,
        width,
        height,
        dpr,
        density,
        scale: Math.min(1.6, Math.max(0.5, Math.sqrt(width * height) / 640)),
        host,
        still: !live.current.moving,
        options: () => live.current.options,
        pointer: (event) => {
          const rect = canvas.getBoundingClientRect();
          const fit = Math.max(rect.width / width, rect.height / height) || 1;
          return {
            x: (event.clientX - rect.left - rect.width / 2) / fit + width / 2,
            y: (event.clientY - rect.top - rect.height / 2) / fit + height / 2,
          };
        },
        loop: (step, { nativeSpeed, render, warmup } = {}) => {
          const loop = runLoop(step, {
            isActive: () => visible && live.current.moving,
            speed: nativeSpeed ? undefined : () => live.current.speed,
            render,
            warmup,
          });
          loopRef.current = loop;
          return loop.stop;
        },
      });
    };

    const stopVisibility = observeVisibility(host, (isVisible) => {
      visible = isVisible;
      if (!visible) return;
      // Built on first sight: a long page does not pay for scenes nobody scrolled to.
      build();
      loopRef.current?.wake();
    });

    // While the box is being dragged the old frame is scaled by CSS; the scene is
    // rebuilt once the size settles.
    const stopResize = observeResize(host, () => {
      if (!visible) return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(build, RESIZE_SETTLE_MS);
    });

    return () => {
      stopVisibility();
      stopResize();
      clearTimeout(resizeTimer);
      disposeEffect?.();
      loopRef.current = null;
    };
  }, [setup, resetKey, quality, live]);

  // The loop sleeps while paused, so tell it when it may run again.
  useEffect(() => {
    if (moving) loopRef.current?.wake();
  }, [moving]);

  return (
    <EffectRoot {...rootProps} motionAlways={respectReducedMotion === false}>
      <div
        ref={hostRef}
        className={cx("mxac-effect", followsPointer && "mxac-follows-pointer", surfaceClassName)}
      >
        <canvas ref={canvasRef} />
      </div>
    </EffectRoot>
  );
}
