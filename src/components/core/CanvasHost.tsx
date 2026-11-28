"use client";

import { forwardRef, useEffect, useRef, type ForwardedRef } from "react";
import { EffectRoot, type EffectRootProps } from "./EffectRoot";
import { useLatest, useMotionPaused } from "./hooks";
import { runLoop } from "./loop";
import type { CanvasEffectProps } from "./types";
import { observeElementResize, renderBudget, toNumber } from "./utils";

export interface CanvasEnv<O> {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  /** CSS pixel size of the drawing surface. */
  width: number;
  height: number;
  dpr: number;
  /** Particle-count multiplier from the quality budget (0.35–1). */
  density: number;
  host: HTMLDivElement;
  /** Latest options. Read inside the frame or a listener to pick up prop changes live. */
  options: () => O;
  /**
   * Starts the frame loop. By default the `speed` prop scales the step rate; pass
   * `{ nativeSpeed: true }` when the effect applies `speed` itself.
   */
  loop: (step: () => void, config?: { nativeSpeed?: boolean }) => () => void;
}

export type CanvasSetup<O> = (env: CanvasEnv<O>) => void | (() => void);

export interface CanvasHostProps<O>
  extends CanvasEffectProps,
    Pick<EffectRootProps, "defaultHeight" | "label"> {
  setup: CanvasSetup<O>;
  /** Normalised component options, handed to `setup` through `options()`. */
  options: O;
  /** Changing this string rebuilds the scene. Use it only for structural options. */
  resetKey?: string;
  surfaceClassName?: string;
}

function CanvasHostInner<O>(
  {
    setup,
    options,
    resetKey = "",
    surfaceClassName,
    paused,
    respectReducedMotion,
    speed,
    quality = "auto",
    ...rootProps
  }: CanvasHostProps<O>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const motionPaused = useMotionPaused(paused, respectReducedMotion);
  const live = useLatest({
    options,
    paused: motionPaused,
    speed: toNumber(speed, 1, 0, 4),
  });

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return undefined;

    let disposeEffect: (() => void) | null = null;
    let disposed = false;
    let pendingFrame = 0;
    let lastWidth = 0;
    let lastHeight = 0;

    const build = () => {
      if (disposed) return;

      const rect = host.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));

      if (disposeEffect && width === lastWidth && height === lastHeight) return;

      disposeEffect?.();
      disposeEffect = null;
      lastWidth = width;
      lastHeight = height;

      const { dpr, density } = renderBudget(quality, width, height);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const cleanup = setup({
        canvas,
        ctx,
        width,
        height,
        dpr,
        density,
        host,
        options: () => live.current.options,
        loop: (step, config) =>
          runLoop(host, step, {
            isPaused: () => live.current.paused,
            speed: config?.nativeSpeed ? () => 1 : () => live.current.speed,
          }),
      });

      disposeEffect = typeof cleanup === "function" ? cleanup : null;
    };

    // Coalesce resize bursts (dragging a window edge) into one rebuild per frame.
    const requestBuild = () => {
      cancelAnimationFrame(pendingFrame);
      pendingFrame = requestAnimationFrame(build);
    };

    const stopObserving = observeElementResize(host, requestBuild);
    requestBuild();

    return () => {
      disposed = true;
      stopObserving();
      cancelAnimationFrame(pendingFrame);
      disposeEffect?.();
    };
    // `live` is a stable ref; `setup` is module-level in every effect.
  }, [setup, resetKey, quality, live]);

  return (
    <EffectRoot
      {...rootProps}
      ref={ref}
      motionAlways={respectReducedMotion === false}
    >
      <div
        ref={hostRef}
        className={surfaceClassName ? `aw-effect ${surfaceClassName}` : "aw-effect"}
      >
        <canvas ref={canvasRef} aria-hidden="true" />
      </div>
    </EffectRoot>
  );
}

/** Shared canvas surface: sizing, DPR, resize, visibility, pause and live options. */
export const CanvasHost = forwardRef(CanvasHostInner) as <O>(
  props: CanvasHostProps<O> & { ref?: ForwardedRef<HTMLDivElement> },
) => ReturnType<typeof CanvasHostInner>;
