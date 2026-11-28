"use client";

import { forwardRef, useState } from "react";
import { EffectRoot } from "./core/EffectRoot";
import { useLatest, useMotionPaused } from "./core/hooks";
import type { BaseProps } from "./core/types";
import { toNumber } from "./core/utils";

export interface RandomWordsProps extends BaseProps {
  /** Words to cycle through. Defaults to a built-in English list. */
  words?: readonly string[];
  /** Milliseconds each word stays on screen (250–20000). @default 2000 */
  duration?: number;
  /** Text appended to every word. @default "!" */
  suffix?: string;
  /** Background hue (0–360) of the first word; each next word shifts it. @default 350 */
  hue?: number;
  /** Called with the new word every time it changes. */
  onWordChange?: (word: string) => void;
}

export const DEFAULT_WORDS: readonly string[] = [
  "random words",
  "awesome",
  "spark",
  "motion",
  "pixel",
  "dream",
  "neon",
  "canvas",
  "orbit",
  "storm",
  "signal",
  "glow",
  "velocity",
  "matrix",
  "wonder",
  "react",
  "visual",
  "energy",
  "vector",
  "pulse",
  "rainbow",
  "comet",
  "particle",
  "midnight",
  "fire",
  "fluid",
  "gravity",
  "laser",
  "crystal",
  "echo",
  "future",
  "random",
  "words",
];

const HUE_STEP = 47;

/** Comic-style words that pop in one after another. */
export const RandomWords = forwardRef<HTMLDivElement, RandomWordsProps>(
  function RandomWords(
    {
      words = DEFAULT_WORDS,
      duration = 2000,
      suffix = "!",
      hue = 350,
      onWordChange,
      paused,
      respectReducedMotion,
      lang,
      ...rest
    },
    ref,
  ) {
    // One state object so a word change is a single render.
    const [state, setState] = useState({ index: 0, hueShift: 0 });
    const list = words.length > 0 ? words : DEFAULT_WORDS;
    const word = list[state.index % list.length] ?? "awesome";
    const stopped = useMotionPaused(paused, respectReducedMotion);
    const onWordChangeRef = useLatest(onWordChange);
    const baseHue = toNumber(hue, 350, 0, 360);

    const advanceWord = () => {
      const next = state.index + 1 + Math.floor(Math.random() * 3);
      setState({ index: next, hueShift: (state.hueShift + HUE_STEP) % 360 });
      onWordChangeRef.current?.(list[next % list.length] ?? "awesome");
    };

    const text = `${word}${suffix}`;

    return (
      <EffectRoot
        {...rest}
        ref={ref}
        defaultHeight={320}
        label={text}
        motionAlways={respectReducedMotion === false}
        cssVars={{
          "--mxac-word-duration": `${toNumber(duration, 2000, 250, 20000)}ms`,
          "--mxac-word-hue": (baseHue + state.hueShift) % 360,
          "--mxac-word-play-state": stopped ? "paused" : "running",
        }}
      >
        <div
          className="aw-random-words"
          // Words are uppercased in CSS; the built-in list is English, so keep a
          // Turkish page from turning "midnight" into "MİDNİGHT".
          lang={lang ?? (list === DEFAULT_WORDS ? "en" : undefined)}
          onAnimationIteration={advanceWord}
        >
          <svg aria-hidden="true" focusable="false">
            <g className="aw-random-words-layer">
              <text
                className="aw-random-words-shadow"
                dominantBaseline="central"
                fill="#222"
                stroke="#222"
                strokeLinecap="round"
                strokeWidth="1.5%"
                textAnchor="middle"
                textLength="86%"
                lengthAdjust="spacingAndGlyphs"
                x="50%"
                y="50%"
              >
                {text}
              </text>
              <text
                className="aw-random-words-text"
                dominantBaseline="central"
                fill="white"
                textAnchor="middle"
                textLength="86%"
                lengthAdjust="spacingAndGlyphs"
                x="50%"
                y="50%"
              >
                {text}
              </text>
            </g>
          </svg>
        </div>
      </EffectRoot>
    );
  },
);
