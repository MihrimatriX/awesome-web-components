"use client";

import { type CSSProperties, useEffect, useLayoutEffect, useRef } from "react";
import { type ImageItem, SCENE_NAMES, sceneItems } from "../core/art";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import { observeResize } from "../core/observe";
import { type ScrollProgressProps, useScrollProgress } from "../core/scroll";
import type { BaseProps } from "../core/types";
import { clamp, renderBudget, toInt, toNumber } from "../core/utils";
import {
  type BlockGrid,
  type Box,
  cropPicture,
  cutBlocks,
  drawBreak,
} from "./ScrollShatterImageBlocks";

export interface ScrollShatterImageProps extends BaseProps, ScrollProgressProps {
  /** Pictures in the order they appear, with `src`, `alt` and `title`. @default four drawn landscapes */
  images?: ImageItem[];
  /** Short line that is stacked as one solid and several outlined copies. @default "SCROLL DOWN" */
  headline?: string;
  /** Blocks across the width of the picture. @default 20 */
  columns?: number;
  /** How far the blocks drift, leap and spin: 0 lets them drop straight, 2 is an explosion. @default 1 */
  scatter?: number;
  /** Colour of the headline and the progress bars. @default "#c8ff3e" */
  accentColor?: string;
  /** Colour behind the picture. @default "#11131a" */
  background?: string;
}

const PREFIX = "mxac-scroll-shatter-image";
const ECHOES = 4;

const styles = {
  id: "scroll-shatter-image",
  css: `
.mxac-root .${PREFIX} {
  position: absolute;
  inset: 0;
  display: block;
  margin: 0;
  padding: 0;
  border: 0;
  outline: 0;
  overflow: hidden auto;
  background: var(--${PREFIX}-background);
  --${PREFIX}-text: #f4f5f7;
  color: var(--${PREFIX}-text);
  font: 400 clamp(11px, min(1.7cqw, 4cqh), 18px)/1.4 "Segoe UI", ui-sans-serif, system-ui, -apple-system, "Helvetica Neue", sans-serif;
  scrollbar-width: none;
}
/* Light words on dark backgrounds, dark ones on light. */
@supports (color: oklch(from red l c h)) {
  .mxac-root .${PREFIX} { --${PREFIX}-text: oklch(from var(--${PREFIX}-background) clamp(0.25, (0.66 - l) * 1000, 0.97) 0.008 h); }
}
.mxac-root .${PREFIX}::-webkit-scrollbar { display: none; }
.mxac-root .${PREFIX}[data-driven] { overflow: hidden; }
.mxac-root .${PREFIX}-track { height: calc(100cqh + 130cqh * var(--${PREFIX}-breaks)); }
.mxac-root .${PREFIX}[data-driven] .${PREFIX}-track { height: 100cqh; }
.mxac-root .${PREFIX}-stage {
  position: sticky;
  top: 0;
  height: 100cqh;
  overflow: hidden;
  background: radial-gradient(70% 90% at 74% 42%, color-mix(in srgb, var(--${PREFIX}-background) 84%, #fff), transparent);
  -webkit-user-select: none;
  user-select: none;
}
.mxac-root .${PREFIX}:focus-visible .${PREFIX}-stage::after {
  content: "";
  position: absolute;
  z-index: 9;
  inset: 0;
  box-shadow: inset 0 0 0 3px var(--${PREFIX}-accent), inset 0 0 0 5px #0a0b10;
  pointer-events: none;
}

.mxac-root .${PREFIX}-frame {
  position: absolute;
  top: 10cqh;
  right: 5cqw;
  width: 50cqw;
  height: 80cqh;
  box-shadow: 0 1.6em 3.4em -1em rgb(0 0 0 / 0.6);
}
.mxac-root .${PREFIX}-frame img {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  max-width: none;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  object-fit: cover;
}
.mxac-root .${PREFIX}-stage canvas {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1;
}

/* No stacking context here: the outlines go behind the flying blocks, the rest in front. */
.mxac-root .${PREFIX}-words {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 5cqw;
  display: flex;
  flex-direction: column;
  justify-content: center;
  width: 36cqw;
  gap: 1.5em;
}
.mxac-root .${PREFIX}-headline {
  position: relative;
  height: ${(0.9 + ECHOES * 0.78).toFixed(2)}em;
  color: var(--${PREFIX}-accent);
  font-size: min(calc(36cqw / var(--${PREFIX}-em)), 15cqh);
  font-weight: 900;
  line-height: 0.9;
  letter-spacing: -0.02em;
  white-space: nowrap;
}
.mxac-root .${PREFIX}-headline span { position: absolute; top: 0; left: 0; }
.mxac-root .${PREFIX}-solid,
.mxac-root .${PREFIX}-foot { position: relative; z-index: 2; }
.mxac-root .${PREFIX}-echo {
  z-index: 0;
  color: transparent;
  -webkit-text-stroke: clamp(0.5px, 0.028em, 2px) color-mix(in srgb, var(--${PREFIX}-accent) var(--${PREFIX}-tint), var(--${PREFIX}-text));
  will-change: transform;
}
.mxac-root .${PREFIX}-titles { display: grid; }
.mxac-root .${PREFIX}-title { grid-area: 1 / 1; display: flex; gap: 0.7em; font-weight: 600; }
.mxac-root .${PREFIX}-number { color: var(--${PREFIX}-accent); font-variant-numeric: tabular-nums; }
.mxac-root .${PREFIX}-bars { display: flex; gap: 0.4em; max-width: 16em; margin-top: 0.8em; }
.mxac-root .${PREFIX}-bars > span {
  position: relative;
  flex: 1;
  height: 3px;
  overflow: hidden;
  border-radius: 2px;
  background: color-mix(in srgb, var(--${PREFIX}-text) 22%, transparent);
}
.mxac-root .${PREFIX}-bar {
  position: absolute;
  inset: 0;
  background: var(--${PREFIX}-accent);
  transform-origin: 0 0;
}

@container (aspect-ratio < 1/1) {
  .mxac-root .${PREFIX}-frame { top: 7cqh; right: 7cqw; width: 86cqw; height: 50cqh; }
  .mxac-root .${PREFIX}-words { top: 57cqh; left: 7cqw; width: 86cqw; justify-content: space-evenly; gap: 0; }
  .mxac-root .${PREFIX}-headline { font-size: min(calc(86cqw / var(--${PREFIX}-em)), 6.4cqh); }
}
`,
};

const ALL_SCENES = sceneItems(SCENE_NAMES.length, 1200, 1000);
const DEFAULT_IMAGES = (["canyon", "aurora", "dunes", "fjord"] as const).map(
  (name) => ALL_SCENES[SCENE_NAMES.indexOf(name)] as ImageItem,
);

/** Which picture breaks at `progress`, and how far; each one first rests for a moment. */
function breakAt(progress: number, count: number): { from: number; part: number } {
  const at = progress * (count - 1);
  const from = clamp(Math.floor(at), 0, Math.max(0, count - 2));
  return { from, part: count > 1 ? clamp((at - from - 0.08) / 0.84, 0, 1) : 0 };
}

const swell = (part: number) => Math.sin(Math.PI * part);

function echoStyle(index: number, part: number): CSSProperties {
  const step = 0.78 + 0.05 * swell(part);
  return {
    transform: `translate3d(${(index * 0.1 * swell(part)).toFixed(3)}em, ${(index * step).toFixed(3)}em, 0)`,
  };
}

function titleStyle(index: number, from: number, part: number): CSSProperties {
  const at = from + clamp((part - 0.35) / 0.3, 0, 1);
  const away = Math.abs(index - at);
  return {
    opacity: clamp(1 - away * 2, 0, 1).toFixed(3),
    visibility: away < 0.5 ? "visible" : "hidden",
    transform: `translate3d(0, ${(clamp(index - at, -1, 1) * 0.9).toFixed(3)}em, 0)`,
  };
}

const barStyle = (index: number, progress: number, count: number): CSSProperties => ({
  transform: `scaleX(${clamp(progress * Math.max(1, count - 1) - index, 0, 1).toFixed(4)})`,
});

interface Scene {
  ctx: CanvasRenderingContext2D;
  box: Box;
  grid: BlockGrid;
  dpr: number;
}

/** Scrolling breaks the picture into small squares that tumble away and uncover the next one. */
export function ScrollShatterImage({
  images = DEFAULT_IMAGES,
  headline = "SCROLL DOWN",
  columns = 20,
  scatter = 1,
  accentColor = "#c8ff3e",
  background = "#11131a",
  progress,
  onProgressChange,
  autoPlay,
  paused,
  respectReducedMotion,
  ...rest
}: ScrollShatterImageProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const across = toInt(columns, 20, 6, 40);
  const reach = toNumber(scatter, 1, 0, 2);
  const count = images.length;

  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const cropsRef = useRef<(HTMLCanvasElement | null)[]>([]);
  const drawnRef = useRef("");

  const draw = (at: number) => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const { from, part } = breakAt(at, count);
    const key = `${at.toFixed(5)}`;
    if (key === drawnRef.current) return undefined;
    drawnRef.current = key;

    const each = (name: string, style: (index: number) => CSSProperties) => {
      for (const [i, node] of stage.querySelectorAll<HTMLElement>(`.${PREFIX}-${name}`).entries()) {
        Object.assign(node.style, style(i));
      }
    };
    each("echo", (i) => echoStyle(i + 1, part));
    each("title", (i) => titleStyle(i, from, part));
    each("bar", (i) => barStyle(i, at, count));
    each("picture", (i) => ({ visibility: i === from + Math.round(part) ? "visible" : "hidden" }));

    const scene = sceneRef.current;
    if (!scene) return undefined;
    const { ctx, box, grid, dpr } = scene;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    const front = cropsRef.current[from];
    const back = cropsRef.current[from + 1];
    // A picture at rest is the plain <img>; the canvas only takes over while it breaks.
    if (front && back && part > 0 && part < 1) drawBreak(ctx, box, grid, front, back, part, dpr);
    return undefined;
  };

  const { driven, redraw, scrollerProps } = useScrollProgress({
    progress,
    onProgressChange,
    autoPlay,
    stopped,
    glideMs: 4200 * Math.max(1, count - 1),
    draw,
  });
  const first = useRef(driven ? toNumber(progress, 0, 0, 1) : 0).current;
  const start = breakAt(first, count);

  const sources = images.map(({ src }) => src).join("\n");

  // biome-ignore lint/correctness/useExhaustiveDependencies: `sources` stands for the pictures
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const frame = frameRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !stage || !frame || !ctx) return undefined;

    const paint = () => {
      drawnRef.current = "";
      redraw();
    };
    const loaded: (HTMLImageElement | null)[] = images.map(() => null);
    const crop = (index: number) => {
      const scene = sceneRef.current;
      const image = loaded[index];
      if (scene && image) cropsRef.current[index] = cropPicture(image, scene.box, scene.dpr);
    };

    const build = () => {
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      const box = {
        x: frame.offsetLeft,
        y: frame.offsetTop,
        width: frame.offsetWidth,
        height: frame.offsetHeight,
      };
      if (!width || !height || !box.width || !box.height) return;
      const { dpr } = renderBudget("auto", width, height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      sceneRef.current = { ctx, box, dpr, grid: cutBlocks(box, height, across, reach) };
      loaded.forEach((_, index) => {
        crop(index);
      });
      paint();
    };

    cropsRef.current = [];
    images.forEach(({ src }, index) => {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => {
        loaded[index] = image;
        crop(index);
        paint();
      };
      image.src = src;
    });
    build();
    const stopResize = observeResize(stage, build);
    return () => {
      stopResize();
      // Late images must not write into the scene that replaces this one.
      loaded.length = 0;
      for (const index of images.keys()) loaded[index] = null;
      sceneRef.current = null;
    };
  }, [sources, across, reach, redraw]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new headline has a new width
  useLayoutEffect(() => {
    const solid = stageRef.current?.querySelector<HTMLElement>(`.${PREFIX}-solid`);
    const size = solid ? Number.parseFloat(getComputedStyle(solid).fontSize) : 0;
    if (solid && size > 0 && solid.offsetWidth > 0) {
      stageRef.current?.style.setProperty(
        `--${PREFIX}-em`,
        ((solid.offsetWidth + 1) / size).toFixed(4),
      );
    }
  }, [headline]);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={440}
      label="Pictures that break apart on scroll"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        [`--${PREFIX}-accent`]: accentColor,
        [`--${PREFIX}-background`]: background,
        [`--${PREFIX}-breaks`]: Math.max(0, count - 1),
      }}
    >
      <section
        className={PREFIX}
        aria-label={driven ? undefined : "Scroll to break the picture apart"}
        {...scrollerProps}
      >
        <div className={`${PREFIX}-track`}>
          <div
            className={`${PREFIX}-stage`}
            ref={stageRef}
            style={{ [`--${PREFIX}-em`]: Math.max(1, headline.length * 0.68) } as CSSProperties}
          >
            <div
              className={`${PREFIX}-frame`}
              ref={frameRef}
              style={count ? undefined : { visibility: "hidden" }}
            >
              {images.map((image, i) => (
                <img
                  key={i}
                  className={`${PREFIX}-picture`}
                  src={image.src}
                  alt={image.alt ?? ""}
                  style={{
                    visibility: i === start.from + Math.round(start.part) ? "visible" : "hidden",
                  }}
                  draggable={false}
                  decoding="async"
                />
              ))}
            </div>
            <canvas ref={canvasRef} />
            <div className={`${PREFIX}-words`}>
              <div className={`${PREFIX}-headline`}>
                {Array.from({ length: ECHOES }, (_, i) => (
                  <span
                    key={i}
                    className={`${PREFIX}-echo`}
                    style={
                      {
                        ...echoStyle(i + 1, start.part),
                        [`--${PREFIX}-tint`]: `${i * 30}%`,
                        opacity: (0.95 - i * 0.22).toFixed(2),
                      } as CSSProperties
                    }
                    aria-hidden="true"
                  >
                    {headline}
                  </span>
                ))}
                <span className={`${PREFIX}-solid`}>{headline}</span>
              </div>
              <div className={`${PREFIX}-foot`}>
                <div className={`${PREFIX}-titles`}>
                  {images.map((image, i) => (
                    <div
                      key={i}
                      className={`${PREFIX}-title`}
                      style={titleStyle(i, start.from, start.part)}
                    >
                      <span className={`${PREFIX}-number`}>{String(i + 1).padStart(2, "0")}</span>
                      <span>{image.title}</span>
                    </div>
                  ))}
                </div>
                {count > 1 ? (
                  <div className={`${PREFIX}-bars`} aria-hidden="true">
                    {images.slice(1).map((_, i) => (
                      <span key={i}>
                        <span className={`${PREFIX}-bar`} style={barStyle(i, first, count)} />
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </section>
    </EffectRoot>
  );
}
