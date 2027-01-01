"use client";

import {
  type CSSProperties,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { estimateFit, type FitBox, splitWords, useFitText } from "../core/fitText";
import { useMotionPaused } from "../core/hooks";
import { observeResize } from "../core/observe";
import type { BaseProps, SpeedProps } from "../core/types";
import { clamp, seededRandom, toNumber } from "../core/utils";
import { type LensState, useLens } from "./FocusTextLens";
import { styles } from "./GooTextStyles";

export interface GooTextProps extends BaseProps, SpeedProps {
  /** The word or words. Short, heavy words melt best. @default "JELLY BEAN" */
  text?: string;
  /** Colour of the dry, flat letters. @default "#4b1d6b" */
  color?: string;
  /** Candy colours of the gel, one per letter in turn. Neighbours melt into each other. */
  colors?: string[];
  /** Page colour. @default "#ffd3df" */
  background?: string;
  /** Size of the lens (0.5–2). @default 1 */
  size?: number;
  /** How far the letters swell inside the lens (0–2). @default 1 */
  swell?: number;
  /** Let syrup drip from the letters inside the lens. @default true */
  drips?: boolean;
}

interface Drip {
  /** Centre in ems from the left edge of the letter. */
  x: number;
  width: number;
  length: number;
  seconds: number;
  delay: number;
}

const SLUG = "goo-text";
const DEFAULT_COLORS = ["#ff2d6f", "#ff7a1a", "#ffc21a", "#3ccf5a", "#18a8ff", "#a04bff"];
const FIT: FitBox = { wide: 84, tall: 74, largest: 54 };
/** Font size the filter lengths are written for on the server, in pixels. */
const GUESS = 150;

/** Keeps accents, skin tones, flags and joined emoji together. */
const splitLetters = (word: string): string[] =>
  word.match(/\p{RI}{2}|\P{M}[\p{M}\p{EMod}]*(?:\u200d\P{M}[\p{M}\p{EMod}]*)*/gu) ?? [];

/** Stretches of ink just above the baseline, in ems: the places a drip can hang from. */
function findFeet(letter: string, font: string): Array<readonly [number, number]> {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size * 2;
  canvas.height = size * 2;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  ctx.font = font.replace("%size%", `${size}px`);
  ctx.fillText(letter, size * 0.25, size * 1.4);
  const row = ctx.getImageData(0, Math.round(size * 1.35), canvas.width, 1).data;
  const feet: Array<readonly [number, number]> = [];
  let from = -1;
  for (let x = 0; x <= canvas.width; x += 1) {
    const ink = x < canvas.width && (row[x * 4 + 3] ?? 0) > 128;
    if (ink && from < 0) from = x;
    if (ink || from < 0) continue;
    if (x - from > size * 0.07) feet.push([from / size - 0.25, x / size - 0.25]);
    from = -1;
  }
  return feet;
}

/** One or two drips per letter, hanging from its real feet. */
function useDrips(
  wordsRef: RefObject<HTMLElement | null>,
  letters: readonly string[],
  enabled: boolean,
): readonly Drip[][] {
  const [drips, setDrips] = useState<readonly Drip[][]>([]);
  const key = letters.join("");
  // biome-ignore lint/correctness/useExhaustiveDependencies: the letters are compared by their text
  useEffect(() => {
    const words = wordsRef.current;
    if (!words || !enabled) {
      setDrips([]);
      return;
    }
    const { fontFamily, fontWeight } = getComputedStyle(words);
    const random = seededRandom(key.length * 131 + 7);
    setDrips(
      letters.map((letter) => {
        const feet = findFeet(letter, `${fontWeight} %size% ${fontFamily}`);
        return feet
          .filter((_, index) => index === 0 || random() < 0.6)
          .map(([left, right]) => {
            const width = clamp((right - left) * 0.5, 0.085, 0.13) * (0.85 + random() * 0.3);
            const room = Math.max(0, right - left - width);
            const seconds = 4.2 + random() * 3.2;
            return {
              x: left + width / 2 + room * (0.15 + random() * 0.7),
              width,
              length: 0.17 + random() * 0.26,
              seconds,
              delay: -random() * seconds,
            };
          });
      }),
    );
  }, [wordsRef, key, enabled]);
  return drips;
}

/** Only the drips under the lens run: animating the hidden ones as well costs twice as much. */
function useNearbyDrips(glassRef: RefObject<HTMLElement | null>, drips: readonly Drip[][]): void {
  useEffect(() => {
    const glass = glassRef.current;
    if (!glass || drips.length === 0) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          target.toggleAttribute("data-near", isIntersecting);
        }
      },
      // Drips hang down, so those of a line just above the lens count as well.
      { root: glass, rootMargin: "40% 2% 0px 2%" },
    );
    for (const node of glass.querySelectorAll(".mxac-goo-text-feet")) observer.observe(node);
    return () => observer.disconnect();
  }, [glassRef, drips]);
}

/** SVG filters count in pixels, so their lengths follow the font size of the headline. */
function useFilterScale(
  wordsRef: RefObject<HTMLElement | null>,
  filterRef: RefObject<SVGFilterElement | null>,
  text: string,
): void {
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new text has a new size
  useLayoutEffect(() => {
    const words = wordsRef.current;
    if (!words) return undefined;
    const apply = () => {
      const size = Number.parseFloat(getComputedStyle(words).fontSize);
      if (!(size > 0)) return;
      for (const node of filterRef.current?.querySelectorAll<SVGElement>("[data-em]") ?? []) {
        for (const part of (node.dataset.em ?? "").split(" ")) {
          const [name = "", ems = "0"] = part.split(":");
          node.setAttribute(name, (Number(ems) * size).toFixed(2));
        }
      }
    };
    apply();
    return observeResize(words, apply);
  }, [wordsRef, filterRef, text]);
}

const px = (ems: number) => (ems * GUESS).toFixed(2);

/** Flat letters that turn into glossy, dripping candy gel wherever a round lens passes. */
export function GooText({
  text = "JELLY BEAN",
  color = "#4b1d6b",
  colors = DEFAULT_COLORS,
  background = "#ffd3df",
  size = 1,
  swell = 1,
  drips = true,
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: GooTextProps) {
  const filterId = `mxac-goo-text-${useId().replace(/[^\w-]/g, "")}`;
  const stageRef = useRef<HTMLDivElement>(null);
  const flatRef = useRef<HTMLDivElement>(null);
  const gelRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const glassRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const filterRef = useRef<SVGFilterElement>(null);
  const wobble = useRef({ x: 0, y: 0, vx: 0, vy: 0 });
  const stopped = useMotionPaused(paused, respectReducedMotion);

  const shown = text.trim() || "GOO";
  const words = splitWords(shown).map(splitLetters);
  const candy = colors.length > 0 ? colors : DEFAULT_COLORS;
  const puff = toNumber(swell, 1, 0, 2);
  const drops = useDrips(gelRef, words.flat(), drips);
  useNearbyDrips(glassRef, drops);
  useFitText(flatRef, SLUG, shown, FIT);
  useFitText(gelRef, SLUG, shown, FIT);
  useFilterScale(gelRef, filterRef, `${shown} ${puff}`);

  const place = (x: number, y: number) => ({
    lens: `translate3d(calc(${(x * 100).toFixed(3)}cqw - var(--mxac-goo-text-r)), calc(${(y * 100).toFixed(3)}cqh - var(--mxac-goo-text-r)), 0)`,
    view: `translate3d(calc(var(--mxac-goo-text-r) - ${(x * 100).toFixed(3)}cqw), calc(var(--mxac-goo-text-r) - ${(y * 100).toFixed(3)}cqh), 0)`,
  });

  const paint = ({ x, y, vx, vy, press }: LensState) => {
    const lens = lensRef.current;
    const view = viewRef.current;
    if (!lens || !view) return;
    // A soft lens: it stretches along its way and wobbles when it stops.
    const soft = wobble.current;
    soft.vx = (soft.vx + (vx * 7 - soft.x) * 0.09) * 0.86;
    soft.vy = (soft.vy + (vy * 7 - soft.y) * 0.09) * 0.86;
    soft.x += soft.vx;
    soft.y += soft.vy;
    const stretch = Math.min(0.14, Math.hypot(soft.x, soft.y));
    const angle = (Math.atan2(soft.y, soft.x) * 180) / Math.PI;
    const moved = place(x, y);
    lens.style.transform =
      stretch < 0.002
        ? moved.lens
        : `${moved.lens} rotate(${angle.toFixed(2)}deg) scale(${(1 + stretch).toFixed(4)}, ${(1 - stretch * 0.8).toFixed(4)}) rotate(${(-angle).toFixed(2)}deg)`;
    lens.style.setProperty("--mxac-goo-text-press", press.toFixed(3));
    view.style.transform = moved.view;
  };
  const speedValue = toNumber(speed, 1, 0, 4);
  useLens(stageRef, {
    moving: !stopped,
    jump: stopped && !paused,
    speed: speedValue,
    layout: shown,
    paint,
  });

  const start = place(0.3, 0.5);
  const firstLetter = words.map((_, index) => words.slice(0, index).flat().length);

  const renderWords = (gel: boolean) =>
    words.map((letters, at) => (
      <span className="mxac-goo-text-word" data-word="" key={at}>
        {letters.map((letter, position) => {
          const index = (firstLetter[at] ?? 0) + position;
          return (
            <span
              className="mxac-goo-text-letter"
              key={position}
              style={gel ? { color: candy[index % candy.length] } : undefined}
            >
              {gel && drops[index]?.length ? (
                <span className="mxac-goo-text-feet">
                  {drops[index].map((drip, order) => (
                    <span
                      className="mxac-goo-text-drip"
                      key={order}
                      style={
                        {
                          left: `${(drip.x - drip.width / 2).toFixed(3)}em`,
                          width: `${drip.width.toFixed(3)}em`,
                          "--mxac-goo-text-length": `${drip.length.toFixed(3)}em`,
                          "--mxac-goo-text-time": `${drip.seconds.toFixed(2)}s`,
                          "--mxac-goo-text-delay": `${drip.delay.toFixed(2)}s`,
                        } as CSSProperties
                      }
                    />
                  ))}
                </span>
              ) : null}
              {letter}
            </span>
          );
        })}
      </span>
    ));

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label={shown}
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-goo-text-color": color,
        "--mxac-goo-text-background": background,
        "--mxac-goo-text-size": toNumber(size, 1, 0.5, 2),
        "--mxac-goo-text-speed": Math.max(0.05, speedValue),
      }}
    >
      <div
        ref={stageRef}
        className="mxac-goo-text mxac-follows-pointer"
        data-held={Boolean(paused)}
      >
        <svg className="mxac-goo-text-defs" aria-hidden="true">
          <filter
            ref={filterRef}
            id={filterId}
            x="-12%"
            y="-12%"
            width="124%"
            height="124%"
            colorInterpolationFilters="sRGB"
          >
            {/* Swell: blur, then pull the edge back to a sharp one further out. */}
            <feGaussianBlur
              in="SourceGraphic"
              stdDeviation={px(0.034)}
              data-em="stdDeviation:0.034"
              result="soft"
            />
            <feColorMatrix
              in="soft"
              type="matrix"
              values={`1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 ${(-7 + puff * 1.9).toFixed(2)}`}
              result="body"
            />
            {/* The blurred silhouette is the height map the light falls on. */}
            <feGaussianBlur
              in="body"
              stdDeviation={px(0.05)}
              data-em="stdDeviation:0.05"
              result="height"
            />
            <feDiffuseLighting
              in="height"
              surfaceScale={px(0.1)}
              data-em="surfaceScale:0.1"
              diffuseConstant="1.2"
              lightingColor="#ffffff"
              result="shade"
            >
              <feDistantLight azimuth="240" elevation="56" />
            </feDiffuseLighting>
            {/* Gel lets light through, so its dark side stays colourful instead of turning black. */}
            <feColorMatrix
              in="shade"
              type="matrix"
              values="0.5 0 0 0 0.54  0 0.7 0 0 0.34  0 0 0.56 0 0.48  0 0 0 1 0"
              result="tint"
            />
            <feBlend in="tint" in2="body" mode="multiply" result="lit" />
            <feComposite in="lit" in2="body" operator="in" result="gel" />
            <feSpecularLighting
              in="height"
              surfaceScale={px(0.1)}
              data-em="surfaceScale:0.1"
              specularConstant="1"
              specularExponent="7"
              lightingColor="#ffffff"
              result="back"
            >
              <feDistantLight azimuth="58" elevation="24" />
            </feSpecularLighting>
            {/* Light leaving the far side has taken on the colour of the candy. */}
            <feComposite
              in="back"
              in2="body"
              operator="arithmetic"
              k1="1.1"
              k2="0"
              k3="0"
              k4="0"
              result="rim"
            />
            <feBlend in="rim" in2="gel" mode="screen" result="glow" />
            <feSpecularLighting
              in="height"
              surfaceScale={px(0.13)}
              data-em="surfaceScale:0.13"
              specularConstant="2.1"
              specularExponent="48"
              lightingColor="#ffffff"
              result="shine"
            >
              <feDistantLight azimuth="235" elevation="50" />
            </feSpecularLighting>
            <feGaussianBlur
              in="shine"
              stdDeviation={px(0.012)}
              data-em="stdDeviation:0.012"
              result="smooth"
            />
            <feComposite in="smooth" in2="body" operator="in" result="gloss" />
            <feOffset in="body" dy={px(0.05)} data-em="dy:0.05" result="below" />
            <feGaussianBlur
              in="below"
              stdDeviation={px(0.045)}
              data-em="stdDeviation:0.045"
              result="cast"
            />
            <feComponentTransfer in="cast" result="shadow">
              <feFuncA type="linear" slope="0.4" />
            </feComponentTransfer>
            <feMerge>
              <feMergeNode in="shadow" />
              <feMergeNode in="glow" />
              <feMergeNode in="gloss" />
            </feMerge>
          </filter>
        </svg>
        <div
          ref={flatRef}
          className="mxac-goo-text-words"
          style={estimateFit(SLUG, shown, FIT) as CSSProperties}
        >
          {renderWords(false)}
        </div>
        <div ref={lensRef} className="mxac-goo-text-lens" style={{ transform: start.lens }}>
          <div ref={glassRef} className="mxac-goo-text-glass">
            <div className="mxac-goo-text-gel" style={{ filter: `url(#${filterId})` }}>
              <div ref={viewRef} className="mxac-goo-text-view" style={{ transform: start.view }}>
                <div
                  ref={gelRef}
                  className="mxac-goo-text-words"
                  style={estimateFit(SLUG, shown, FIT) as CSSProperties}
                >
                  {renderWords(true)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </EffectRoot>
  );
}
