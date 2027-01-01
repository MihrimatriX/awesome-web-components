"use client";

import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import { type ImageItem, sceneItems } from "../core/art";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import { type ComponentStyles, EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused } from "../core/hooks";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { cx, toInt, toNumber } from "../core/utils";
import type { PictureFit } from "./PixelImageSource";

/** Props shared by the components that draw pictures on a canvas and cycle through them. */
export interface PictureStageProps extends CanvasEffectProps, InteractiveProps {
  /**
   * Pictures to cycle through. Ones from other sites need CORS headers for the full
   * effect; one that cannot be loaded is replaced by a built-in scene.
   * @default six built-in landscapes
   */
  images?: readonly ImageItem[];
  /** Fill the box and crop the picture, or show all of it. @default "cover" */
  fit?: PictureFit;
  /** Picture to show, when you control it yourself. */
  index?: number;
  /** Picture to start with. @default 0 */
  defaultIndex?: number;
  /** Called with the new index on a click, Enter, or an automatic change. */
  onIndexChange?: (index: number) => void;
  /**
   * Seconds a finished picture stays before the next one starts by itself. It waits while
   * the pointer is over the picture; `0` turns it off.
   */
  interval?: number;
  /** Colour behind the picture. */
  background?: string;
}

/** What a scene offers to the component around it. */
export interface PictureScene {
  /** Starts the change to a picture, or shows it at once while motion is off. */
  show: (index: number) => void;
}

/** The part of a scene's options that the stage provides. */
export interface PictureStageOptions {
  images: readonly ImageItem[];
  fallbacks: readonly ImageItem[];
  fit: PictureFit;
  index: number;
  /** In loop steps; 0 means never. */
  restSteps: number;
  interactive: boolean;
  moving: boolean;
  /** Element that receives the pointer. */
  stage: RefObject<HTMLDivElement | null>;
  scene: RefObject<PictureScene | null>;
  next: () => void;
}

interface StageProps<O> extends PictureStageProps {
  /** Kebab-case class suffix. */
  name: string;
  styles: ComponentStyles;
  setup: CanvasSetup<O & PictureStageOptions>;
  options: O;
  resetKey: string;
  defaultHeight: number;
  label: string;
}

/** Styles of the stage for one component, so each ships its own classes. */
export const stageCss = (name: string) => `
.mxac-root .mxac-${name} {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--mxac-${name}-background);
}
.mxac-root .mxac-${name} .mxac-effect {
  background: none;
}
.mxac-root .mxac-${name}-next {
  -webkit-appearance: none;
  appearance: none;
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  max-width: none;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  outline: 0;
  background: none;
  box-shadow: none;
  color: inherit;
  font: inherit;
  transform: none;
  transition: none;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  -webkit-user-select: none;
  user-select: none;
}
.mxac-root .mxac-${name}-next:focus-visible {
  box-shadow: inset 0 0 0 2px #fff, inset 0 0 0 5px rgba(0, 0, 0, 0.65);
}
`;

/** Built-in scenes with the most colour first: they also have to look good as loose pixels. */
function defaultPictures(): ImageItem[] {
  const scenes = sceneItems(8, 1200, 750);
  return [5, 3, 6, 4, 1, 2].map((at) => scenes[at]!);
}

/** Root, next-picture button and picture index around a canvas scene. */
export function PixelImageStage<O extends object>({
  name,
  styles,
  setup,
  options,
  resetKey,
  label,
  images,
  fit = "cover",
  index: controlledIndex,
  defaultIndex = 0,
  onIndexChange,
  interval,
  background,
  interactive = true,
  speed,
  quality,
  paused,
  respectReducedMotion,
  ...rest
}: StageProps<O>) {
  const stageRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<PictureScene | null>(null);
  const fallbacks = useMemo(defaultPictures, []);
  const pictures = images?.length ? images : fallbacks;
  const count = pictures.length;

  const [ownIndex, setOwnIndex] = useState(defaultIndex);
  const index = ((toInt(controlledIndex ?? ownIndex, 0) % count) + count) % count;
  const stopped = useMotionPaused(paused, respectReducedMotion);

  const next = () => {
    const target = (index + 1) % count;
    // A single picture still takes itself apart and comes back.
    if (target === index) sceneRef.current?.show(index);
    else {
      setOwnIndex(target);
      onIndexChange?.(target);
    }
  };
  const nextRef = useLatest(next);

  useEffect(() => {
    sceneRef.current?.show(index);
  }, [index]);

  const picture = pictures[index]!;
  const pictureName = picture.alt || picture.title || `Picture ${index + 1}`;
  const hasButton = interactive && !rest.decorative;

  return (
    <EffectRoot
      {...rest}
      label={hasButton ? label : pictureName}
      defaultRole={hasButton ? "group" : "img"}
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{ [`--mxac-${name}-background`]: background }}
    >
      <div
        ref={stageRef}
        className={cx(`mxac-${name}`, Boolean(interactive) && "mxac-follows-pointer")}
      >
        <CanvasHost
          fill
          decorative
          label=""
          defaultHeight={0}
          speed={speed}
          quality={quality}
          paused={paused}
          respectReducedMotion={respectReducedMotion}
          setup={setup}
          options={{
            ...options,
            images: pictures,
            fallbacks,
            fit: fit === "contain" ? "contain" : "cover",
            index,
            restSteps: toNumber(interval, 0, 0, 3600) * 60,
            interactive: Boolean(interactive),
            moving: !stopped && toNumber(speed, 1, 0, 4) > 0,
            stage: stageRef,
            scene: sceneRef,
            next: () => nextRef.current(),
          }}
          resetKey={`${resetKey}|${fit}|${pictures.map((item) => item.src).join("|")}`}
        />
        {hasButton ? (
          <button
            type="button"
            className={`mxac-${name}-next`}
            aria-label={`${pictureName}. ${count > 1 ? "Show the next picture" : "Play again"}`}
            onClick={next}
          />
        ) : null}
      </div>
    </EffectRoot>
  );
}
