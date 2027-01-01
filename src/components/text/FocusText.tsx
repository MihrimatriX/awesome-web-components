"use client";

import { type CSSProperties, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { estimateFit, type FitBox, splitWords, useFitText } from "../core/fitText";
import { useMotionPaused } from "../core/hooks";
import type { BaseProps, SpeedProps } from "../core/types";
import { clamp, seededRandom, toNumber } from "../core/utils";
import { type LensState, useLens } from "./FocusTextLens";

export interface FocusTextProps extends BaseProps, SpeedProps {
  /** The headline. Best with one to three words. @default "Find focus" */
  text?: string;
  /** Colour of the letters and the ring. @default "#ffffff" */
  color?: string;
  /** Colour the marks on the ring take once the lens stands still. @default "#ffd166" */
  accent?: string;
  /** Any CSS background. @default a violet to amber evening sky */
  background?: string;
  /** Colours of the city lights behind the words. An empty list leaves them out. */
  lights?: string[];
  /** Size of the lens (0.5–2). @default 1 */
  size?: number;
  /** Enlargement inside the lens (1–1.6). @default 1.14 */
  zoom?: number;
  /** How far out of focus everything else is (0.2–2). @default 1 */
  blur?: number;
}

const SLUG = "focus-text";
const DUSK = "linear-gradient(168deg, #1a1440 8%, #4a2466 46%, #a8446b 76%, #ee8a5c 100%)";
const DEFAULT_LIGHTS = ["#ffc46b", "#ff8d6b", "#ffe7b8", "#7fd8ff", "#ff6fa5"];
const FIT: FitBox = { wide: 84, tall: 76, largest: 56 };
const TICKS = 48;

interface Light {
  x: number;
  y: number;
  /** Radius of the blurred disc, in cqmin. */
  disc: number;
  /** Radius of the sharp point, in cqmin. */
  point: number;
  color: number;
  glow: number;
  twinkle: boolean;
}

/** Two rows of street lamps near the horizon and a loose scatter above them. */
const LIGHTS: readonly Light[] = (() => {
  const random = seededRandom(41);
  return Array.from({ length: 34 }, (_, index): Light => {
    const low = index < 21;
    const near = random();
    return {
      x: ((index * 0.618034) % 1) * 104 - 2,
      y: low ? 70 + near * 26 : 6 + random() * 58,
      disc: (low ? 3.6 : 2.4) + near * 5.2,
      point: 0.28 + near * 0.5,
      color: Math.floor(random() * 97),
      glow: 0.16 + random() * 0.34,
      twinkle: index % 5 === 0,
    };
  });
})();

const styles = {
  id: SLUG,
  css: `
.mxac-root .mxac-focus-text {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #1a1440;
  color: var(--mxac-focus-text-color);
  cursor: none;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-focus-text[data-held="true"] {
  cursor: auto;
}
/* Blurred instead of the scene inside it, which is far larger than the lens. */
.mxac-root .mxac-focus-text-hunt {
  position: absolute;
  inset: 0;
}
.mxac-root .mxac-focus-text-scene {
  position: absolute;
  top: 0;
  left: 0;
  width: calc(100cqw * var(--mxac-focus-text-scale));
  height: calc(100cqh * var(--mxac-focus-text-scale));
  background: var(--mxac-focus-text-background);
}
.mxac-root .mxac-focus-text-wide {
  --mxac-focus-text-scale: 1;
}
.mxac-root .mxac-focus-text-near {
  --mxac-focus-text-scale: var(--mxac-focus-text-zoom);
}
.mxac-root .mxac-focus-text-words {
  position: absolute;
  inset: 0;
  display: flex;
  flex-wrap: wrap;
  align-content: center;
  align-items: center;
  justify-content: center;
  gap: 0 0.3em;
  padding: 0 3%;
  font-family: "Segoe UI", "Helvetica Neue", Roboto, Arial, system-ui, sans-serif;
  font-size: calc(var(--mxac-focus-text-fit) * var(--mxac-focus-text-scale));
  font-weight: 800;
  line-height: 1;
  white-space: nowrap;
}
.mxac-root .mxac-focus-text-word {
  /* Must not shrink: the font size is worked out from its width. */
  flex: none;
  display: inline-block;
  letter-spacing: -0.035em;
  /* The tracking after the last letter would push the word off centre. */
  margin-right: -0.035em;
}
.mxac-root .mxac-focus-text-wide .mxac-focus-text-words {
  filter: blur(calc(0.062em * var(--mxac-focus-text-blur)));
  opacity: 0.94;
}
.mxac-root .mxac-focus-text-light {
  position: absolute;
  border-radius: 50%;
}
.mxac-root .mxac-focus-text-disc {
  /* A lamp out of focus is a flat disc with a brighter rim, not a soft blob. */
  background: radial-gradient(
    circle closest-side,
    color-mix(in srgb, currentColor 62%, transparent) 0%,
    color-mix(in srgb, currentColor 72%, transparent) 78%,
    currentColor 92%,
    transparent 100%
  );
}
.mxac-root .mxac-focus-text-point {
  background: #fff;
  box-shadow:
    0 0 0.5cqmin 0.25cqmin currentColor,
    0 0 2.4cqmin 0.7cqmin color-mix(in srgb, currentColor 45%, transparent);
}
.mxac-root .mxac-focus-text-twinkle {
  animation: mxac-focus-text-twinkle 4.6s ease-in-out infinite;
}
.mxac-root .mxac-focus-text-lens {
  --mxac-focus-text-r: calc(min(var(--mxac-focus-text-tall, 27cqh), 27cqw) * var(--mxac-focus-text-size) * var(--mxac-focus-text-press, 1));
  position: absolute;
  top: 0;
  left: 0;
  width: calc(var(--mxac-focus-text-r) * 2);
  height: calc(var(--mxac-focus-text-r) * 2);
  border-radius: 50%;
  box-shadow: 0 1.2cqmin 5cqmin rgba(12, 6, 32, 0.42);
}
.mxac-root .mxac-focus-text-glass {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: 50%;
}
.mxac-root .mxac-focus-text-glass::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background:
    radial-gradient(circle at 30% 20%, rgba(255, 255, 255, 0.2), transparent 42%),
    radial-gradient(circle closest-side, transparent 82%, rgba(14, 8, 36, 0.34) 100%);
  box-shadow:
    inset 0.35cqmin 0.35cqmin 0 rgba(120, 220, 255, 0.35),
    inset -0.35cqmin -0.35cqmin 0 rgba(255, 120, 150, 0.35);
}
.mxac-root .mxac-focus-text-ring {
  position: absolute;
  inset: -9%;
  display: block;
  width: 118%;
  height: 118%;
  overflow: visible;
  fill: none;
  stroke: currentColor;
}
.mxac-root .mxac-focus-text-rim {
  stroke-width: 0.9;
}
.mxac-root .mxac-focus-text-ticks {
  stroke-width: 1.4;
  opacity: 0.5;
  transition:
    stroke 320ms ease,
    opacity 320ms ease;
}
.mxac-root .mxac-focus-text-lens[data-sharp="true"] .mxac-focus-text-ticks {
  stroke: var(--mxac-focus-text-accent);
  opacity: 0.95;
}
/* The wider the box, the fewer lines, and the more of the height the lens may use. */
@container (min-aspect-ratio: 9 / 5) {
  .mxac-root .mxac-focus-text-lens {
    --mxac-focus-text-tall: 32cqh;
  }
}
@container (min-aspect-ratio: 5 / 2) {
  .mxac-root .mxac-focus-text-lens {
    --mxac-focus-text-tall: 38cqh;
  }
}
@keyframes mxac-focus-text-twinkle {
  0%, 100% { opacity: var(--mxac-focus-text-glow); }
  50% { opacity: calc(var(--mxac-focus-text-glow) * 0.45); }
}
`,
};

function Scene({
  text,
  lights,
  near,
}: {
  text: string;
  lights: readonly string[];
  near?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useFitText(ref, SLUG, text, FIT);
  return (
    <>
      {lights.length > 0
        ? LIGHTS.map((light, index) => {
            const radius = near ? light.point : light.disc;
            const glow = near ? 1 : light.glow;
            return (
              <span
                key={index}
                className={`mxac-focus-text-light mxac-focus-text-${near ? "point" : "disc"}${
                  light.twinkle && !near ? " mxac-focus-text-twinkle" : ""
                }`}
                style={
                  {
                    left: `calc(${light.x.toFixed(2)}% - ${radius.toFixed(2)}cqmin)`,
                    top: `calc(${light.y.toFixed(2)}% - ${radius.toFixed(2)}cqmin)`,
                    width: `${(radius * 2).toFixed(2)}cqmin`,
                    height: `${(radius * 2).toFixed(2)}cqmin`,
                    color: lights[light.color % lights.length],
                    opacity: glow.toFixed(2),
                    animationDelay: `${(-index * 0.83).toFixed(2)}s`,
                    "--mxac-focus-text-glow": glow.toFixed(2),
                  } as CSSProperties
                }
              />
            );
          })
        : null}
      <div
        ref={ref}
        className="mxac-focus-text-words"
        style={estimateFit(SLUG, text, FIT) as CSSProperties}
      >
        {splitWords(text).map((word, index) => (
          <span className="mxac-focus-text-word" data-word="" key={index}>
            {word}
          </span>
        ))}
      </div>
    </>
  );
}

const TICK_PATH = Array.from({ length: TICKS }, (_, index) => {
  const angle = (index / TICKS) * Math.PI * 2;
  const inner = index % 4 === 0 ? 90 : 93;
  const at = (radius: number) =>
    `${(100 + Math.sin(angle) * radius).toFixed(2)} ${(100 - Math.cos(angle) * radius).toFixed(2)}`;
  return `M${at(inner)}L${at(97)}`;
}).join("");

/** A headline lost in an evening blur, until a round lens glides over it and finds the focus. */
export function FocusText({
  text = "Find focus",
  color = "#ffffff",
  accent = "#ffd166",
  background = DUSK,
  lights = DEFAULT_LIGHTS,
  size = 1,
  zoom = 1.14,
  blur = 1,
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: FocusTextProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const huntRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const ticksRef = useRef<SVGPathElement>(null);
  const hunt = useRef(0);
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const zoomValue = toNumber(zoom, 1.14, 1, 1.6);

  const place = (x: number, y: number) => ({
    lens: `translate3d(calc(${(x * 100).toFixed(3)}cqw - var(--mxac-focus-text-r)), calc(${(y * 100).toFixed(3)}cqh - var(--mxac-focus-text-r)), 0)`,
    // The point under the centre of the lens stays where it is; only its surroundings grow.
    view: `translate3d(calc(var(--mxac-focus-text-r) - ${(x * 100 * zoomValue).toFixed(3)}cqw), calc(var(--mxac-focus-text-r) - ${(y * 100 * zoomValue).toFixed(3)}cqh), 0)`,
  });

  const paint = ({ x, y, vx, vy, press, rest: resting }: LensState) => {
    const lens = lensRef.current;
    const view = viewRef.current;
    const blurred = huntRef.current;
    if (!lens || !view || !blurred) return;
    const moved = place(x, y);
    lens.style.transform = moved.lens;
    lens.style.setProperty("--mxac-focus-text-press", press.toFixed(3));
    view.style.transform = moved.view;
    lens.dataset.sharp = String(resting > 5);

    // Like a camera, the lens loses a little focus on the way and finds it again on arrival.
    const pace = clamp((Math.hypot(vx, vy) - 0.004) * 60, 0, 1);
    hunt.current += (pace - hunt.current) * (pace > hunt.current ? 0.2 : 0.1);
    if (resting > 5 && hunt.current < 0.03) hunt.current = 0;
    blurred.style.filter =
      hunt.current > 0.02 ? `blur(${(hunt.current * 0.55).toFixed(2)}cqmin)` : "";
    ticksRef.current?.setAttribute(
      "transform",
      `rotate(${((x * 110 + y * 60) % 360).toFixed(2)} 100 100)`,
    );
  };
  useLens(stageRef, {
    moving: !stopped,
    jump: stopped && !paused,
    speed: toNumber(speed, 1, 0, 4),
    layout: `${text} ${zoomValue}`,
    paint,
  });

  const start = place(0.3, 0.5);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label={text.trim() || "Focus"}
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-focus-text-color": color,
        "--mxac-focus-text-accent": accent,
        "--mxac-focus-text-background": background,
        "--mxac-focus-text-size": toNumber(size, 1, 0.5, 2),
        "--mxac-focus-text-zoom": zoomValue,
        "--mxac-focus-text-blur": toNumber(blur, 1, 0.2, 2),
      }}
    >
      <div
        ref={stageRef}
        className="mxac-focus-text mxac-follows-pointer"
        data-held={Boolean(paused)}
      >
        <div className="mxac-focus-text-scene mxac-focus-text-wide">
          <Scene text={text} lights={lights} />
        </div>
        <div
          ref={lensRef}
          className="mxac-focus-text-lens"
          style={{ transform: start.lens }}
          data-sharp="true"
        >
          <div className="mxac-focus-text-glass">
            <div ref={huntRef} className="mxac-focus-text-hunt">
              <div
                ref={viewRef}
                className="mxac-focus-text-scene mxac-focus-text-near"
                style={{ transform: start.view }}
              >
                <Scene text={text} lights={lights} near />
              </div>
            </div>
          </div>
          <svg className="mxac-focus-text-ring" viewBox="0 0 200 200" aria-hidden="true">
            <circle className="mxac-focus-text-rim" cx="100" cy="100" r="84.7" />
            <path ref={ticksRef} className="mxac-focus-text-ticks" d={TICK_PATH} />
          </svg>
        </div>
      </div>
    </EffectRoot>
  );
}
