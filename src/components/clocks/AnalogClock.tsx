"use client";

import { type CSSProperties, memo, useLayoutEffect, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { seededRandom, TAU } from "../core/utils";
import { analogClockStyles } from "./AnalogClockStyles";
import { type ClockProps, clockParts, useClock } from "./clock";

export interface AnalogClockProps extends Omit<BaseProps, "paused">, ClockProps {
  /** Pale plaster or dark graphite. @default "light" */
  theme?: "light" | "dark";
  /** Colour of the second hand and of the glowing digits in the dark theme. @default "#ff5a3c" */
  accent?: string;
  /** Let the second hand glide. `false` makes it jump once a second. @default true */
  sweep?: boolean;
  /** Show the numbers 1 to 12 on the dial. @default true */
  numerals?: boolean;
}

interface Block {
  x: number;
  y: number;
  side: number;
  hollow: boolean;
  /** Which way the clock stands when this tile belongs to the wall. */
  stand: "tall" | "wide";
}

/** Distance between two tiles, in ems. The frame keeps about one em of bare wall around it. */
const PITCH = 2.95;
const GAP = 0.62;

/** Fills a patch of wall with tiles of two sizes; `left` and `top` are its corner in ems. */
function buildPatch(
  stand: Block["stand"],
  seed: number,
  [left, top]: [number, number],
  [columns, rows]: [number, number],
): Block[] {
  const random = seededRandom(seed);
  const taken = new Set<number>();
  const blocks: Block[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const cell = row * columns + column;
      if (taken.has(cell)) continue;
      const roomy = column < columns - 1 && row < rows - 1 && !taken.has(cell + 1);
      const span = random() < 0.3 && roomy ? 2 : 1;
      if (span === 2) for (const next of [1, columns, columns + 1]) taken.add(cell + next);
      const hollow = random() < 0.3;
      if (span === 1 && random() < 0.1) continue;
      blocks.push({
        x: Number((left + column * PITCH + GAP / 2).toFixed(2)),
        y: Number((top + row * PITCH + GAP / 2).toFixed(2)),
        side: Number((span * PITCH - GAP).toFixed(2)),
        hollow,
        stand,
      });
    }
  }
  return blocks;
}

// Patches around the frame, so no tile is ever cut off by it.
const WALL: Block[] = [
  ...buildPatch("tall", 5, [-7 * PITCH, -3.5 * PITCH], [5, 7]),
  ...buildPatch("tall", 12, [2 * PITCH, -3.5 * PITCH], [5, 7]),
  ...buildPatch("tall", 21, [-2 * PITCH, -8.5 * PITCH], [4, 6]),
  ...buildPatch("tall", 34, [-2 * PITCH, 2.5 * PITCH], [4, 6]),
  ...buildPatch("wide", 8, [-9.85 - 8 * PITCH, -2 * PITCH], [8, 4]),
  ...buildPatch("wide", 3, [9.85, -2 * PITCH], [8, 4]),
];

const Wall = memo(function Wall() {
  return (
    <div className="mxac-analog-clock-wall">
      {WALL.map((block) => (
        <span
          className="mxac-analog-clock-block"
          data-hollow={block.hollow || undefined}
          data-stand={block.stand}
          key={`${block.stand} ${block.x} ${block.y}`}
          style={
            {
              "--mxac-analog-clock-x": block.x,
              "--mxac-analog-clock-y": block.y,
              "--mxac-analog-clock-side": block.side,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
});

// The dial is drawn in a 200 x 200 box around its centre.
const at = (turn: number, radius: number) =>
  `${(Math.sin(turn * TAU) * radius).toFixed(2)} ${(-Math.cos(turn * TAU) * radius).toFixed(2)}`;

const MINUTE_MARKS = Array.from({ length: 60 }, (_, i) => i)
  .filter((i) => i % 5 !== 0)
  .map((i) => `M${at(i / 60, 91)}L${at(i / 60, 87.5)}`)
  .join("");

const HOUR_MARKS = Array.from(
  { length: 12 },
  (_, i) => `M${at(i / 12, 91)}L${at(i / 12, 82)}`,
).join("");

const LONG_HOUR_MARKS = Array.from(
  { length: 12 },
  (_, i) => `M${at(i / 12, 90)}L${at(i / 12, i % 3 === 0 ? 68 : 75)}`,
).join("");

const Marks = memo(function Marks({ numerals }: { numerals: boolean }) {
  return (
    <svg className="mxac-analog-clock-marks" viewBox="-100 -100 200 200" aria-hidden="true">
      <g fill="none" strokeLinecap="round">
        <path d={MINUTE_MARKS} stroke="var(--mxac-analog-clock-mark)" strokeWidth="1.3" />
        <path
          d={numerals ? HOUR_MARKS : LONG_HOUR_MARKS}
          stroke="var(--mxac-analog-clock-ink)"
          strokeWidth={numerals ? 2.6 : 4}
        />
      </g>
      {numerals
        ? Array.from({ length: 12 }, (_, i) => {
            const turn = (i + 1) / 12;
            return (
              <text
                key={turn}
                x={(Math.sin(turn * TAU) * 67).toFixed(2)}
                y={(-Math.cos(turn * TAU) * 67 + 6.4).toFixed(2)}
              >
                {i + 1}
              </text>
            );
          })
        : null}
    </svg>
  );
});

const HANDS = {
  hour: "M-4 9V-44a4 4 0 0 1 8 0V9a4 4 0 0 1-8 0Z",
  minute: "M-2.9 10V-72a2.9 2.9 0 0 1 5.8 0V10a2.9 2.9 0 0 1-5.8 0Z",
  second:
    "M-.8 2V-80a.8.8 0 0 1 1.6 0V2h.8V20a2.4 2.4 0 0 1-4.8 0V2ZM6.4 0A6.4 6.4 0 1 1-6.4 0 6.4 6.4 0 0 1 6.4 0Z",
};

/** The turn that shows `angle` and is nearest to `last`. */
const nearestTurn = (angle: number, last: number) =>
  last + ((((angle - last) % 360) + 540) % 360) - 180;

/** Keeps count of whole turns, so 59 to 0 goes on clockwise instead of winding back. */
function useNearestAngle(angle: number): number {
  const [last, setLast] = useState(angle);
  const next = nearestTurn(angle, last);
  if (Math.abs(next - last) < 1e-6) return last;
  setLast(next);
  return next;
}

function Hand({ hand, angle }: { hand: "hour" | "minute"; angle: number }) {
  const turned = { transform: `rotate(${useNearestAngle(angle)}deg)` };
  return [true, false].map((shadow) => (
    <svg
      className="mxac-analog-clock-hand"
      data-hand={hand}
      data-shadow={shadow || undefined}
      key={String(shadow)}
      viewBox="-100 -100 200 200"
      aria-hidden="true"
      style={turned}
    >
      <path d={HANDS[hand]} fill="currentColor" />
      {shadow ? null : (
        <path
          d={hand === "hour" ? "M0-42V-24" : "M0-70V-34"}
          stroke="var(--mxac-analog-clock-wall)"
          strokeOpacity="0.55"
          strokeWidth={hand === "hour" ? 2 : 1.5}
          strokeLinecap="round"
        />
      )}
    </svg>
  ));
}

const secondsNow = () => (Date.now() % 60_000) / 1000;

function SecondHand({ seconds, sweeping }: { seconds: number; sweeping: boolean }) {
  const shadowRef = useRef<SVGSVGElement>(null);
  const handRef = useRef<SVGSVGElement>(null);
  const lastRef = useRef("");
  const angle = useNearestAngle(seconds * 6);
  const angleRef = useLatest(angle);

  const glide = () => {
    // Same turn as React's own angle, or switching `sweep` off would spin the hand back.
    const turn = nearestTurn(Math.round(secondsNow() * 30) / 5, angleRef.current);
    const transform = `rotate(${turn.toFixed(1)}deg)`;
    // A fifth of a degree is less than a pixel: every other frame has nothing to do.
    if (transform === lastRef.current) return;
    lastRef.current = transform;
    if (shadowRef.current) shadowRef.current.style.transform = transform;
    if (handRef.current) handRef.current.style.transform = transform;
  };
  useVisibleLoop(shadowRef, glide, { moving: sweeping });

  // React has just taken its own transform away: put the gliding one there before the paint.
  // biome-ignore lint/correctness/useExhaustiveDependencies: only when the sweep starts
  useLayoutEffect(() => {
    lastRef.current = "";
    if (sweeping) glide();
  }, [sweeping]);

  // While it sweeps the loop owns the transform; React must not write the whole second over it.
  const turned = sweeping ? undefined : { transform: `rotate(${angle}deg)` };
  return [true, false].map((shadow) => (
    <svg
      className="mxac-analog-clock-hand"
      data-hand="second"
      data-shadow={shadow || undefined}
      data-sweep={sweeping || undefined}
      key={String(shadow)}
      ref={shadow ? shadowRef : handRef}
      viewBox="-100 -100 200 200"
      aria-hidden="true"
      style={turned}
    >
      <path d={HANDS.second} fill="currentColor" />
      {shadow ? null : <circle r="2.2" fill="#fff" fillOpacity="0.85" />}
    </svg>
  ));
}

const level = (y: number) => `M1.3 ${y}l1-1h5.4l1 1-1 1H2.3Z`;
const post = (x: number, y: number) => `M${x} ${y}l1 1v5.4l-1 1-1-1V${y + 1}Z`;
/** Seven-segment bars in the usual order a to g. */
const SEGMENTS = [
  level(1),
  post(9, 1.3),
  post(9, 9.3),
  level(17),
  post(1, 9.3),
  post(1, 1.3),
  level(9),
];
const LIT = [
  "abcdef",
  "bc",
  "abdeg",
  "abcdg",
  "bcfg",
  "acdfg",
  "acdefg",
  "abc",
  "abcdefg",
  "abcdfg",
];

const Digit = memo(function Digit({ value }: { value: number | null }) {
  const lit = value === null ? "" : (LIT[value] ?? "");
  return (
    <svg className="mxac-analog-clock-digit" viewBox="0 0 10 18" aria-hidden="true">
      {SEGMENTS.map((path, index) => (
        <path
          d={path}
          key={path}
          data-on={lit.includes(String.fromCharCode(97 + index)) || undefined}
        />
      ))}
    </svg>
  );
});

/** A soft, raised wall clock: a porcelain dial with a gliding second hand above a small digital window, on a wall of blocks. */
export function AnalogClock({
  value,
  use24HourClock = true,
  showSeconds = true,
  timeZone,
  theme = "light",
  accent = "#ff5a3c",
  sweep = true,
  numerals = true,
  respectReducedMotion,
  ...rest
}: AnalogClockProps) {
  const stopped = useMotionPaused(false, respectReducedMotion);
  const now = useClock(value);
  const parts = clockParts(now, use24HourClock, showSeconds, timeZone);
  const [hours = 0, minutes = 0, seconds = 0] = clockParts(now, true, true, timeZone).map(Number);
  const meridiem = now && !use24HourClock ? (hours < 12 ? "AM" : "PM") : "";
  const live = now !== null && value === undefined;
  const long = showSeconds && !use24HourClock;

  return (
    <EffectRoot
      {...rest}
      defaultHeight={420}
      label={now ? `Clock showing ${parts.join(":")}${meridiem ? ` ${meridiem}` : ""}` : "Clock"}
      styles={analogClockStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{ "--mxac-analog-clock-accent": accent }}
    >
      <div
        className="mxac-analog-clock"
        data-theme={theme}
        data-blank={now ? undefined : true}
        aria-hidden="true"
      >
        <Wall />
        <div className="mxac-analog-clock-frame">
          <div className="mxac-analog-clock-dial">
            <Marks numerals={numerals} />
            <Hand hand="hour" angle={((hours % 12) + minutes / 60) * 30} />
            <Hand hand="minute" angle={(minutes + seconds / 60) * 6} />
            {showSeconds ? (
              <SecondHand seconds={seconds} sweeping={live && sweep && !stopped} />
            ) : null}
          </div>
          <div className="mxac-analog-clock-window" data-long={long || undefined}>
            {parts.map((part, index) => [
              index > 0 ? (
                <svg
                  className="mxac-analog-clock-digit mxac-analog-clock-colon"
                  viewBox="0 0 3 18"
                  key={`colon-${index}`}
                  aria-hidden="true"
                >
                  <circle cx="1.5" cy="5.6" r="1.25" data-on={now ? true : undefined} />
                  <circle cx="1.5" cy="12.4" r="1.25" data-on={now ? true : undefined} />
                </svg>
              ) : null,
              part
                .split("")
                .map((digit, place) => (
                  <Digit key={`${index}-${place}`} value={now ? Number(digit) : null} />
                )),
            ])}
            {meridiem ? <span className="mxac-analog-clock-meridiem">{meridiem}</span> : null}
          </div>
          <div className="mxac-analog-clock-grille" />
        </div>
      </div>
    </EffectRoot>
  );
}
