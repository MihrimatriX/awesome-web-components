"use client";

import {
  forwardRef,
  useEffect,
  useRef,
  type ForwardedRef,
  type ReactNode,
} from "react";
import { WebGLRenderer, type Object3D, type WebGLRendererParameters } from "three";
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
      mesh.material.forEach((material) => material.dispose?.());
    } else {
      mesh.material?.dispose?.();
    }
  });
}

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function ThreeHostInner<O>(
  {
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
  }: ThreeHostProps<O>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  const hostRef = useRef<HTMLDivElement>(null);
  const motionPaused = useMotionPaused(paused, respectReducedMotion);
  const live = useLatest({
    options,
    paused: motionPaused,
    speed: toNumber(speed, 1, 0, 4),
  });
  const rendererOptionsRef = useLatest(rendererOptions);

  useEffect(() => {
    const host = hostRef.current;
    // No WebGL (old device, blocked GPU): leave the styled background instead of throwing.
    if (!host || !hasWebGL()) return undefined;

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, ...rendererOptionsRef.current });
    } catch {
      return undefined;
    }
    renderer.domElement.setAttribute("aria-hidden", "true");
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
      resizeCallbacks.forEach((callback) => callback(width, height));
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
    <EffectRoot
      {...rootProps}
      ref={ref}
      motionAlways={respectReducedMotion === false}
    >
      <div ref={hostRef} className={`aw-three-host ${surfaceClassName}`}>
        {children}
      </div>
    </EffectRoot>
  );
}

/** Shared WebGL surface for the Three.js scenes. */
export const ThreeHost = forwardRef(ThreeHostInner) as <O>(
  props: ThreeHostProps<O> & { ref?: ForwardedRef<HTMLDivElement> },
) => ReturnType<typeof ThreeHostInner>;
