"use client";

import { type CSSProperties, useLayoutEffect, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import { type ScrollProgressProps, smooth, useScrollProgress } from "../core/scroll";
import type { BaseProps } from "../core/types";
import { toNumber } from "../core/utils";
import { type ParallaxPicture, parallaxPictures } from "./ParallaxSceneArt";
import { PREFIX, styles } from "./ParallaxSceneStyles";

export interface ParallaxSceneProps extends Omit<BaseProps, "title">, ScrollProgressProps {
  /** Big word in the sky; it sinks behind the mountains. @default "Evergreen" */
  title?: string;
  /** Line under the title. Pass `""` for none. */
  tagline?: string;
  /** Headline on the dark ground at the end of the scroll. */
  heading?: string;
  /** Text under that headline. */
  text?: string;
  /** How far the layers move apart, from 0 (one flat picture) to 1. @default 1 */
  depth?: number;
  /** How far the day turns to dusk on the way: 0 keeps the sun up, 1 is a full sunset. @default 1 */
  dusk?: number;
}

const CLOUD =
  "M14 40a13 13 0 0 1 3-25 20 20 0 0 1 37-6 15 15 0 0 1 25 8 12 12 0 0 1 27 4 10 10 0 0 1-2 19z";
/** Left and top in % of the box, width in cqh, head start of the drift in seconds. */
const CLOUDS = [
  [5, 9, 30, 12],
  [76, 6, 24, 30],
  [88, 27, 20, 4],
  [36, 3, 15, 38],
] as const;
const FLIES = [12, 21, 34, 43, 55, 62, 74, 83, 91];

type Name = ParallaxPicture["name"];

function sceneVars(progress: number, dusk: number): Record<string, string> {
  return {
    // Slow at both ends, so the two pictures you stop at are calm.
    [`--${PREFIX}-at`]: (progress * 0.5 + smooth(progress, 0, 1) * 0.5).toFixed(5),
    [`--${PREFIX}-dusk`]: (smooth(progress, 0.08, 0.86) * dusk).toFixed(4),
  };
}

/** A long title of several words is set in two lines, so it stays big on a phone. */
function titleVars(title: string): Record<string, number> {
  const words = title.split(/\s+/).map((word) => word.length);
  const double = title.length > 12 && words.length > 1;
  const line = double ? Math.max(...words, Math.ceil(title.length * 0.6)) : title.length;
  return { [`--${PREFIX}-length`]: Math.max(5, line), [`--${PREFIX}-lines`]: double ? 1.55 : 1 };
}

/** The same drawing by day and, faded in on top, at dusk. */
function Picture({ name }: { name: Name }) {
  return (
    <>
      <img data-picture={name} alt="" draggable={false} decoding="async" />
      <img
        data-picture={name}
        data-dusk=""
        className={`${PREFIX}-evening`}
        alt=""
        draggable={false}
        decoding="async"
      />
    </>
  );
}

/** An illustrated valley whose layers part as you scroll, while the day sinks into dusk. */
export function ParallaxScene({
  title = "Evergreen",
  tagline = "A valley between two lights",
  heading = "The day folds itself away",
  text = "Peaks turn to embers, the forest goes quiet, and one window is still lit.",
  depth = 1,
  dusk = 1,
  progress,
  onProgressChange,
  autoPlay,
  paused,
  respectReducedMotion,
  ...rest
}: ParallaxSceneProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const evening = toNumber(dusk, 1, 0, 1);
  const stageRef = useRef<HTMLDivElement>(null);

  const { driven, redraw, scrollerProps } = useScrollProgress({
    progress,
    onProgressChange,
    autoPlay,
    stopped,
    glideMs: 6400,
    draw: (at) => {
      for (const [name, value] of Object.entries(sceneVars(at, evening))) {
        stageRef.current?.style.setProperty(name, value);
      }
      return undefined;
    },
  });
  const first = useRef(sceneVars(driven ? toNumber(progress, 0, 0, 1) : 0, evening)).current;

  // biome-ignore lint/correctness/useExhaustiveDependencies: the light changes at the same position
  useLayoutEffect(redraw, [evening, redraw]);

  // The drawings are big; adding them here keeps them out of server-rendered HTML.
  useLayoutEffect(() => {
    const pictures = parallaxPictures();
    for (const img of stageRef.current?.querySelectorAll<HTMLImageElement>("[data-picture]") ??
      []) {
      const picture = pictures.find(({ name }) => name === img.dataset.picture);
      if (picture) img.src = img.dataset.dusk === undefined ? picture.day : picture.dusk;
    }
  }, []);

  const layer = (name: Name) => (
    <div className={`${PREFIX}-layer ${PREFIX}-${name}`} aria-hidden="true">
      <Picture name={name} />
    </div>
  );

  return (
    <EffectRoot
      {...rest}
      defaultHeight={460}
      label={title || "Landscape"}
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{ [`--${PREFIX}-depth`]: toNumber(depth, 1, 0, 1) }}
    >
      <section
        className={PREFIX}
        aria-label={driven ? undefined : "Scroll through the valley into the evening"}
        {...scrollerProps}
      >
        <div className={`${PREFIX}-track`}>
          <div
            className={`${PREFIX}-stage`}
            ref={stageRef}
            style={{ ...first, ...titleVars(title) } as CSSProperties}
          >
            <div className={`${PREFIX}-sky`} />
            <div className={`${PREFIX}-sky ${PREFIX}-evening`} />
            <div className={`${PREFIX}-stars`} />
            <div className={`${PREFIX}-sun`} />
            <div className={`${PREFIX}-drift`} aria-hidden="true">
              {CLOUDS.map(([left, top, width, start]) => (
                <div
                  key={left}
                  className={`${PREFIX}-cloud`}
                  style={{
                    left: `${left}%`,
                    top: `${top}%`,
                    width: `${width}cqh`,
                    animationDelay: `${-start}s`,
                  }}
                >
                  <svg viewBox="0 0 110 40" aria-hidden="true">
                    <path d={CLOUD} />
                  </svg>
                </div>
              ))}
            </div>
            {layer("far")}
            <div className={`${PREFIX}-birds`} aria-hidden="true">
              <svg viewBox="0 0 120 60" aria-hidden="true">
                <path d="M4 30q9-9 15 0 6-9 15 0" />
                <path d="M44 14q9-9 15 0 6-9 15 0" />
                <path d="M82 34q7-7 12 0 5-7 12 0" />
                <path d="M40 48q7-7 12 0 5-7 12 0" />
              </svg>
            </div>
            <div className={`${PREFIX}-title`}>
              {title ? <span className={`${PREFIX}-name`}>{title}</span> : null}
              {tagline ? <span className={`${PREFIX}-tagline`}>{tagline}</span> : null}
            </div>
            {layer("mid")}
            {layer("near")}
            {layer("hills")}
            {layer("forest")}
            <div className={`${PREFIX}-flies`} aria-hidden="true">
              {FLIES.map((left, i) => (
                <span
                  key={left}
                  className={`${PREFIX}-fly`}
                  style={{
                    left: `${left}%`,
                    top: `${(i * 37) % 100}%`,
                    animationDelay: `${-i * 1.3}s`,
                    animationDuration: `${2.6 + (i % 4) * 0.7}s`,
                  }}
                />
              ))}
            </div>
            <div className={`${PREFIX}-side`} aria-hidden="true">
              <Picture name="left" />
            </div>
            <div className={`${PREFIX}-side ${PREFIX}-right`} aria-hidden="true">
              <Picture name="right" />
            </div>
            <div className={`${PREFIX}-front`}>
              <div className={`${PREFIX}-ground`} />
              <div className={`${PREFIX}-ground ${PREFIX}-evening`} />
              <div className={`${PREFIX}-grass`} aria-hidden="true">
                <Picture name="front" />
              </div>
              <div className={`${PREFIX}-words`}>
                {heading ? <span className={`${PREFIX}-heading`}>{heading}</span> : null}
                {text ? <span className={`${PREFIX}-text`}>{text}</span> : null}
              </div>
            </div>
            {driven ? null : <div className={`${PREFIX}-cue`} aria-hidden="true" />}
          </div>
        </div>
      </section>
    </EffectRoot>
  );
}
