"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { type Object3D, WebGLRenderer, type WebGLRendererParameters } from "three";
import { EffectRoot, type EffectRootProps } from "./EffectRoot";
import { useLatest, useMotionPaused } from "./hooks";
import { runLoop } from "./loop";
import type { CanvasEffectProps } from "./types";
import { observeElementResize, renderBudget, toNumber } from "./utils";

export interface ThreeEnv<O> {
  host: HTMLDivElement;
  renderer: WebGLRenderer;
  options: () => O;
  /** Called with the new CSS pixel size whenever the box resizes (and once at start). */
  onResize: (callback: (width: number, height: number) => void) => void;
  /** Starts the loop: `step` runs at 60 steps/s × speed, `render` once per frame after the steps. */
  loop: (step: () => void, render: () => void) => () => void;
}

export type ThreeSetup<O> = (env: ThreeEnv<O>) => () => void;

export interface ThreeHostProps<O>
  extends CanvasEffectProps,
    Pick<EffectRootProps, "defaultHeight" | "label"> {
  setup: ThreeSetup<O>;
  options: O;
  resetKey?: string;
  rendererOptions?: WebGLRendererParameters;
  surfaceClassName: string;
  children?: ReactNode;
}

export function disposeObject3D(object: Object3D): void {
  object.traverse((child) => {
    const mesh = child as Object3D & {
      geometry?: { dispose?: () => void };
      material?: { dispose?: () => void } | Array<{ dispose?: () => void }>;
    };
    mesh.geometry?.dispose?.();
    if (Array.isArray(mesh.material)) {
      for (const material of mesh.material) material.dispose?.();
    } else {
      mesh.material?.dispose?.();
    }
  });
}

/** Shared WebGL surface for the Three.js scenes. */
export function ThreeHost<O>({
  setup,
  options,
  resetKey = "",
  rendererOptions,
  surfaceClassName,
  paused,
  respectReducedMotion,
  speed,
  quality = "auto",
  children,
  ...rootProps
}: ThreeHostProps<O>) {
  const hostRef = useRef<HTMLDivElement>(null);
  const motionPaused = useMotionPaused(paused, respectReducedMotion);
  const live = useLatest({
    options,
    paused: motionPaused,
    speed: toNumber(speed, 1, 0, 4),
  });
  const rendererOptionsRef = useLatest(rendererOptions);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new resetKey must rebuild the scene
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    // No WebGL (old device, blocked GPU): keep the styled background instead of throwing.
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, ...rendererOptionsRef.current });
    } catch {
      return undefined;
    }
    host.appendChild(renderer.domElement);

    const resizeCallbacks: Array<(width: number, height: number) => void> = [];
    let loopConfig: { step: () => void; render: () => void } | null = null;
    let stopLoop: (() => void) | null = null;

    const resize = () => {
      const rect = host.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      renderer.setPixelRatio(renderBudget(quality, width, height).dpr);
      renderer.setSize(width, height, false);
      for (const callback of resizeCallbacks) callback(width, height);
      // setSize clears the drawing buffer; redraw so a paused scene does not go blank.
      if (stopLoop) loopConfig?.render();
    };

    const dispose = setup({
      host,
      renderer,
      options: () => live.current.options,
      onResize: (callback) => {
        resizeCallbacks.push(callback);
      },
      loop: (step, render) => {
        loopConfig = { step, render };
        return () => stopLoop?.();
      },
    });

    // Size the scene before its first frame, then start the loop.
    resize();
    const stopObserving = observeElementResize(host, resize);
    if (loopConfig) {
      const { step, render } = loopConfig;
      stopLoop = runLoop(host, step, {
        isPaused: () => live.current.paused,
        speed: () => live.current.speed,
        render,
      });
    }

    return () => {
      stopObserving();
      stopLoop?.();
      dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [setup, resetKey, quality, live, rendererOptionsRef]);

  return (
    <EffectRoot {...rootProps} motionAlways={respectReducedMotion === false}>
      <div ref={hostRef} className={`mxac-three-host ${surfaceClassName}`}>
        {children}
      </div>
    </EffectRoot>
  );
}
