"use client";

import type { CSSProperties } from "react";
import { type ImageItem, SCENE_NAMES, sceneItems } from "../core/art";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { toInt, toNumber } from "../core/utils";
import { circleSliderStyles } from "./CircleSliderStyles";

export interface CircleSliderProps extends BaseProps {
  /** Pictures with `src`, `alt`, `title` and `text`. @default five drawn landscapes */
  items?: ImageItem[];
  /** Seconds from one picture to the next. @default 5 */
  interval?: number;
  /** Picture the show starts with, and the one a paused slider shows. @default 0 */
  startIndex?: number;
  /** Colour of the ring around the next picture and of the dots. @default "#ffe2b0" */
  accentColor?: string;
  /** Hold the show while the pointer is over it. @default false */
  pauseOnHover?: boolean;
}

const PREFIX = "mxac-circle-slider";

const DEFAULT_TEXT: Record<string, string> = {
  coast: "Salt air and an unhurried tide",
  canyon: "Walls that keep the last light",
  aurora: "Green fire over a frozen ridge",
  meadow: "Hills that roll until lunch",
  fjord: "Still water between old stone",
};
const SCENES = sceneItems(SCENE_NAMES.length);
const DEFAULT_ITEMS: ImageItem[] = Object.entries(DEFAULT_TEXT).map(([name, text]) => ({
  ...SCENES[SCENE_NAMES.indexOf(name as (typeof SCENE_NAMES)[number])]!,
  text,
}));

/** How far into the first picture the show starts: opened, settled, with the next one waiting. */
const HEAD_START = 0.56;

/**
 * The next picture waits in a small lens, then opens from it as a circle over the last one.
 * Runs on CSS alone: server-rendered HTML plays without any script on the page.
 */
export function CircleSlider({
  items = DEFAULT_ITEMS,
  interval = 5,
  startIndex = 0,
  accentColor = "#ffe2b0",
  pauseOnHover = false,
  paused,
  respectReducedMotion,
  ...rest
}: CircleSliderProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const count = items.length;
  const many = count > 1;
  const start = toInt(startIndex, 0, 0, Math.max(0, count - 1));
  const titles = items.map((item) => item.title ?? item.alt).filter(Boolean);
  // Every layer plays the same keyframes; the offset is how many turns ago its own one began.
  const turn = (i: number) =>
    ({ [`--${PREFIX}-at`]: ((start - i + count) % count) + HEAD_START }) as CSSProperties;

  return (
    <EffectRoot
      {...rest}
      defaultHeight={440}
      label={titles.length ? `Slideshow: ${titles.join(", ")}` : "Slideshow"}
      styles={circleSliderStyles(count)}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        [`--${PREFIX}-turn`]: `${toNumber(interval, 5, 1.5, 120)}s`,
        [`--${PREFIX}-accent`]: accentColor,
      }}
    >
      {/* Another count means other keyframes, so all layers start over together. */}
      <div key={count} className={PREFIX} data-count={count} data-hold={pauseOnHover || undefined}>
        {items.map((item, i) => (
          <div key={i} className={`${PREFIX}-slide`} style={turn(i)}>
            <div className={`${PREFIX}-disc`}>
              <img src={item.src} alt="" draggable={false} decoding="async" />
            </div>
          </div>
        ))}
        <div className={`${PREFIX}-shade`} />

        {items.map((item, i) => (
          <div key={i} className={`${PREFIX}-words`} style={turn(i)}>
            <div className={`${PREFIX}-line ${PREFIX}-count`}>
              <span>
                {String(i + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
              </span>
            </div>
            {item.title ? (
              <div
                className={`${PREFIX}-line ${PREFIX}-title`}
                style={{ [`--${PREFIX}-letters`]: item.title.length } as CSSProperties}
              >
                <span>{item.title}</span>
              </div>
            ) : null}
            {item.text ? (
              <div className={`${PREFIX}-line ${PREFIX}-text`}>
                <span>{item.text}</span>
              </div>
            ) : null}
          </div>
        ))}

        {many ? (
          <>
            <svg className={`${PREFIX}-ring`} viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="48" />
              <circle cx="50" cy="50" r="48" pathLength="1" />
            </svg>
            <div className={`${PREFIX}-dots`}>
              {items.map((_, i) => (
                <span key={i} style={turn(i)}>
                  <span />
                </span>
              ))}
            </div>
          </>
        ) : null}
      </div>
    </EffectRoot>
  );
}
