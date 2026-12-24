"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { type Object3D, WebGLRenderer, type WebGLRendererParameters } from "three";
import { EffectRoot, type EffectRootProps } from "./EffectRoot";
import { useLatest, useMotionPaused } from "./hooks";
import { type Loop, runLoop } from "./loop";
import { observeResize, observeVisibility } from "./observe";
import type { CanvasEffectProps } from "./types";
import { cx, renderBudget, toNumber } from "./utils";

export interface ThreeEnv<O> {
  host: HTMLDivElement;
  renderer: WebGLRenderer;
  options: () => O;
}

export interface ThreeScene {
  /** Runs at 60 steps/s × speed. */
  step: () => void;
  /** Runs once per frame after the steps, and after every resize. */
  render: () => void;
  /** Called with the new CSS pixel size before the first frame and whenever the box resizes. */
  resize: (width: number, height: number) => void;
  /** Steps to run before the first frame. */
  warmup?: number;
  dispose: () => void;
}

export type ThreeSetup<O> = (env: ThreeEnv<O>) => ThreeScene;

export interface ThreeHostProps<O>
  extends CanvasEffectProps,
    Pick<EffectRootProps, "defaultHeight" | "label"> {
  setup: ThreeSetup<O>;
  options: O;
  resetKey?: string;
  rendererOptions?: WebGLRendererParameters;
  surfaceClassName: string;
  /** The scene follows the pointer: sideways drags reach it, vertical ones still scroll. */
  followsPointer?: boolean;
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
  followsPointer,
  paused,
  respectReducedMotion,
  speed,
  quality = "auto",
  children,
  ...rootProps
}: ThreeHostProps<O>) {
  const hostRef = useRef<HTMLDivElement>(null);
  const loopRef = useRef<Loop | null>(null);
  const speedValue = toNumber(speed, 1, 0, 4);
  const moving = !useMotionPaused(paused, respectReducedMotion) && speedValue > 0;
  const live = useLatest({ options, moving, speed: speedValue });
  const rendererOptionsRef = useLatest(rendererOptions);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new resetKey must rebuild the scene
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    let visible = false;
    let started = false;
    let refit: () => void = () => {};
    let disposeScene: () => void = () => {};

    const start = () => {
      started = true;

      // No WebGL (old device, blocked GPU): keep the styled background instead of throwing.
      let renderer: WebGLRenderer;
      try {
        renderer = new WebGLRenderer({ antialias: true, ...rendererOptionsRef.current });
      } catch {
        return;
      }
      host.appendChild(renderer.domElement);

      const scene = setup({ host, renderer, options: () => live.current.options });
      let fitted = "";

      const applySize = () => {
        const width = Math.max(1, host.clientWidth);
        const height = Math.max(1, host.clientHeight);
        const { dpr } = renderBudget(quality, width, height);
        const key = `${width}x${height}@${dpr}`;
        if (key === fitted) return false;
        fitted = key;
        renderer.setPixelRatio(dpr);
        renderer.setSize(width, height, false);
        scene.resize(width, height);
        return true;
      };

      // Size the scene before its first frame, then start the loop.
      applySize();
      loopRef.current = runLoop(scene.step, {
        isActive: () => visible && live.current.moving,
        speed: () => live.current.speed,
        render: scene.render,
        warmup: scene.warmup,
      });

      // Resizing clears the drawing buffer; redraw so a paused scene does not go blank.
      refit = () => {
        if (applySize()) scene.render();
      };
      const onContextRestored = () => {
        fitted = "";
        refit();
      };
      renderer.domElement.addEventListener("webglcontextrestored", onContextRestored);

      disposeScene = () => {
        renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);
        loopRef.current?.stop();
        loopRef.current = null;
        scene.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
      };
    };

    const stopVisibility = observeVisibility(host, (isVisible) => {
      visible = isVisible;
      if (!visible) return;
      // Browsers allow only about 16 WebGL contexts per page, so take one on first sight.
      if (!started) start();
      loopRef.current?.wake();
    });
    const stopResize = observeResize(host, () => refit());

    return () => {
      stopVisibility();
      stopResize();
      disposeScene();
    };
  }, [setup, resetKey, quality, live, rendererOptionsRef]);

  // The loop sleeps while paused, so tell it when it may run again.
  useEffect(() => {
    if (moving) loopRef.current?.wake();
  }, [moving]);

  return (
    <EffectRoot {...rootProps} motionAlways={respectReducedMotion === false}>
      <div
        ref={hostRef}
        className={cx(
          "mxac-three-host",
          followsPointer && "mxac-follows-pointer",
          surfaceClassName,
        )}
      >
        {children}
      </div>
    </EffectRoot>
  );
}
