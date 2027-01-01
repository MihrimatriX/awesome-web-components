"use client";

import { type CSSProperties, useId, useLayoutEffect, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import { type ScrollProgressProps, useScrollProgress } from "../core/scroll";
import type { BaseProps } from "../core/types";
import { toNumber } from "../core/utils";
import {
  clothPath,
  edgeAt,
  rest,
  restingSheets,
  SECTION,
  type Sheet,
  seamPath,
  swing,
} from "./ScrollCurveCloth";

export interface ScrollCurveSection {
  title: string;
  text?: string;
  color: string;
  /** Defaults to a dark or light tint of `color`, whichever reads better. */
  textColor?: string;
}

export interface ScrollCurveProps extends BaseProps, ScrollProgressProps {
  /** The coloured pages, top to bottom: `title`, `color` and optional `text`, `textColor`. */
  sections?: ScrollCurveSection[];
  /** How deep the edges hang, as a share of the box height (0 to 0.3). @default 0.2 */
  depth?: number;
  /** How long the cloth swings after you stop, from 0 (not at all) to 1. @default 0.7 */
  bounce?: number;
}

const DEFAULT_SECTIONS: ScrollCurveSection[] = [
  {
    title: "Pull",
    text: "The cloth follows a moment late.",
    color: "#ff5a3c",
    textColor: "#fff3e6",
  },
  { title: "Stretch", text: "The faster you go, the deeper it hangs.", color: "#ffc23d" },
  {
    title: "Let go",
    text: "Stop, and it swings past its mark first.",
    color: "#0f9d8f",
    textColor: "#e9fff4",
  },
  { title: "Settle", text: "Until only a quiet, straight edge is left.", color: "#2d2a8f" },
];

const PREFIX = "mxac-scroll-curve";

const styles = {
  id: "scroll-curve",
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
  overscroll-behavior-y: auto;
  font: 400 clamp(11px, min(2.5cqw, 4.3cqh), 26px)/1.4 "Segoe UI", ui-sans-serif, system-ui, -apple-system, "Helvetica Neue", sans-serif;
  scrollbar-width: none;
}
.mxac-root .${PREFIX}::-webkit-scrollbar { display: none; }
.mxac-root .${PREFIX}[data-driven] { overflow: hidden; }
.mxac-root .${PREFIX}-track { height: calc(100% + var(--${PREFIX}-length) * 100%); }
.mxac-root .${PREFIX}[data-driven] .${PREFIX}-track { height: 100%; }
.mxac-root .${PREFIX}[data-driven] .${PREFIX}-stage { height: 100% !important; }
.mxac-root .${PREFIX}-stage {
  position: sticky;
  top: 0;
  height: calc(100% / (1 + var(--${PREFIX}-length)));
  overflow: hidden;
  -webkit-user-select: none;
  user-select: none;
}
.mxac-root .${PREFIX}:focus-visible .${PREFIX}-stage::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  box-shadow: inset 0 0 0 3px #1b1b1f, inset 0 0 0 6px #fff;
}
.mxac-root .${PREFIX}-page { position: absolute; inset: 0; color: #1d1712; }
@supports (color: oklch(from red l c h)) {
  .mxac-root .${PREFIX}-page {
    color: oklch(from var(--${PREFIX}-color) clamp(0.25, (0.64 - l) * 1000, 0.97) min(c, 0.06) h);
  }
}
.mxac-root .${PREFIX}-cloth {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  overflow: hidden;
}
.mxac-root .${PREFIX}-seam {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6px;
  stroke-dasharray: 8px 6px;
  stroke-linecap: round;
  opacity: 0.55;
  vector-effect: non-scaling-stroke;
}
.mxac-root .${PREFIX}-copy {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: ${SECTION * 100}cqh;
  /* Above the middle: the edge hangs into the space below. */
  padding-bottom: 7cqh;
  text-align: center;
  will-change: transform;
}
.mxac-root .${PREFIX}-page:last-child .${PREFIX}-copy { height: 100cqh; }
.mxac-root .${PREFIX}-title {
  position: relative;
  display: block;
  width: 100%;
  font-size: min(calc(150cqw / var(--${PREFIX}-chars)), 36cqh, 260px);
  font-weight: 800;
  line-height: 1.14;
  letter-spacing: -0.045em;
  white-space: pre;
}
.mxac-root .${PREFIX}-letter { display: inline-block; letter-spacing: -0.045em; will-change: transform; }
.mxac-root .${PREFIX}-name {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
.mxac-root .${PREFIX}-text {
  display: block;
  max-width: 74cqw;
  margin-top: 0.45em;
  font-weight: 500;
  text-wrap: balance;
}
`,
};

/** The title is printed on the cloth, so it bends with about half of the edge's sag. */
const PRINT = 0.56;
/** The line below sits closer to the edge and goes along further. */
const TEXT_PRINT = 0.74;

/** Coloured pages with an edge of cloth: it hangs in a deep curve, stretches with the speed and springs straight. */
export function ScrollCurve({
  sections = DEFAULT_SECTIONS,
  depth = 0.2,
  bounce = 0.7,
  progress,
  onProgressChange,
  autoPlay,
  paused,
  respectReducedMotion,
  ...native
}: ScrollCurveProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const id = useId().replace(/[^\w-]/g, "");
  const hang = toNumber(depth, 0.2, 0, 0.3);
  const spring = toNumber(bounce, 0.7, 0, 1);
  const last = Math.max(0, sections.length - 1);
  /** Way to scroll, in box heights. */
  const length = last * SECTION;

  const stageRef = useRef<HTMLDivElement>(null);
  const cloths = useRef<Sheet[][]>([]);
  /** Centres of the title's letters as shares of the box width, per section. */
  const letters = useRef<{ width: number; centres: number[][] }>({ width: 0, centres: [] });

  const pages = () => [...(stageRef.current?.children ?? [])] as HTMLElement[];
  const lettersOf = (page: HTMLElement) => page.querySelectorAll<HTMLElement>(`.${PREFIX}-letter`);

  const measure = () => {
    const width = stageRef.current?.clientWidth ?? 0;
    letters.current = {
      width,
      centres: pages().map((page) =>
        Array.from(
          lettersOf(page),
          (letter) => (letter.offsetLeft + letter.offsetWidth / 2) / Math.max(1, width),
        ),
      ),
    };
  };

  const draw = (at: number, speed: number, deltaMs: number) => {
    const stage = stageRef.current;
    if (!stage) return false;
    if (stage.clientWidth !== letters.current.width) measure();
    const { clientWidth, clientHeight } = stage;
    let busy = false;

    pages().forEach((page, index) => {
      // Later pages lie underneath, so they come first in the markup.
      const i = last - index;
      const edge = (i + 1) * SECTION - at * length;
      const top = edge - SECTION;
      cloths.current[i] ??= restingSheets(edge, hang);
      const sheets = cloths.current[i];
      if (stopped || deltaMs === 0) rest(sheets, edge, hang);
      else if (swing(sheets, edge, speed * length, { depth: hang, bounce: spring, deltaMs }))
        busy = true;

      // The cloth of the page before may be pulled up and show more of this one.
      const shown = top < 1.5 && (i === last || edge > -0.55);
      page.style.visibility = shown ? "visible" : "hidden";
      if (!shown) return;
      const hanging = i === last ? 0 : sheets[0]!.at;
      if (i < last) {
        const [far, middle, near, seam] = page.querySelectorAll("path");
        [near, middle, far].forEach((path, layer) => {
          path?.setAttribute("d", clothPath(i, edge, sheets[layer]!, layer));
        });
        seam?.setAttribute("d", seamPath(i, edge, sheets[0]!));
      }
      const copy = page.lastElementChild as HTMLElement;
      copy.style.transform = `translate3d(0, ${(top * clientHeight).toFixed(1)}px, 0)`;
      const centres = letters.current.centres[index] ?? [];
      lettersOf(page).forEach((letter, order) => {
        const { y, slope } = edgeAt(i, centres[order] ?? 0.5, hanging * PRINT);
        const turn = Math.atan((slope * clientHeight) / Math.max(1, clientWidth));
        letter.style.transform = `translateY(${(y * clientHeight).toFixed(2)}px) rotate(${turn.toFixed(4)}rad)`;
      });
      const text = copy.querySelector<HTMLElement>(`.${PREFIX}-text`);
      if (text) {
        text.style.transform = `translateY(${(edgeAt(i, 0.5, hanging * TEXT_PRINT).y * clientHeight).toFixed(2)}px)`;
      }
    });
    return busy;
  };

  const { driven, redraw, scrollerProps } = useScrollProgress({
    progress,
    onProgressChange,
    autoPlay,
    stopped,
    glideMs: 2400 + last * 1500,
    draw,
  });
  const first = useRef(driven ? toNumber(progress, 0, 0, 1) : 0).current;

  // By content: a parent that writes the list inline passes a new one on every render.
  const titles = sections.map(({ title }) => title).join("\n");
  // biome-ignore lint/correctness/useExhaustiveDependencies: new titles have new letters
  useLayoutEffect(() => {
    cloths.current.length = 0;
    letters.current.width = 0;
    redraw();
  }, [titles, hang, stopped, redraw]);

  return (
    <EffectRoot
      {...native}
      defaultHeight={440}
      label="Coloured pages with a cloth edge"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
    >
      <section
        className={PREFIX}
        aria-label={driven ? undefined : "Scroll through the pages"}
        {...scrollerProps}
      >
        <div
          className={`${PREFIX}-track`}
          style={{ [`--${PREFIX}-length`]: length } as CSSProperties}
        >
          <div
            className={`${PREFIX}-stage`}
            ref={stageRef}
            style={{ background: sections[last]?.color }}
          >
            {sections.map((_, index) => {
              const i = last - index;
              const section = sections[i]!;
              const edge = (i + 1) * SECTION - first * length;
              const sheets = restingSheets(edge, hang);
              return (
                <div
                  key={i}
                  className={`${PREFIX}-page`}
                  style={
                    {
                      [`--${PREFIX}-color`]: section.color,
                      color: section.textColor,
                    } as CSSProperties
                  }
                >
                  {i < last ? (
                    <svg
                      className={`${PREFIX}-cloth`}
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <defs>
                        <linearGradient id={`${id}-${i}`} x2="0" y2="1">
                          <stop offset="0.45" stopColor={section.color} />
                          <stop
                            offset="1"
                            style={{
                              stopColor: `color-mix(in oklab, ${section.color} 91%, #2a0f2e)`,
                            }}
                          />
                        </linearGradient>
                      </defs>
                      {[2, 1, 0].map((layer) => (
                        <path
                          key={layer}
                          d={clothPath(i, edge, sheets[layer]!, layer)}
                          fill={layer ? section.color : `url(#${id}-${i})`}
                          fillOpacity={[1, 0.5, 0.28][layer]}
                        />
                      ))}
                      <path className={`${PREFIX}-seam`} d={seamPath(i, edge, sheets[0]!)} />
                    </svg>
                  ) : null}
                  <div
                    className={`${PREFIX}-copy`}
                    style={{
                      transform: `translate3d(0, ${((edge - SECTION) * 100).toFixed(2)}cqh, 0)`,
                    }}
                  >
                    <span
                      className={`${PREFIX}-title`}
                      style={
                        {
                          [`--${PREFIX}-chars`]: Math.max(5, section.title.length),
                        } as CSSProperties
                      }
                    >
                      <span className={`${PREFIX}-name`}>{section.title}</span>
                      {[...section.title].map((letter, order) => (
                        <span key={order} className={`${PREFIX}-letter`} aria-hidden="true">
                          {letter}
                        </span>
                      ))}
                    </span>
                    {section.text ? <span className={`${PREFIX}-text`}>{section.text}</span> : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </EffectRoot>
  );
}
