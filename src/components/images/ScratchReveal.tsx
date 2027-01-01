"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { type ImageItem, sceneImage } from "../core/art";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused } from "../core/hooks";
import { Icon } from "../core/icons";
import type { BaseProps } from "../core/types";
import { toNumber } from "../core/utils";
import { createScratchScene, type ScratchScene } from "./ScratchRevealScene";
import { styles } from "./ScratchRevealStyles";

export interface ScratchRevealProps extends Omit<BaseProps, "onProgress"> {
  /** Picture under the foil; its `title` and `text` are written on it. */
  image?: ImageItem;
  /** Your own content under the foil, instead of `image`. It stands in the middle. */
  children?: ReactNode;
  /** Colour of the foil, any CSS colour. @default "#d6a548" */
  foilColor?: string;
  /** Text stamped on the foil; empty for a plain foil. @default "Scratch here" */
  foilText?: string;
  /** Width multiplier for the scratches (0.5-2). @default 1 */
  brush?: number;
  /** Share of the foil that must go before the rest falls off by itself (0.1-1). @default 0.55 */
  threshold?: number;
  /** Colour behind the card. @default "#0e5a47" */
  backdrop?: string;
  /** Show a coin scratching by itself until the visitor takes over. @default true */
  autoPlay?: boolean;
  /** Called once when the picture is uncovered, by scratching or with the button. */
  onReveal?: () => void;
  /** Called while scratching with the cleared share, from 0 to 1. */
  onProgress?: (share: number) => void;
  /** Label of the button that takes the foil off. @default "Reveal" */
  revealLabel?: string;
  /** Label of the same button once the picture is uncovered. @default "Scratch again" */
  resetLabel?: string;
}

const DEFAULT_IMAGE: ImageItem = {
  src: sceneImage("coast", 960, 560),
  alt: "Turquoise sea below soft clouds",
  title: "A weekend by the sea",
  text: "Pack light. The boat leaves on Friday.",
};

/** A gift card whose metal foil is scratched off with a coin, crumbs and all, to show a picture. */
export function ScratchReveal({
  image = DEFAULT_IMAGE,
  children,
  foilColor = "#d6a548",
  foilText = "Scratch here",
  brush = 1,
  threshold = 0.55,
  backdrop = "#0e5a47",
  autoPlay = true,
  onReveal,
  onProgress,
  revealLabel = "Reveal",
  resetLabel = "Scratch again",
  paused,
  respectReducedMotion,
  ...rest
}: ScratchRevealProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const stageRef = useRef<HTMLDivElement>(null);
  const paneRef = useRef<HTMLDivElement>(null);
  const foilRef = useRef<HTMLCanvasElement>(null);
  const dustRef = useRef<HTMLCanvasElement>(null);
  const coinRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);
  const sceneRef = useRef<ScratchScene | null>(null);
  const [revealed, setRevealed] = useState(false);

  const size = toNumber(brush, 1, 0.5, 2);
  const live = useLatest({
    foilColor,
    label: foilText,
    brush: size,
    threshold: toNumber(threshold, 0.55, 0.1, 1),
    moving: !stopped,
    demo: autoPlay,
    onReveal: () => {
      setRevealed(true);
      onReveal?.();
    },
    onProgress: (share: number, byDemo: boolean) => {
      const percent = Math.round(share * 100);
      const bar = barRef.current;
      const label = percentRef.current;
      if (!bar || !label || label.textContent === `${percent}%`) return;
      const isStart = label.textContent === "";
      label.textContent = `${percent}%`;
      bar.style.transform = `translateX(${percent - 100}%)`;
      bar.parentElement?.setAttribute("aria-valuenow", String(percent));
      if (!byDemo && !isStart) onProgress?.(share);
    },
  });

  useEffect(() => {
    const stage = stageRef.current;
    const pane = paneRef.current;
    const foil = foilRef.current;
    const dust = dustRef.current;
    const coin = coinRef.current;
    if (!stage || !pane || !foil || !dust || !coin) return undefined;
    const scene = createScratchScene({ stage, pane, foil, dust, coin }, () => live.current);
    sceneRef.current = scene;
    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, [live]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: these are what the foil is painted from
  useEffect(() => {
    sceneRef.current?.repaint();
  }, [foilColor, foilText, size]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: the scene sleeps, so tell it what changed
  useEffect(() => {
    sceneRef.current?.wake();
  }, [stopped, autoPlay]);

  const toggle = () => {
    if (revealed) {
      sceneRef.current?.cover();
      setRevealed(false);
      return;
    }
    sceneRef.current?.reveal();
    setRevealed(true);
    onReveal?.();
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={420}
      label="Scratch card"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-scratch-reveal-color": foilColor,
        "--mxac-scratch-reveal-backdrop": backdrop,
      }}
    >
      <div className="mxac-scratch-reveal" ref={stageRef}>
        <div className="mxac-scratch-reveal-card">
          <div
            className="mxac-scratch-reveal-pane mxac-follows-pointer"
            ref={paneRef}
            data-revealed={revealed}
          >
            {/* Out of reach of the keyboard and of screen readers while it is still a secret. */}
            <div
              className="mxac-scratch-reveal-under"
              data-own={Boolean(children)}
              inert={!revealed}
            >
              {children ?? (
                <>
                  <img
                    className="mxac-scratch-reveal-image"
                    src={image.src}
                    alt={image.alt ?? ""}
                    draggable={false}
                  />
                  {image.title || image.text ? (
                    <div className="mxac-scratch-reveal-copy">
                      {image.title ? (
                        <span className="mxac-scratch-reveal-title">{image.title}</span>
                      ) : null}
                      {image.text ? (
                        <span className="mxac-scratch-reveal-text">{image.text}</span>
                      ) : null}
                    </div>
                  ) : null}
                </>
              )}
            </div>
            <canvas
              className="mxac-scratch-reveal-foil"
              ref={foilRef}
              style={revealed ? { pointerEvents: "none" } : undefined}
            />
            <div className="mxac-scratch-reveal-rim" />
          </div>
          <div className="mxac-scratch-reveal-foot">
            <div
              className="mxac-scratch-reveal-track"
              role="progressbar"
              aria-label="Scratched off"
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className="mxac-scratch-reveal-bar" ref={barRef} />
            </div>
            <span className="mxac-scratch-reveal-percent" ref={percentRef} aria-hidden="true" />
            <button type="button" className="mxac-scratch-reveal-button" onClick={toggle}>
              {revealed ? resetLabel : revealLabel}
            </button>
          </div>
        </div>
        <canvas className="mxac-scratch-reveal-dust" ref={dustRef} />
        <div className="mxac-scratch-reveal-hand" ref={coinRef} aria-hidden="true">
          <div className="mxac-scratch-reveal-coin">
            <Icon name="star" strokeWidth={1.6} />
          </div>
        </div>
        <span className="mxac-scratch-reveal-status" role="status">
          {revealed && !children
            ? [image.title, image.text].filter(Boolean).join(". ") || image.alt
            : ""}
        </span>
      </div>
    </EffectRoot>
  );
}
