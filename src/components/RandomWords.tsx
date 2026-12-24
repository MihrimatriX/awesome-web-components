"use client";

import { type CSSProperties, useLayoutEffect, useRef, useState } from "react";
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
/** Rough width of an uppercase character in ems, used until the real text is measured. */
const CHAR_EMS = 0.6;

/** Comic-style words that pop in one after another. */
export function RandomWords({
  words = DEFAULT_WORDS,
  duration = 2000,
  suffix = "!",
  hue = 350,
  onWordChange,
  paused,
  respectReducedMotion,
  lang,
  ...rest
}: RandomWordsProps) {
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
  const textRef = useRef<SVGTextElement>(null);

  // The stylesheet sizes the word from its width in ems, so any word in any font fills
  // the box without being stretched. The ratio does not depend on the box, so resizing
  // needs no JavaScript.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new text has a new width
  useLayoutEffect(() => {
    const measure = () => {
      const node = textRef.current;
      if (!node) return;
      const ems = node.getComputedTextLength() / Number.parseFloat(getComputedStyle(node).fontSize);
      if (ems > 0) node.style.setProperty("--mxac-word-ems", ems.toFixed(3));
    };
    measure();
    document.fonts?.addEventListener("loadingdone", measure);
    return () => document.fonts?.removeEventListener("loadingdone", measure);
  }, [text]);

  return (
    <EffectRoot
      {...rest}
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
        className="mxac-random-words"
        // Words are uppercased in CSS; the built-in list is English, so keep a
        // Turkish page from turning "midnight" into "MİDNİGHT".
        lang={lang ?? (list === DEFAULT_WORDS ? "en" : undefined)}
        onAnimationIteration={advanceWord}
      >
        <svg className="mxac-random-words-layer" aria-hidden="true" focusable="false">
          <text
            ref={textRef}
            dominantBaseline="central"
            textAnchor="middle"
            x="50%"
            y="50%"
            style={{ "--mxac-word-ems": Math.max(1, text.length) * CHAR_EMS } as CSSProperties}
          >
            {text}
          </text>
        </svg>
      </div>
    </EffectRoot>
  );
}
