"use client";

import {
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { estimateFit, type FitBox, splitWords, useFitText } from "../core/fitText";
import { useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import type { BaseProps, SpeedProps } from "../core/types";
import { toNumber } from "../core/utils";
import { styles, WAVE } from "./GradientStrokeTextStyles";

export interface GradientStrokeTextProps extends Omit<BaseProps, "onChange">, SpeedProps {
  /** The headline. Long ones wrap into lines. @default "MAKE WAVES" */
  text?: string;
  /** Colours that run along the outline; the letters fill with them in turn. */
  colors?: readonly string[];
  /** Colour of the paper, and of the empty letters. Needs to be opaque. @default "#fff8ec" */
  background?: string;
  /** Thickness of the outline compared with the letters (0.5–2). @default 1 */
  strokeWidth?: number;
  /** Let a wave of colour roll through the letters while nobody touches them. @default true */
  autoPlay?: boolean;
  /** Whether all letters are full, when you control it yourself. */
  filled?: boolean;
  /** Whether all letters are full at the start. @default false */
  defaultFilled?: boolean;
  /** Called when a click, tap or key press fills or empties the whole headline. */
  onFilledChange?: (filled: boolean) => void;
}

const SLUG = "gradient-stroke-text";
const COLORS = ["#ff2e63", "#ff8a00", "#f7b500", "#14b87a", "#1f7bff", "#8f3dff"] as const;
const FIT: FitBox = { wide: 86, tall: 78, largest: 62, lineHeight: 1.04 };
/** How many letters to each side of the crest the automatic wave reaches. */
const SWELL = 2.9;
/** Where the wave stands in the first frame, which is also the still picture. */
const FIRST_CREST = 3.2;
/** Letters per step (60 steps per second). */
const WAVE_SPEED = 0.05;
/** Letters of calm between two waves. */
const CALM = 2;
/** Steps to wait after the pointer left before the wave returns. */
const IDLE_STEPS = 70;
/** Steps one round of the running outline takes. */
const RUN_STEPS = 560;
/** Steps between two letters when the whole headline fills or empties. */
const STAGGER = 4;
/** Outlines behind the headline, the furthest first. */
const ECHOES = [3, 2, 1];

/** Keeps accents, skin tones, flags and joined emoji together. */
const splitLetters = (word: string): string[] =>
  word.match(/\p{RI}{2}|\P{M}[\p{M}\p{EMod}]*(?:\u200d\P{M}[\p{M}\p{EMod}]*)*/gu) ?? [];

/** How full the wave leaves the letter at `index`: 1 under the crest, 0 far from it. */
function swellAt(index: number, crest: number): number {
  const near = Math.max(0, 1 - Math.abs(index - crest) / SWELL);
  return Math.min(1, near * near * (3 - 2 * near) * 1.25);
}

interface Glass {
  node: HTMLElement;
  level: number;
  target: number;
  /** Steps before it starts to move towards the target. */
  wait: number;
  sway: number;
}

interface PlainProps {
  ref?: RefObject<HTMLDivElement | null>;
  text: string;
  className: string;
  style?: Record<string, string>;
}

/** The headline without anything inside: the outline and its echoes. */
function Plain({ ref, text, className, style }: PlainProps) {
  const own = useRef<HTMLDivElement>(null);
  const target = ref ?? own;
  useFitText(target, SLUG, text, FIT);
  return (
    <div
      ref={target}
      className={`mxac-gradient-stroke-text-words ${className}`}
      style={{ ...estimateFit(SLUG, text, FIT), ...style } as CSSProperties}
      aria-hidden="true"
    >
      {splitWords(text).map((word, index) => (
        <span className="mxac-gradient-stroke-text-word" data-word="" key={index}>
          {splitLetters(word).map((char, at) => (
            <span className="mxac-gradient-stroke-text-letter" key={at}>
              {char}
            </span>
          ))}
        </span>
      ))}
    </div>
  );
}

/** A headline drawn as a crisp outline of running colours, whose letters fill up like glasses. */
export function GradientStrokeText({
  text = "MAKE WAVES",
  colors = COLORS,
  background = "#fff8ec",
  strokeWidth = 1,
  autoPlay = true,
  filled,
  defaultFilled = false,
  onFilledChange,
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: GradientStrokeTextProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const speedValue = toNumber(speed, 1, 0, 4);
  const [ownFilled, setOwnFilled] = useState(defaultFilled);
  const full = filled ?? ownFilled;
  // The loop owns the levels after the first render, so what React wrote must not change.
  const [firstFull] = useState(full);
  const stageRef = useRef<HTMLButtonElement>(null);
  const outlineRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const scene = useRef({
    glasses: [] as Glass[],
    crest: FIRST_CREST,
    run: 0,
    /** Steps left before the wave returns; Infinity while a pointer is here. */
    hold: 0,
    /** The letter under the pointer. */
    touched: -1,
    full,
  });
  useFitText(bodyRef, SLUG, text, FIT);

  const paint = ({ node, level, sway }: Glass) => {
    node.style.setProperty("--mxac-gradient-stroke-text-level", level.toFixed(3));
    node.style.setProperty("--mxac-gradient-stroke-text-sway", sway.toFixed(3));
  };

  const step = () => {
    const state = scene.current;
    const { glasses } = state;
    const before = Math.floor(state.run / 2);
    state.run += speedValue;
    // Half the frames are plenty for a slow gradient, and it is the costly part.
    if (outlineRef.current && Math.floor(state.run / 2) !== before) {
      const at = ((state.run / RUN_STEPS) % 1) * -200;
      outlineRef.current.style.backgroundPosition = `${at.toFixed(2)}% 0`;
    }
    const waving = autoPlay && !state.full && state.hold <= 0;
    if (state.hold > 0) {
      state.hold -= 1;
    } else if (waving) {
      state.crest += WAVE_SPEED * speedValue;
      if (state.crest > glasses.length + CALM) state.crest = -SWELL;
    }
    for (const [index, glass] of glasses.entries()) {
      if (glass.wait > 0) {
        glass.wait -= 1;
        continue;
      }
      if (!state.full) {
        const swell = waving ? swellAt(index, state.crest) : 0;
        glass.target = index === state.touched ? 1 : swell;
      }
      const gap = glass.target - glass.level;
      if (Math.abs(gap) < 0.002 && (glass.target === 0 || glass.target === 1)) {
        if (glass.level === glass.target) continue;
        glass.level = glass.target;
      } else {
        // Poured quickly, drained slowly.
        glass.level += gap * (gap > 0 ? 0.085 : 0.045);
      }
      glass.sway = (glass.sway + 0.011) % 1;
      paint(glass);
    }
  };
  useVisibleLoop(stageRef, step, { moving: !stopped });

  /** Without motion the letters change at once. */
  const settle = () => {
    const state = scene.current;
    for (const [index, glass] of state.glasses.entries()) {
      const still = state.hold > 0 || !autoPlay ? 0 : swellAt(index, FIRST_CREST);
      glass.level = state.full || index === state.touched ? 1 : still;
      paint(glass);
    }
  };
  const live = useLatest({ settle, stopped });

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new text has new letters
  useEffect(() => {
    const state = scene.current;
    const nodes = bodyRef.current?.querySelectorAll<HTMLElement>("[data-letter]") ?? [];
    state.glasses = [...nodes].map((node, index) => ({
      node,
      level: 0,
      target: state.full ? 1 : 0,
      wait: 0,
      sway: (index * 0.37) % 1,
    }));
    live.current.settle();
  }, [live, text]);

  useEffect(() => {
    const state = scene.current;
    if (state.full === full) return;
    state.full = full;
    // Once emptied, give the headline a moment before the wave comes back.
    if (!full) state.hold = Math.max(state.hold, IDLE_STEPS);
    state.crest = -SWELL;
    if (live.current.stopped) {
      live.current.settle();
      return;
    }
    const origin = Math.max(0, state.touched);
    for (const [index, glass] of state.glasses.entries()) {
      glass.target = full ? 1 : 0;
      glass.wait = Math.abs(index - origin) * STAGGER;
    }
  }, [live, full]);

  const aim = (event: ReactPointerEvent<HTMLElement>) => {
    const state = scene.current;
    // Not event.target: a finger keeps reporting the letter it touched first.
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    const letter = hit?.closest<HTMLElement>("[data-letter]");
    const index = letter && stageRef.current?.contains(letter) ? Number(letter.dataset.letter) : -1;
    state.hold = Number.POSITIVE_INFINITY;
    state.crest = -SWELL;
    if (index === state.touched) return;
    state.touched = index;
    if (stopped) settle();
  };
  const release = () => {
    const state = scene.current;
    state.touched = -1;
    state.hold = stopped ? 0 : IDLE_STEPS;
    if (stopped) settle();
  };

  const palette = colors.length > 0 ? colors : COLORS;
  const label = text.trim() || "Headline";
  let letterIndex = -1;
  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label={label}
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-gradient-stroke-text-run": `linear-gradient(90deg, ${[...palette, palette[0]].join(", ")})`,
        "--mxac-gradient-stroke-text-paper": background,
        "--mxac-gradient-stroke-text-focus": palette[4 % palette.length],
        "--mxac-gradient-stroke-text-stroke": toNumber(strokeWidth, 1, 0.5, 2),
        "--mxac-gradient-stroke-text-wave": WAVE,
      }}
    >
      <button
        ref={stageRef}
        type="button"
        className="mxac-gradient-stroke-text mxac-follows-pointer"
        aria-label={label}
        aria-pressed={full}
        onClick={() => {
          if (filled === undefined) setOwnFilled(!full);
          onFilledChange?.(!full);
        }}
        onPointerMove={aim}
        onPointerDown={aim}
        onPointerLeave={release}
        onPointerCancel={release}
      >
        {ECHOES.map((depth) => (
          <Plain
            key={depth}
            text={text}
            className="mxac-gradient-stroke-text-echo"
            style={{
              "--mxac-gradient-stroke-text-line": `color-mix(in srgb, ${palette[depth % palette.length]} ${62 - depth * 14}%, ${background})`,
              translate: `${depth * 0.045}em ${depth * 0.05}em`,
            }}
          />
        ))}
        <Plain ref={outlineRef} text={text} className="mxac-gradient-stroke-text-outline" />
        <div
          ref={bodyRef}
          className="mxac-gradient-stroke-text-words mxac-gradient-stroke-text-body"
          style={estimateFit(SLUG, text, FIT) as CSSProperties}
          aria-hidden="true"
        >
          {splitWords(text).map((word, index) => (
            <span className="mxac-gradient-stroke-text-word" data-word="" key={`${text}-${index}`}>
              {splitLetters(word).map((char, at) => {
                letterIndex += 1;
                const glass = {
                  "--mxac-gradient-stroke-text-level": firstFull
                    ? 1
                    : Number((autoPlay ? swellAt(letterIndex, FIRST_CREST) : 0).toFixed(3)),
                  "--mxac-gradient-stroke-text-sway": Number(((letterIndex * 0.37) % 1).toFixed(3)),
                  "--mxac-gradient-stroke-text-ink": palette[letterIndex % palette.length],
                };
                return (
                  <span
                    className="mxac-gradient-stroke-text-letter"
                    data-char={char}
                    data-letter={letterIndex}
                    key={at}
                    style={glass as CSSProperties}
                  >
                    {char}
                  </span>
                );
              })}
            </span>
          ))}
        </div>
      </button>
    </EffectRoot>
  );
}
