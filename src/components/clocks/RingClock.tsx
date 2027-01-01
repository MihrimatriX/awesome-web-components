"use client";

import { type CSSProperties, memo, useId, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { TAU } from "../core/utils";
import { type ClockProps, clockParts, useClock } from "./clock";

export interface RingClockProps extends Omit<BaseProps, "paused">, ClockProps {
  /** Neon colour of the hours dial. @default "#ff3d8b" */
  hourColor?: string;
  /** Neon colour of the minutes dial. @default "#ffd23f" */
  minuteColor?: string;
  /** Neon colour of the seconds dial. @default "#2bf58a" */
  secondColor?: string;
  /** Captions inside the dials, in the order hours, minutes, seconds. @default ["Hours", "Minutes", "Seconds"] */
  labels?: readonly string[];
}

const DEFAULT_LABELS = ["Hours", "Minutes", "Seconds"] as const;

// Geometry in viewBox units (the dial is 120 wide).
const CENTER = 60;
const RING = 46.5;
const TICK = 6.4;

const styles = {
  id: "ring-clock",
  css: `
.mxac-root .mxac-ring-clock {
  --mxac-ring-clock-size: min(calc(91cqw / var(--mxac-ring-clock-count)), 86cqh);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: calc(var(--mxac-ring-clock-size) * 0.05);
  width: 100%;
  height: 100%;
  overflow: hidden;
  background:
    radial-gradient(120% 90% at 50% 0%, #2a303b 0%, transparent 70%),
    linear-gradient(#1a1e26, #0d0f14);
  font-family: ui-rounded, "SF Pro Rounded", "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif;
  -webkit-user-select: none;
  user-select: none;
}

@container (max-aspect-ratio: 1) {
  .mxac-root .mxac-ring-clock {
    --mxac-ring-clock-size: min(84cqw, calc(91cqh / var(--mxac-ring-clock-count)));
    flex-direction: column;
  }
}

.mxac-root .mxac-ring-clock-dial {
  position: relative;
  flex: none;
  width: var(--mxac-ring-clock-size);
  height: var(--mxac-ring-clock-size);
  font-size: calc(var(--mxac-ring-clock-size) / 10);
}

/* The raised plate and, inside it, the recessed face the digits sit on. */
.mxac-root .mxac-ring-clock-dial::before,
.mxac-root .mxac-ring-clock-dial::after {
  content: "";
  position: absolute;
  border-radius: 50%;
}

.mxac-root .mxac-ring-clock-dial::before {
  inset: 3%;
  background: linear-gradient(150deg, #2c323d, #14171d 75%);
  box-shadow:
    inset 0 0.08em 0.06em rgb(255 255 255 / 0.13),
    inset 0 -0.1em 0.14em rgb(0 0 0 / 0.5),
    0 0.55em 1em -0.2em rgb(0 0 0 / 0.65);
}

.mxac-root .mxac-ring-clock-dial::after {
  inset: 21%;
  background:
    radial-gradient(circle at 50% 108%, color-mix(in srgb, var(--mxac-ring-clock-color) 26%, transparent), transparent 62%),
    linear-gradient(150deg, #0c0e12, #181c23);
  box-shadow:
    inset 0 0.16em 0.4em rgb(0 0 0 / 0.75),
    0 0.05em 0.04em rgb(255 255 255 / 0.09);
}

.mxac-root .mxac-ring-clock-ring {
  position: absolute;
  z-index: 1;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  color: var(--mxac-ring-clock-color);
  fill: none;
}

.mxac-root .mxac-ring-clock-arc,
.mxac-root .mxac-ring-clock-head {
  transform-origin: ${CENTER}px ${CENTER}px;
  transition-property: transform, stroke-dasharray;
  transition-duration: 0.55s;
  transition-timing-function: cubic-bezier(0.3, 1.25, 0.5, 1);
}

.mxac-root .mxac-ring-clock-face {
  position: absolute;
  z-index: 2;
  inset: 21%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  line-height: 1;
}

.mxac-root .mxac-ring-clock-digits {
  display: flex;
  color: color-mix(in srgb, var(--mxac-ring-clock-color) 82%, #fff);
  font-size: 2.75em;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
  text-shadow: 0 0 0.45em color-mix(in srgb, var(--mxac-ring-clock-color) 60%, transparent);
}

.mxac-root .mxac-ring-clock-digit {
  display: block;
  animation: mxac-ring-clock-tick 0.42s cubic-bezier(0.2, 0.9, 0.3, 1);
}

.mxac-root .mxac-ring-clock-label {
  margin-top: 0.5em;
  padding-left: 0.12em;
  color: #98a1b1;
  font-size: max(0.56em, 9px);
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  white-space: nowrap;
}

/* Dials under about 115px: a caption would be too small to read, the digits take its place. */
@container (max-width: 375px) and (min-aspect-ratio: 1), (max-height: 135px), (max-height: 400px) and (max-aspect-ratio: 1) {
  .mxac-root .mxac-ring-clock-label:not([data-mxac-ring-clock-meridiem]) {
    display: none;
  }

  .mxac-root .mxac-ring-clock-digits {
    font-size: 3em;
  }
}

@keyframes mxac-ring-clock-tick {
  from {
    opacity: 0.15;
    transform: translateY(0.22em) scale(0.94);
  }
}

@media (prefers-reduced-motion: reduce) {
  .mxac-root:not([data-mxac-motion="always"]) .mxac-ring-clock-digit {
    animation: none;
  }
}
`,
};

/** All tick marks of a dial as one path, every `major`-th one a little longer. */
function tickPath(count: number, major: number): string {
  let path = "";
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * TAU;
    const x = Math.sin(angle);
    const y = -Math.cos(angle);
    const inner = RING - TICK / 2 - (i % major === 0 ? 1.8 : 0);
    const outer = RING + TICK / 2;
    path += `M${(CENTER + x * inner).toFixed(2)} ${(CENTER + y * inner).toFixed(2)}L${(CENTER + x * outer).toFixed(2)} ${(CENTER + y * outer).toFixed(2)}`;
  }
  return path;
}

const TICKS = {
  sixty: { count: 60, path: tickPath(60, 5) },
  // Three ticks an hour, so a 24-hour ring is about as dense as the other two.
  day: { count: 72, path: tickPath(72, 3) },
} as const;

/**
 * Ticks travelled since mount. Passing the top of the dial keeps counting up, so the
 * bead goes on clockwise instead of spinning all the way back from 59 to 0.
 */
function useTravel(tick: number, count: number): number {
  const [state, setState] = useState({ tick, count, travel: tick });
  if (state.tick === tick && state.count === count) return state.travel;

  let delta = tick - state.tick;
  if (delta < -count * 0.75) delta += count;
  else if (delta > count * 0.75) delta -= count;
  const travel = state.count === count ? state.travel + delta : tick;
  setState({ tick, count, travel });
  return travel;
}

interface DialProps {
  text: string;
  caption: string;
  /** "AM", "PM" or "". Replaces the caption and stays visible on small dials. */
  meridiem: string;
  color: string;
  /** Tick the bead sits on; the ones before it are lit. */
  tick: number;
  ticks: (typeof TICKS)[keyof typeof TICKS];
}

/** Memoised: most seconds change a single dial. */
const Dial = memo(function Dial({ text, caption, meridiem, color, tick, ticks }: DialProps) {
  const id = `mxac-ring-clock-${useId().replace(/[^\w-]/g, "")}`;
  const travel = useTravel(tick, ticks.count);
  const stepAngle = 360 / ticks.count;
  const litAngle = tick * stepAngle;
  const headAngle = travel * stepAngle;

  // An arc that ends half a tick short of the head: whole ticks only, and none behind the bead.
  const arc = (length: number, inset = 0): CSSProperties => ({
    strokeDasharray: `${Math.max(length - inset * 2, 0)} 720`,
    transform: `rotate(${headAngle - stepAngle / 2 - length + inset - 90}deg)`,
  });
  const circle = { cx: CENTER, cy: CENTER, r: RING, pathLength: 360 };

  return (
    <div
      className="mxac-ring-clock-dial"
      style={{ "--mxac-ring-clock-color": color } as CSSProperties}
    >
      <svg className="mxac-ring-clock-ring" viewBox="0 0 120 120" aria-hidden="true">
        <defs>
          <mask id={`${id}-ticks`} maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="120">
            <path d={ticks.path} stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
          </mask>
          {/* Fades across the ring's width: a neon haze without a costly blur filter. */}
          <radialGradient id={`${id}-haze`} gradientUnits="userSpaceOnUse" cx="60" cy="60" r="60">
            <stop offset="0.56" stopColor="currentColor" stopOpacity="0" />
            <stop offset="0.7" stopColor="currentColor" stopOpacity="0.16" />
            <stop offset="0.775" stopColor="currentColor" stopOpacity="0.42" />
            <stop offset="0.85" stopColor="currentColor" stopOpacity="0.16" />
            <stop offset="0.98" stopColor="currentColor" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${id}-bead`}>
            <stop offset="0.15" stopColor="currentColor" stopOpacity="0.95" />
            <stop offset="0.42" stopColor="currentColor" stopOpacity="0.36" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path d={ticks.path} stroke="#8791a5" strokeOpacity="0.26" strokeWidth="1.1" />
        {/* Stacked arcs, each a little shorter at both ends, so the haze has no hard edge. */}
        {[0, 3, 6, 9, 12].map((inset) => (
          <circle
            {...circle}
            className="mxac-ring-clock-arc"
            key={inset}
            stroke={`url(#${id}-haze)`}
            strokeOpacity="0.26"
            strokeWidth="26"
            style={arc(litAngle, inset)}
          />
        ))}
        <g mask={`url(#${id}-ticks)`}>
          <circle
            {...circle}
            className="mxac-ring-clock-arc"
            stroke="currentColor"
            strokeWidth="14"
            style={arc(litAngle)}
          />
          {/* The ticks get whiter towards the head, like a comet's tail. */}
          {[84, 48, 24].map((tail) => (
            <circle
              {...circle}
              className="mxac-ring-clock-arc"
              key={tail}
              stroke="#fff"
              strokeOpacity="0.26"
              strokeWidth="14"
              style={arc(Math.min(litAngle, tail))}
            />
          ))}
        </g>
        <g className="mxac-ring-clock-head" style={{ transform: `rotate(${headAngle}deg)` }}>
          <circle cx={CENTER} cy={CENTER - RING} r="10" fill={`url(#${id}-bead)`} />
          <circle cx={CENTER} cy={CENTER - RING} r="2.9" fill="#fff" />
        </g>
      </svg>
      <div className="mxac-ring-clock-face">
        <div className="mxac-ring-clock-digits">
          {text.split("").map((digit, index) => (
            <span className="mxac-ring-clock-digit" key={`${index}-${digit}`}>
              {digit}
            </span>
          ))}
        </div>
        {meridiem || caption ? (
          <div
            className="mxac-ring-clock-label"
            data-mxac-ring-clock-meridiem={meridiem || undefined}
          >
            {meridiem || caption}
          </div>
        ) : null}
      </div>
    </div>
  );
});

/** Three neon dials for hours, minutes and seconds whose tick marks light up behind a bright bead. */
export function RingClock({
  value,
  use24HourClock = true,
  showSeconds = true,
  timeZone,
  hourColor = "#ff3d8b",
  minuteColor = "#ffd23f",
  secondColor = "#2bf58a",
  labels = DEFAULT_LABELS,
  respectReducedMotion,
  ...rest
}: RingClockProps) {
  const stopped = useMotionPaused(false, respectReducedMotion);
  const now = useClock(value);
  const timeParts = clockParts(now, use24HourClock, showSeconds, timeZone);
  const [hours = 0, minutes = 0, seconds = 0] = clockParts(now, true, true, timeZone).map(Number);

  const hourTicks = use24HourClock ? TICKS.day : TICKS.sixty;
  const hoursInRing = use24HourClock ? 24 : 12;
  // The hours ring creeps on between the hours, like an hour hand.
  const hourTick = Math.floor(
    (((hours % hoursInRing) + minutes / 60) / hoursInRing) * hourTicks.count + 1e-6,
  );
  const meridiem = now && !use24HourClock ? (hours < 12 ? "AM" : "PM") : "";

  const dials = [
    { color: hourColor, tick: hourTick, ticks: hourTicks },
    { color: minuteColor, tick: minutes, ticks: TICKS.sixty },
    { color: secondColor, tick: seconds, ticks: TICKS.sixty },
  ];
  const spoken = timeParts.join(":") + (meridiem ? ` ${meridiem}` : "");

  return (
    <EffectRoot
      {...rest}
      defaultHeight={320}
      label={now ? `Clock showing ${spoken}` : "Clock"}
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{ "--mxac-ring-clock-count": timeParts.length }}
    >
      <div
        className="mxac-ring-clock"
        // Captions are uppercased in CSS: on a Turkish page "Minutes" would become "MİNUTES".
        lang={labels === DEFAULT_LABELS ? "en" : undefined}
        aria-hidden="true"
      >
        {timeParts.map((text, index) => {
          const dial = dials[index]!;
          return (
            <Dial
              key={index}
              text={text}
              caption={labels[index] ?? ""}
              meridiem={index === 0 ? meridiem : ""}
              color={dial.color}
              tick={dial.tick}
              ticks={dial.ticks}
            />
          );
        })}
      </div>
    </EffectRoot>
  );
}
