"use client";

import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused, useVisibleLoop } from "../core/hooks";
import { Icon } from "../core/icons";
import { observeResize } from "../core/observe";
import { type ScrollProgressProps, useScrollProgress } from "../core/scroll";
import type { BaseProps } from "../core/types";
import { clamp, TAU, toNumber } from "../core/utils";
import { PREFIX, styles } from "./ScrollProgressRingStyles";

export interface ScrollProgressRingProps extends BaseProps, ScrollProgressProps {
  /** The article that scrolls. Every `h3` in it becomes a notch on the ring. @default a short text about tree rings */
  children?: ReactNode;
  /** A ring beside the text, or a bar along the top edge. @default "ring" */
  variant?: "ring" | "bar";
  /** Colour of the progress and the button. @default "#d8431a" */
  color?: string;
  /** Colour of the page; the text turns dark or light to match. @default "#f5eee0" */
  pageColor?: string;
  /**
   * Called with the position (0-1) whenever the box scrolls, and with 0 when the button is
   * pressed while `progress` is controlled.
   */
  onProgressChange?: (progress: number) => void;
}

const ARTICLE = (
  <>
    <h2>How a tree keeps time</h2>
    <p>
      A tree has no clock and no calendar. It still writes down every year it lives, in the only
      place it has: itself.
    </p>
    <h3>Light wood, dark wood</h3>
    <p>
      In spring a trunk grows fast, and the new wood is pale and wide. Towards autumn it slows down,
      and the cells come out small, dense and dark. One pale band and one dark line make a year.
    </p>
    <h3>Good years, thin years</h3>
    <p>
      Rain and a mild summer leave a broad ring. Drought, cold or a crowd of neighbours leave a
      narrow one. Lay two old trunks from the same hillside side by side and the patterns match,
      line for line.
    </p>
    <h3>Scars stay inside</h3>
    <p>
      Fire, frost and insects leave their marks too. The tree does not undo them. It grows around
      them and carries on, so each wound stays where it happened: in the ring of that year.
    </p>
    <h3>Reading without cutting</h3>
    <p>
      Nobody has to fell a tree to read it. A hollow drill, thin as a pencil, takes out a straw of
      wood, and on that straw the years lie in a row, from the bark to the heart.
    </p>
    <p>The next ring is already on its way, just beneath the bark.</p>
  </>
);

/** Year rings of the trunk behind the dial, from the inside out, on a 380-unit square. */
const RINGS = (() => {
  const rings: { d: string; width: number; strength: number }[] = [];
  let radius = 55;
  for (let i = 0; radius < 188; i += 1) {
    const points = Array.from({ length: 49 }, (_, step) => {
      const angle = (step / 48) * TAU;
      const swell =
        Math.sin(angle * 2 + 0.6) * 0.03 +
        Math.sin(angle * 3 - 1.1) * 0.022 +
        Math.sin(angle * 7 + i * 0.35) * 0.005;
      // The wobble grows outwards: next to the dial the rings are as round as it is.
      const r = radius * (1 + swell * ((radius - 50) / 90));
      return `${(190 + Math.cos(angle) * r).toFixed(1)} ${(190 + Math.sin(angle) * r).toFixed(1)}`;
    });
    rings.push({
      d: `M${points.join("L")}Z`,
      width: 0.5 + ((i * 5) % 7) * 0.16,
      strength: Math.min(1, (190 - radius) / 90),
    });
    radius += 3.4 + Math.abs(Math.sin(i * 1.7)) * 4.6;
  }
  return rings;
})();

/** The first rings are there before you start to read. */
const ringOpacity = (index: number, progress: number) =>
  (clamp(progress * (RINGS.length - 2) - index + 3, 0, 1) * RINGS[index]!.strength).toFixed(2);

/** How the demo reads: [time in ms, position]. It pauses like someone who really does. */
const READING = [
  [0, 0],
  [350, 0],
  [1700, 0.58],
  [3100, 0.6],
  [4400, 0.84],
  [5300, 0.85],
  [6500, 1],
  [9100, 1],
  [10300, 0],
  [11400, 0],
] as const;

function readingAt(time: number): number {
  const now = time % 11400;
  const next = READING.findIndex(([at]) => at > now);
  const [t0, from] = READING[Math.max(0, next - 1)]!;
  const [t1, to] = READING[next] ?? READING[0];
  const part = clamp((now - t0) / Math.max(1, t1 - t0), 0, 1);
  return from + (to - from) * part * part * (3 - 2 * part);
}

const DONE = 0.992;

/** The two digits roll like a mileage counter: the tens move while the ones go from 9 to 0. */
function digitStyles(progress: number, speed = 0): [tens: CSSProperties, ones: CSSProperties] {
  const exact = Math.min(99, progress * 100);
  const whole = Math.round(exact);
  // Each number stands still for most of its turn and then rolls over quickly, so it can be read
  // at any moment. At rest the digits settle on a whole number.
  const off = exact - whole;
  const roller = Math.sign(off) * Math.max(0, Math.abs(off) - 0.32) * (0.5 / 0.18);
  const value = whole + roller * clamp(Math.abs(speed) * 9, 0, 1);
  const ones = value % 10;
  const tens = Math.floor(value / 10) + Math.max(0, ones - 9);
  const roll = (digit: number) => `translate3d(0, ${(-digit).toFixed(3)}em, 0)`;
  return [
    { transform: roll(tens), opacity: (0.22 + 0.78 * clamp(tens, 0, 1)).toFixed(2) },
    { transform: roll(ones) },
  ];
}

interface Chapter {
  name: string;
  /** Position at which its heading is being read. */
  at: number;
}

/** An article with a ring that fills as you read, counts the percent and ends as a way back up. */
export function ScrollProgressRing({
  children,
  variant = "ring",
  color = "#d8431a",
  pageColor = "#f5eee0",
  progress,
  onProgressChange,
  autoPlay = true,
  paused,
  respectReducedMotion,
  ...rest
}: ScrollProgressRingProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const layerRef = useRef<HTMLDivElement>(null);
  const articleRef = useRef<HTMLElement>(null);
  const tensRef = useRef<HTMLSpanElement>(null);
  const onesRef = useRef<HTMLSpanElement>(null);
  const trunkRef = useRef<SVGSVGElement>(null);
  const meterRef = useRef<HTMLDivElement>(null);
  const dialRef = useRef<HTMLButtonElement>(null);
  const bar = variant === "bar";
  /** On the bar the button travels along with the tip. */
  const dialStyle = (at: number): CSSProperties => ({
    transform: bar
      ? `translate3d(calc(0.5em + ${at.toFixed(4)} * (100cqw - 4.5em)), 0, 0)`
      : "none",
  });

  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [reading, setReading] = useState(-1);
  const [done, setDone] = useState(false);
  const [used, setUsed] = useState(false);
  /** The whole article fits the box: there is no progress to show. */
  const [fits, setFits] = useState(false);
  /** Time and position of the demo, and the distance the article scrolls. Reading that per frame is slow. */
  const demo = useRef({ time: 0, top: 0, way: 0 });

  const { driven, goTo, redraw, scrollerProps } = useScrollProgress({
    progress,
    onProgressChange,
    autoPlay: false,
    stopped,
    glideMs: 1000,
    draw: (at, speed) => {
      for (const node of layerRef.current?.querySelectorAll<HTMLElement>("[data-at]") ?? []) {
        node.style.setProperty(`--${PREFIX}-at`, at.toFixed(4));
      }
      if (dialRef.current) Object.assign(dialRef.current.style, dialStyle(at));
      const [tens, ones] = digitStyles(at, speed);
      if (tensRef.current) Object.assign(tensRef.current.style, tens);
      if (onesRef.current) Object.assign(onesRef.current.style, ones);
      meterRef.current?.setAttribute("aria-valuenow", String(Math.round(at * 100)));
      [...(trunkRef.current?.children ?? [])].forEach((ring, index) => {
        const shown = ringOpacity(index, at);
        if (ring.getAttribute("opacity") !== shown) ring.setAttribute("opacity", shown);
      });
      const scroller = scrollerProps.ref.current;
      if (driven && scroller) {
        scroller.scrollTop = at * (scroller.scrollHeight - scroller.clientHeight);
      }
      // React skips the render while these stay the same.
      setDone(at > DONE);
      setReading(chapters.filter((chapter) => at >= chapter.at).length - 1);
      return undefined;
    },
  });
  const first = useRef(driven ? toNumber(progress, 0, 0, 1) : 0).current;

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new article has new headings
  useEffect(() => {
    const article = articleRef.current;
    const scroller = scrollerProps.ref.current;
    if (!article || !scroller) return undefined;
    return observeResize(article, () => {
      const room = scroller.scrollHeight - scroller.clientHeight;
      const way = Math.max(1, room);
      demo.current.way = way;
      setFits(room < 2);
      const found = Array.from(article.querySelectorAll<HTMLElement>("h3"), (heading) => ({
        name: heading.textContent ?? "",
        at: clamp((heading.offsetTop - scroller.clientHeight * 0.45) / way, 0, 1),
      }));
      setChapters(found);
    });
  }, [children]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: the notches or the button have moved
  useLayoutEffect(redraw, [chapters, bar, redraw]);

  const playing = autoPlay && !driven && !used && !stopped;
  useVisibleLoop(
    layerRef,
    () => {
      const state = demo.current;
      state.time += 1000 / 60;
      const top = Math.round(readingAt(state.time) * state.way);
      if (top === state.top) return;
      state.top = top;
      scrollerProps.ref.current?.scrollTo({ top, behavior: "instant" });
    },
    { moving: playing },
  );

  const take = () => setUsed(true);
  const back = () => {
    take();
    if (driven) onProgressChange?.(0);
    else goTo(0);
  };

  const position = {
    "data-at": "",
    style: { [`--${PREFIX}-at`]: first.toFixed(4) } as CSSProperties,
  };
  const digits = digitStyles(first);
  const chapter = done ? "Back to the top" : chapters[reading]?.name;

  return (
    <EffectRoot
      {...rest}
      defaultHeight={440}
      label="Article with reading progress"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{ [`--${PREFIX}-color`]: color, [`--${PREFIX}-page`]: pageColor }}
    >
      <section
        {...scrollerProps}
        className={PREFIX}
        data-variant={bar ? "bar" : "ring"}
        data-fits={(fits && !driven) || undefined}
        aria-label="Article"
        onWheel={take}
        onPointerDown={take}
        onKeyDown={take}
      >
        <div className={`${PREFIX}-back`}>
          <div className={`${PREFIX}-wood`}>
            <svg
              className={`${PREFIX}-trunk`}
              ref={trunkRef}
              viewBox="0 0 380 380"
              aria-hidden="true"
            >
              {RINGS.map(({ d, width }, index) => (
                <path key={d} d={d} strokeWidth={width} opacity={ringOpacity(index, first)} />
              ))}
            </svg>
          </div>
        </div>
        <div className={`${PREFIX}-layer`} ref={layerRef}>
          <div className={`${PREFIX}-veil`} />
          <div className={`${PREFIX}-track`} {...position} aria-hidden="true">
            {chapters.map(({ at }, index) => (
              <i key={index} style={{ left: `${(at * 100).toFixed(2)}%` }} />
            ))}
          </div>
          <div
            ref={meterRef}
            role="progressbar"
            aria-label="Read so far"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(first * 100)}
          />
          <button
            type="button"
            className={`${PREFIX}-dial`}
            aria-label="Back to the top"
            ref={dialRef}
            data-done={done || undefined}
            style={dialStyle(first)}
            onClick={back}
          >
            <span className={`${PREFIX}-wave`} />
            <span className={`${PREFIX}-disc`} />
            <span className={`${PREFIX}-arc`} {...position} />
            {chapters.map(({ at }, index) => (
              <span
                key={index}
                className={`${PREFIX}-notch`}
                style={{ transform: `rotate(${at.toFixed(4)}turn)` }}
              />
            ))}
            <span className={`${PREFIX}-tip`} data-start="" />
            <span className={`${PREFIX}-tip`} {...position} />
            <span className={`${PREFIX}-flood`} />
            <span className={`${PREFIX}-face`}>
              <span className={`${PREFIX}-count`}>
                <span className={`${PREFIX}-digits`}>
                  {[tensRef, onesRef].map((ref, place) => (
                    <span
                      key={place}
                      ref={ref}
                      className={`${PREFIX}-column`}
                      style={digits[place]}
                    >
                      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((digit, index) => (
                        <span key={index}>{digit}</span>
                      ))}
                    </span>
                  ))}
                </span>
                <span className={`${PREFIX}-unit`}>%</span>
              </span>
              <span className={`${PREFIX}-up`}>
                <Icon name="arrowUp" strokeWidth={2.4} />
              </span>
            </span>
          </button>
          <div className={`${PREFIX}-chapter`} aria-hidden="true">
            {chapter ? <span key={chapter}>{chapter}</span> : null}
          </div>
          <div className={`${PREFIX}-focus`} />
        </div>
        <article className={`${PREFIX}-article`} ref={articleRef}>
          {children ?? ARTICLE}
        </article>
      </section>
    </EffectRoot>
  );
}
