"use client";

import { type CSSProperties, useId, useLayoutEffect, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import { type ScrollProgressProps, smooth, useScrollProgress } from "../core/scroll";
import type { BaseProps } from "../core/types";
import { toNumber } from "../core/utils";
import { forestPicture } from "./ScrollMaskTextScene";

export interface ScrollMaskTextProps extends BaseProps, ScrollProgressProps {
  /** The word that acts as a window. One short word works best. @default "Forest" */
  text?: string;
  /** Picture behind the page, as a URL or data URI. @default a drawn pine forest */
  image?: string;
  /** Line that appears under the word once the picture is open. Pass `""` for none. */
  caption?: string;
  /** Colour of the page that covers the picture. @default "#f7f6f1" */
  pageColor?: string;
  /** Colour the word turns where the picture is open. @default "#ffffff" */
  textColor?: string;
  /** How much the word grows on the way, from 0 (not at all) to 1 (to double size). @default 0.5 */
  growth?: number;
}

const PREFIX = "mxac-scroll-mask-text";

const styles = {
  id: "scroll-mask-text",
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
  background: var(--${PREFIX}-page);
  color: #16241f;
  font: 400 clamp(11px, min(2.3cqw, 4.6cqh), 22px)/1.45 "Segoe UI", ui-sans-serif, system-ui, -apple-system, "Helvetica Neue", sans-serif;
  scrollbar-width: none;
}
/* Small print on the page: dark on light pages, light on dark ones. */
@supports (color: oklch(from red l c h)) {
  .mxac-root .${PREFIX} {
    color: oklch(from var(--${PREFIX}-page) clamp(0.27, (0.66 - l) * 1000, 0.95) 0.025 h);
  }
}
.mxac-root .${PREFIX}::-webkit-scrollbar { display: none; }
.mxac-root .${PREFIX}[data-driven] { overflow: hidden; }
.mxac-root .${PREFIX}-track { height: 300cqh; }
.mxac-root .${PREFIX}[data-driven] .${PREFIX}-track { height: 100cqh; }
.mxac-root .${PREFIX}-stage {
  --${PREFIX}-size: min(calc(88cqw / var(--${PREFIX}-em)), calc(78cqh - var(--${PREFIX}-drop) * 90cqh));
  position: sticky;
  top: 0;
  height: 100cqh;
  overflow: hidden;
  -webkit-user-select: none;
  user-select: none;
}
.mxac-root .${PREFIX}::after {
  content: "";
  position: sticky;
  bottom: 0;
  display: block;
  height: 100cqh;
  margin-top: -100cqh;
  pointer-events: none;
}
.mxac-root .${PREFIX}:focus-visible::after { box-shadow: inset 0 0 0 3px #1d7cf2, inset 0 0 0 5px #fff; }

.mxac-root .${PREFIX}-scene,
.mxac-root .${PREFIX}-scene > div {
  position: absolute;
  inset: 0;
}
.mxac-root .${PREFIX}-scene { overflow: hidden; }
.mxac-root .${PREFIX}-scene img {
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
  will-change: transform;
}
/* Keeps pale skies readable, in the letters at first and behind them in the end. */
.mxac-root .${PREFIX}-scene > .${PREFIX}-grade {
  background:
    linear-gradient(transparent 20%, rgb(4 26 24 / 0.2) 50%, rgb(4 26 24 / 0.26) 70%, transparent);
}
.mxac-root .${PREFIX}-scene > .${PREFIX}-mist {
  inset: 34% -40% 8%;
  background:
    radial-gradient(38% 42% at 26% 52%, rgb(255 232 200 / 0.16), transparent),
    radial-gradient(30% 34% at 72% 40%, rgb(255 232 200 / 0.13), transparent);
  animation: ${PREFIX}-drift 22s ease-in-out -6s infinite alternate;
}
.mxac-root .${PREFIX}-scene > .${PREFIX}-mist + .${PREFIX}-mist {
  inset: 56% -40% -14%;
  opacity: 0.8;
  animation-duration: 31s;
  animation-direction: alternate-reverse;
}

.mxac-root .${PREFIX}-art {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  overflow: hidden;
}
.mxac-root .${PREFIX}-art text {
  font-family: "Segoe UI", ui-sans-serif, system-ui, -apple-system, "Helvetica Neue", "Arial Black", sans-serif;
  /* As wide as the box allows once the word has grown to its full size. */
  font-size: var(--${PREFIX}-size);
  font-weight: 900;
  letter-spacing: -0.035em;
  text-anchor: middle;
  /* Scales the outlines; without it every step of the growth lays the word out again. */
  text-rendering: geometricPrecision;
  transform-box: view-box;
  transform-origin: 50% 50%;
}
.mxac-root .${PREFIX}-edge {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5px;
  opacity: 0.35;
}

.mxac-root .${PREFIX}-cue {
  position: absolute;
  right: 0;
  bottom: max(1.1em, 5cqh);
  left: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.8em;
  font-size: max(11px, 0.82em);
  letter-spacing: 0.02em;
}
.mxac-root .${PREFIX}-cue i {
  position: relative;
  width: 1px;
  height: 2.4em;
  overflow: hidden;
  background: color-mix(in srgb, currentColor 22%, transparent);
}
.mxac-root .${PREFIX}-cue i::after {
  content: "";
  position: absolute;
  inset: 0;
  background: currentColor;
  animation: ${PREFIX}-cue 2.2s cubic-bezier(0.65, 0, 0.2, 1) -1.1s infinite;
}
.mxac-root .${PREFIX}-caption {
  position: absolute;
  top: calc(50cqh + var(--${PREFIX}-size) * (0.36 + var(--${PREFIX}-drop)) + 0.9em - var(--${PREFIX}-drop) * 2em);
  right: 7cqw;
  left: 7cqw;
  color: var(--${PREFIX}-ink);
  text-align: center;
  text-wrap: balance;
  text-shadow: 0 1px 0.7em rgb(3 18 14 / 0.75);
}
@keyframes ${PREFIX}-drift {
  from { transform: translate3d(-9%, 0, 0); }
  to { transform: translate3d(9%, -3%, 0); }
}
@keyframes ${PREFIX}-cue {
  0% { transform: translateY(-101%); }
  55%, 70% { transform: none; }
  100% { transform: translateY(101%); }
}
`,
};

/** How far letters hang below the baseline, in em; the caption has to clear them. */
const dropOf = (text: string) => (/[gjpqyçşğQÇŞ,;]/.test(text) ? 0.22 : 0);

/** Rough width of a heavy word in em, until the browser has measured the real one. */
const guessWidth = (text: string) => Math.max(0.6, text.length * 0.6);

const sceneStyle = (progress: number): CSSProperties => ({
  transform: `scale(${(1.3 - 0.28 * progress).toFixed(4)})`,
});

function wordStyle(progress: number, growth: number): CSSProperties {
  const from = 1 / (1 + growth);
  return { transform: `scale(${(from + (1 - from) * smooth(progress, 0, 0.95)).toFixed(4)})` };
}

const cueStyle = (progress: number): CSSProperties => ({
  opacity: Math.max(0, 1 - progress * 9).toFixed(3),
});

/** Centre of the opening, in shares of the box: just outside the left edge. */
const CENTER = { x: -0.1, y: 0.62 };

/**
 * Radius that reaches the far corner, in SVG's percent of the box diagonal. An upright box
 * needs less, and without this the edge would be past the word early in the scroll.
 */
function fullRadius(width: number, height: number): number {
  const corner = Math.hypot((1 - CENTER.x) * width, CENTER.y * height);
  return (102 * corner) / Math.max(1, Math.hypot(width, height) / Math.SQRT2);
}
/** Good for any box; used until the box has been measured. */
const FULL = 160;
const opening = (progress: number, full: number) => full * smooth(progress, 0.02, 0.92) ** 0.8;
const radius = (progress: number, full: number) => `${opening(progress, full).toFixed(2)}%`;
const edgeRadius = (progress: number, full: number) =>
  `${(opening(progress, full) + 7 * smooth(progress, 0.02, 0.3)).toFixed(2)}%`;

function captionStyle(progress: number): CSSProperties {
  const shown = smooth(progress, 0.8, 0.97);
  return {
    opacity: shown.toFixed(3),
    transform: `translateY(${((1 - shown) * 1.2).toFixed(3)}em)`,
  };
}

/** A huge word is a window onto a landscape; scrolling makes it grow while a circle opens the page to the full picture. */
export function ScrollMaskText({
  text = "Forest",
  image,
  caption = "Pine, mist and the first light of the day.",
  pageColor = "#f7f6f1",
  textColor = "#ffffff",
  growth = 0.5,
  progress,
  onProgressChange,
  autoPlay,
  paused,
  respectReducedMotion,
  ...rest
}: ScrollMaskTextProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const grow = toNumber(growth, 0.5, 0, 1);
  const id = useId().replace(/[^\w-]/g, "");
  const stageRef = useRef<HTMLDivElement>(null);

  const draw = (at: number) => {
    const { clientWidth = 0, clientHeight = 0 } = stageRef.current ?? {};
    const full = fullRadius(clientWidth, clientHeight);
    const apply = (name: string, style: CSSProperties) => {
      for (const node of stageRef.current?.querySelectorAll<HTMLElement | SVGElement>(
        `.${PREFIX}-${name}`,
      ) ?? []) {
        Object.assign(node.style, style);
      }
    };
    apply("picture", sceneStyle(at));
    apply("word", wordStyle(at, grow));
    apply("cue", cueStyle(at));
    apply("caption", captionStyle(at));
    for (const circle of stageRef.current?.querySelectorAll("circle") ?? []) {
      const edge = circle.classList.contains(`${PREFIX}-edge`);
      circle.setAttribute("r", edge ? edgeRadius(at, full) : radius(at, full));
    }
    return undefined;
  };

  const { driven, redraw, scrollerProps } = useScrollProgress({
    progress,
    onProgressChange,
    autoPlay,
    stopped,
    glideMs: 5200,
    draw,
  });
  const first = useRef(driven ? toNumber(progress, 0, 0, 1) : 0).current;

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new growth moves the current position
  useLayoutEffect(redraw, [grow, redraw]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: only the word itself changes its width
  useLayoutEffect(() => {
    const word = stageRef.current?.querySelector<SVGTextElement>(`.${PREFIX}-word`);
    const size = word ? Number.parseFloat(getComputedStyle(word).fontSize) : 0;
    const width = word?.getComputedTextLength() ?? 0;
    if (size > 0 && width > 0) {
      stageRef.current?.style.setProperty(`--${PREFIX}-em`, (width / size).toFixed(4));
    }
  }, [text]);

  const word = {
    x: "50%",
    y: "50%",
    dy: "0.355em",
    className: `${PREFIX}-word`,
    style: wordStyle(first, grow),
  };
  const circle = { cx: `${CENTER.x * 100}%`, cy: `${CENTER.y * 100}%` };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={440}
      label={text}
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{ [`--${PREFIX}-page`]: pageColor, [`--${PREFIX}-ink`]: textColor }}
    >
      <section
        className={PREFIX}
        aria-label={driven ? undefined : `${text}: scroll to open the picture`}
        {...scrollerProps}
      >
        <div className={`${PREFIX}-track`}>
          <div
            className={`${PREFIX}-stage`}
            ref={stageRef}
            style={
              {
                [`--${PREFIX}-em`]: guessWidth(text),
                [`--${PREFIX}-drop`]: dropOf(text),
              } as CSSProperties
            }
          >
            <div className={`${PREFIX}-scene`} aria-hidden="true">
              <img
                className={`${PREFIX}-picture`}
                style={sceneStyle(first)}
                src={image ?? forestPicture()}
                alt=""
                draggable={false}
                decoding="async"
              />
              <div className={`${PREFIX}-mist`} />
              <div className={`${PREFIX}-mist`} />
              <div className={`${PREFIX}-grade`} />
            </div>

            <svg className={`${PREFIX}-art`} aria-hidden="true">
              <defs>
                <mask id={`${id}-page`}>
                  <rect width="100%" height="100%" fill="#fff" />
                  <text {...word} fill="#000">
                    {text}
                  </text>
                  <circle {...circle} r={radius(first, FULL)} fill="#000" />
                </mask>
                <clipPath id={`${id}-open`}>
                  <circle {...circle} r={radius(first, FULL)} />
                </clipPath>
              </defs>
              <g mask={`url(#${id}-page)`}>
                <rect width="100%" height="100%" fill={pageColor} />
                <circle {...circle} r={edgeRadius(first, FULL)} className={`${PREFIX}-edge`} />
              </g>
              <g clipPath={`url(#${id}-open)`}>
                <text {...word} fill={textColor}>
                  {text}
                </text>
              </g>
            </svg>

            {driven ? null : (
              <div className={`${PREFIX}-cue`} style={cueStyle(first)} aria-hidden="true">
                <span>Scroll</span>
                <i />
              </div>
            )}
            {caption ? (
              <div className={`${PREFIX}-caption`} style={captionStyle(first)}>
                {caption}
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </EffectRoot>
  );
}
