"use client";

import { type CSSProperties, useEffect, useId, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { estimateFit, type FitBox, splitWords, useFitText } from "../core/fitText";
import { useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import { observeResize } from "../core/observe";
import type { BaseProps, SpeedProps } from "../core/types";
import { clamp, toNumber } from "../core/utils";
import { styles } from "./GhostTextStyles";

export interface GhostTextProps extends BaseProps, SpeedProps {
  /** The haunted words. @default "PHANTOM" */
  text?: string;
  /** Colour of the neon tubes and their smoke. @default "#ff1626" */
  color?: string;
  /** Colour of the room behind the letters. @default "#090203" */
  background?: string;
  /** How many neighbouring letters the pointer disturbs (0.4–3). @default 1 */
  reach?: number;
  /** How far the smoke rises before it thins out (0–2). @default 1 */
  drift?: number;
}

const SLUG = "ghost-text";
/** Where the idle wave stands in the first frame, which is also the still picture. */
const WAVE_START = 0.15;
const WAVE_HEIGHT = 0.96;
/** Letters per step (60 steps per second). */
const WAVE_SPEED = 0.055;
/** Letters of silence the wave travels through before it enters the word again. */
const WAVE_REST = 6;
/** Steps to wait after the pointer left before the wave returns. */
const IDLE_STEPS = 130;
const FIT: FitBox = { wide: 80, tall: 72, largest: 50 };
/** Three noise patterns, so neighbouring letters do not tear in the same way. */
const SEEDS = [3, 11, 27];

/** A solid letter: frayed, brush-like edges and a soft hot core. `bend` and blurs are in ems. */
const TUBE = { grain: 7, bend: 0.03, core: 0.036, glow: 0.014 } as const;

/**
 * Three stages of smoke. `bend` and `blur` are in ems and baked once per letter; the loop
 * only fades and moves the finished pictures, which the compositor does for free.
 * `holes` is the contrast of the noise that eats into the letter.
 */
const WISPS = [
  {
    bend: 0.2,
    blur: [0.014, 0.03],
    grain: 3,
    holes: 2.4,
    peak: 0.34,
    width: 0.24,
    alpha: 1,
    rise: 0.2,
  },
  {
    bend: 0.62,
    blur: [0.034, 0.1],
    grain: 2.1,
    holes: 4,
    peak: 0.66,
    width: 0.28,
    alpha: 1,
    rise: 0.5,
  },
  {
    bend: 1.1,
    blur: [0.085, 0.22],
    grain: 1.5,
    holes: 4.6,
    peak: 1,
    width: 0.36,
    alpha: 0.9,
    rise: 0.9,
  },
] as const;

/** Keeps combining accents on their letter. */
const splitLetters = (word: string): string[] => word.match(/\P{M}\p{M}*/gu) ?? [];

/** How strongly the idle wave at `position` pulls on the letter at `index`. */
function waveAt(position: number, index: number): number {
  return WAVE_HEIGHT * Math.exp(-(((index - position) / 1.05) ** 2));
}

interface LayerStyle {
  opacity: string;
  transform: string;
}

const bump = (value: number, centre: number, width: number) =>
  Math.exp(-(((value - centre) / width) ** 2));

/**
 * Styles of one letter's four layers at `amount` dissolved (0 solid, 1 smoke). Shared by the
 * first render and the loop, so the server markup already shows the smoke.
 */
function letterLayers(amount: number, index: number, time: number, wind: number, drift: number) {
  const solid = clamp(1.06 - amount * 2.2, 0, 1);
  const layers: LayerStyle[] = [
    {
      opacity: (solid * solid * (3 - 2 * solid)).toFixed(3),
      transform: `scale(${(1 + amount * 0.05).toFixed(3)})`,
    },
  ];
  // A solid letter emits nothing at all.
  const presence = clamp(amount * 7, 0, 1);
  for (const [stage, wisp] of WISPS.entries()) {
    const sway = Math.sin(time * 0.021 + index * 1.7 + stage * 2.1) * amount;
    const past = Math.max(0, amount - wisp.peak * 0.4);
    const x = (wind * past * (0.25 + stage * 0.2) + sway * 0.05 * (stage + 1)) * drift;
    const y = -past * wisp.rise * drift;
    const turn = (sway * 4 + wind * past * 14) * (stage + 1) * 0.5;
    const grow = 1 + past * (0.1 + stage * 0.14);
    layers.push({
      opacity: (presence * wisp.alpha * bump(amount, wisp.peak, wisp.width)).toFixed(3),
      transform: `translate3d(${x.toFixed(3)}em, ${y.toFixed(3)}em, 0) rotate(${turn.toFixed(2)}deg) scale(${grow.toFixed(3)}, ${(grow + past * 0.3).toFixed(3)})`,
    });
  }
  return layers;
}

interface Letter {
  layers: HTMLElement[];
  /** Centre inside the stage, in pixels. */
  x: number;
  y: number;
  amount: number;
  target: number;
  wind: number;
}

/** Blood-red neon letters that come apart into drifting smoke where the pointer passes. */
export function GhostText({
  text = "PHANTOM",
  color = "#ff1626",
  background = "#090203",
  reach = 1,
  drift = 1,
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: GhostTextProps) {
  const filterId = `mxac-ghost-text-${useId().replace(/[^\w-]/g, "")}`;
  const stageRef = useRef<HTMLDivElement>(null);
  const wordsRef = useRef<HTMLDivElement>(null);
  const filtersRef = useRef<SVGSVGElement>(null);
  const speedValue = toNumber(speed, 1, 0, 4);
  const driftValue = toNumber(drift, 1, 0, 2);
  const reachValue = toNumber(reach, 1, 0.4, 3);
  const stopped = useMotionPaused(paused, respectReducedMotion) || speedValue === 0;
  useFitText(wordsRef, SLUG, text, FIT);

  const scene = useRef({
    letters: [] as Letter[],
    fontSize: 100,
    time: 0,
    wave: WAVE_START,
    /** Steps left before the wave returns; Infinity while a pointer is here. */
    hold: 0,
    pointer: null as { x: number; y: number } | null,
  });

  const paint = (letter: Letter, index: number) => {
    const styled = letterLayers(letter.amount, index, scene.current.time, letter.wind, driftValue);
    for (const [layer, style] of styled.entries()) {
      const node = letter.layers[layer];
      // Most layers are invisible most of the time; moving those would be wasted work.
      if (!node || (style.opacity === "0.000" && Number(node.style.opacity) === 0)) continue;
      node.style.opacity = style.opacity;
      node.style.transform = style.transform;
    }
  };

  const step = () => {
    const state = scene.current;
    const { letters, pointer } = state;
    state.time += 1;
    if (state.hold > 0) {
      state.hold -= 1;
      // Start outside the word, not in the middle of it.
      if (state.hold === 0) state.wave = -2.5;
    } else {
      state.wave += WAVE_SPEED;
      if (state.wave > letters.length + WAVE_REST) state.wave = -2.5;
    }
    for (const [index, letter] of letters.entries()) {
      const waving = state.hold > 0 ? 0 : waveAt(state.wave, index);
      // Breathing in and out keeps the smoke alive under a pointer that rests.
      const breath = 0.84 + 0.16 * Math.sin(state.time * 0.045 + index * 1.3);
      const held = pointer ? influence(letter, pointer.x, pointer.y) * breath : 0;
      letter.target = Math.max(letter.target * 0.965, held, waving);
      if (waving > held) letter.wind += (0.55 - letter.wind) * 0.03;
      if (letter.target < 0.004) letter.target = 0;
      const gap = letter.target - letter.amount;
      if (letter.target === 0 && letter.amount === 0) continue;
      // Quick to burst, slow to gather again.
      letter.amount += gap * (gap > 0 ? 0.13 : 0.045);
      if (letter.target === 0 && letter.amount < 0.004) letter.amount = 0;
      paint(letter, index);
    }
  };

  const influence = (letter: Letter, x: number, y: number) => {
    const size = scene.current.fontSize * 0.52 * reachValue;
    const distance = Math.hypot(letter.x - x, (letter.y - y) * 0.75) / size;
    // Flat on top: the letter under the pointer goes completely, its neighbours partly.
    return Math.exp(-((Math.max(0, distance - 0.35) / 0.95) ** 2));
  };

  useVisibleLoop(stageRef, step, { moving: !stopped, speed: speedValue });

  const live = useLatest({ paint, influence, jump: stopped && !paused });

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new text has new letters
  useEffect(() => {
    const stage = stageRef.current;
    const words = wordsRef.current;
    if (!stage || !words) return undefined;
    const state = scene.current;

    state.letters = [...words.querySelectorAll<HTMLElement>("[data-letter]")].map((node, index) => {
      const amount = waveAt(state.wave, index);
      const layers = [...node.children].filter((child) => child instanceof HTMLElement);
      return { layers, x: 0, y: 0, amount, target: 0, wind: 0.55 };
    });
    for (const [index, letter] of state.letters.entries()) live.current.paint(letter, index);

    const measure = () => {
      const size = Number.parseFloat(getComputedStyle(words).fontSize) || 100;
      state.fontSize = size;
      for (const letter of state.letters) {
        const box = letter.layers[0]?.parentElement;
        if (!box) continue;
        letter.x = box.offsetLeft + box.offsetWidth / 2;
        letter.y = box.offsetTop + box.offsetHeight / 2;
      }
      // Filter numbers are pixels, so they have to follow the font size.
      const tube = filtersRef.current?.querySelector("[data-tube]")?.children;
      tube?.[0]?.setAttribute("baseFrequency", noiseScale(TUBE.grain, size));
      tube?.[1]?.setAttribute("scale", (TUBE.bend * size).toFixed(1));
      tube?.[2]?.setAttribute("stdDeviation", (TUBE.core * size).toFixed(2));
      tube?.[4]?.setAttribute("stdDeviation", (TUBE.glow * size).toFixed(2));
      const filters = filtersRef.current?.querySelectorAll<SVGFilterElement>("[data-stage]") ?? [];
      for (const filter of filters) {
        const wisp = WISPS[Number(filter.dataset.stage)];
        if (!wisp) continue;
        const [noise, bend] = filter.children;
        noise?.setAttribute("baseFrequency", noiseScale(wisp.grain, size));
        bend?.setAttribute("scale", (wisp.bend * size).toFixed(1));
        filter.lastElementChild?.setAttribute("stdDeviation", blurScale(wisp.blur, size));
      }
    };
    measure();
    // The box can also grow around words that keep their size, which moves them.
    const stopWords = observeResize(words, measure);
    const stopStage = observeResize(stage, measure);
    return () => {
      stopWords();
      stopStage();
    };
  }, [live, text]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const state = scene.current;

    const move = (event: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const from = state.pointer ?? { x, y };
      const wind = clamp((x - from.x) / (state.fontSize * 0.12), -1, 1);
      // Walk the whole segment: a quick flick must not jump over letters.
      const samples = clamp(
        Math.ceil(Math.hypot(x - from.x, y - from.y) / (state.fontSize * 0.3)),
        1,
        12,
      );
      for (const [index, letter] of state.letters.entries()) {
        let hit = 0;
        for (let i = 1; i <= samples; i += 1) {
          const at = i / samples;
          hit = Math.max(
            hit,
            live.current.influence(letter, from.x + (x - from.x) * at, from.y + (y - from.y) * at),
          );
        }
        letter.wind += (wind - letter.wind) * 0.35 * hit;
        if (live.current.jump) {
          letter.amount = hit;
          live.current.paint(letter, index);
        } else {
          letter.target = Math.max(letter.target, hit);
        }
      }
      state.pointer = { x, y };
      state.hold = Number.POSITIVE_INFINITY;
    };
    const leave = () => {
      state.pointer = null;
      state.hold = IDLE_STEPS;
      if (!live.current.jump) return;
      for (const [index, letter] of state.letters.entries()) {
        letter.amount = waveAt(WAVE_START, index);
        live.current.paint(letter, index);
      }
    };

    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerdown", move);
    stage.addEventListener("pointerleave", leave);
    stage.addEventListener("pointercancel", leave);
    return () => {
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerdown", move);
      stage.removeEventListener("pointerleave", leave);
      stage.removeEventListener("pointercancel", leave);
    };
  }, [live]);

  // Covers the start values React writes again for a new drift, also while nothing moves.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the drift changed
  useEffect(() => {
    for (const [index, letter] of scene.current.letters.entries())
      live.current.paint(letter, index);
  }, [live, driftValue]);

  let letterIndex = -1;
  return (
    <EffectRoot
      {...rest}
      defaultHeight={360}
      label={text.trim() || "Ghost text"}
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-ghost-text-color": color,
        "--mxac-ghost-text-room": background,
      }}
    >
      <div ref={stageRef} className="mxac-ghost-text mxac-follows-pointer">
        <svg
          ref={filtersRef}
          className="mxac-ghost-text-filters"
          aria-hidden="true"
          focusable="false"
        >
          <filter
            id={`${filterId}-tube`}
            data-tube=""
            x="-30%"
            y="-20%"
            width="160%"
            height="140%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency={noiseScale(TUBE.grain, 120)}
              numOctaves={2}
              seed={5}
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale={TUBE.bend * 120}
              xChannelSelector="R"
              yChannelSelector="G"
              result="tube"
            />
            <feGaussianBlur stdDeviation={TUBE.core * 120} />
            {/* Only the middle of a stroke is still dense after the blur: that is the hot core,
                a lighter shade of whatever colour the tube has. */}
            <feColorMatrix
              type="matrix"
              values="1 0 0 0 0.3  0 1 0 0 0.24  0 0 1 0 0.2  0 0 0 2.9 -1.95"
            />
            <feGaussianBlur stdDeviation={TUBE.glow * 120} result="core" />
            <feMerge>
              <feMergeNode in="tube" />
              <feMergeNode in="core" />
            </feMerge>
          </filter>
          {WISPS.flatMap((wisp, stage) =>
            SEEDS.map((seed, variant) => (
              <filter
                id={`${filterId}-${stage}-${variant}`}
                data-stage={stage}
                key={`${stage}-${variant}`}
                x="-120%"
                y="-80%"
                width="340%"
                height="260%"
                colorInterpolationFilters="sRGB"
              >
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency={noiseScale(wisp.grain, 120)}
                  numOctaves={3}
                  seed={seed + stage}
                  result="noise"
                />
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="noise"
                  scale={wisp.bend * 120}
                  xChannelSelector="R"
                  yChannelSelector="G"
                  result="bent"
                />
                <feColorMatrix
                  in="noise"
                  type="matrix"
                  values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 ${wisp.holes} 0 ${0.62 - wisp.holes / 2}`}
                  result="holes"
                />
                <feComposite in="bent" in2="holes" operator="in" />
                <feGaussianBlur stdDeviation={blurScale(wisp.blur, 120)} />
              </filter>
            )),
          )}
        </svg>
        <div className="mxac-ghost-text-fog" />
        <div className="mxac-ghost-text-vignette" />
        <div
          ref={wordsRef}
          className="mxac-ghost-text-words"
          style={estimateFit(SLUG, text, FIT) as CSSProperties}
        >
          {splitWords(text).map((word, wordIndex) => (
            <span className="mxac-ghost-text-word" data-word="" key={`${text}-${wordIndex}`}>
              {splitLetters(word).map((char, charIndex) => {
                letterIndex += 1;
                const index = letterIndex;
                const layers = letterLayers(waveAt(WAVE_START, index), index, 0, 0.55, driftValue);
                return (
                  <span className="mxac-ghost-text-letter" data-letter="" key={charIndex}>
                    <span className="mxac-ghost-text-core" data-char={char} style={layers[0]}>
                      <span
                        className="mxac-ghost-text-tube"
                        style={{ filter: `url(#${filterId}-tube)` }}
                      >
                        {char}
                      </span>
                    </span>
                    {WISPS.map((_, stage) => (
                      <span className="mxac-ghost-text-wisp" key={stage} style={layers[stage + 1]}>
                        <span
                          className="mxac-ghost-text-smoke"
                          style={{
                            filter: `url(#${filterId}-${stage}-${index % SEEDS.length})`,
                          }}
                        >
                          {char}
                        </span>
                      </span>
                    ))}
                  </span>
                );
              })}
            </span>
          ))}
        </div>
      </div>
    </EffectRoot>
  );
}

/** Noise stretched upwards, so the letters tear into rising strands. */
function noiseScale(grain: number, fontSize: number): string {
  return `${((grain * 1.5) / fontSize).toFixed(4)} ${((grain * 0.75) / fontSize).toFixed(4)}`;
}

/** Blurred along the rise more than across it. */
function blurScale([x, y]: readonly [number, number], fontSize: number): string {
  return `${(x * fontSize).toFixed(2)} ${(y * fontSize).toFixed(2)}`;
}
