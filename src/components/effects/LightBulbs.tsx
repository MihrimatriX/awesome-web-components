"use client";

import {
  type CSSProperties,
  type PointerEvent,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { clamp, seededRandom, toInt, toNumber } from "../core/utils";
import { lightBulbsStyles } from "./LightBulbsStyles";

export interface LightBulbsProps extends Omit<BaseProps, "onToggle" | "defaultValue"> {
  /** Number of bulbs on the string (2–12). @default 7 */
  count?: number;
  /** Which bulbs are on, left to right, when you control them. */
  value?: readonly boolean[];
  /** Which bulbs are on at first. @default most of them */
  defaultValue?: readonly boolean[];
  /** Called with the state of all bulbs after every change. */
  onValueChange?: (value: boolean[]) => void;
  /** Called at the very moment one bulb switches, e.g. to play a click sound. */
  onToggle?: (index: number, on: boolean) => void;
  /** Colour of the light. @default "#ffab45" */
  color?: string;
  /** Colour of the bricks in full light. @default "#c9765a" */
  wall?: string;
  /** Milliseconds from one bulb to the next when the main switch is used. @default 110 */
  stagger?: number;
  /** Play with the switches until someone points at, touches or focuses them. @default false */
  autoPlay?: boolean;
}

/** Cord lengths in em, repeated along the string. */
const DROPS = [1.2, 3.1, 1.9, 4, 2.1, 3.3, 1.1, 2.8, 1.6, 3.7, 2.4, 1.5];
const PER_ROW = 3;
const BRICK = { columns: 4, rows: 6, width: 3.9, height: 1.35 };

interface Hook {
  x: number;
  y: number;
  drop: number;
}

/** Height of a cable that sags by `sag` at its middle; the same parabola as the SVG curve. */
const sagAt = (x: number, top: number, sag: number) =>
  top + (4 * sag * (x / 100) * (100 - x)) / 100;

/** One string across a wide box, several shorter ones above each other in a tall box. */
function hangBulbs(count: number) {
  const wide: Hook[] = Array.from({ length: count }, (_, index) => {
    const x = ((index + 0.5) / count) * 100;
    return { x, y: sagAt(x, 3, 9), drop: DROPS[index % DROPS.length]! };
  });
  const rows = Math.ceil(count / PER_ROW);
  const tall: Hook[] = [];
  const tops = Array.from({ length: rows }, (_, row) => 1.5 + (row * 84) / rows);
  tops.forEach((top, row) => {
    // The leftover bulbs go to the middle strings.
    const from = Math.round((row * count) / rows);
    const size = Math.round(((row + 1) * count) / rows) - from;
    for (let i = 0; i < size; i += 1) {
      const x = ((i + 0.5) / size) * 100;
      tall.push({ x, y: sagAt(x, top, 4), drop: 0.4 + DROPS[(from + i) % DROPS.length]! * 0.45 });
    }
  });
  return { wide, tall, tops, rows };
}

const cable = (top: number, sag: number) => `M0 ${top}Q50 ${top + sag * 2} 100 ${top}`;

function Cable({ tops, sag, layout }: { tops: number[]; sag: number; layout: string }) {
  return (
    <svg
      className={`mxac-light-bulbs-cable mxac-light-bulbs-cable-${layout}`}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {tops.map((top) => (
        <g key={top}>
          <path d={cable(top, sag)} />
          <path d={cable(top, sag)} />
        </g>
      ))}
    </svg>
  );
}

/** The wall and the gradients that all bulbs share. */
function Wall({ id }: { id: string }) {
  const bricks = useMemo(() => {
    const random = seededRandom(21);
    return Array.from({ length: BRICK.columns * BRICK.rows }, (_, index) => {
      const row = Math.floor(index / BRICK.columns);
      const x = ((index % BRICK.columns) - (row % 2) / 2) * BRICK.width;
      const tone = random();
      return {
        x,
        y: row * BRICK.height,
        fill: tone > 0.5 ? "#fff" : "#2a0d12",
        opacity: Math.round(Math.abs(tone - 0.5) * 44) / 100,
        wraps: x < 0,
      };
    });
  }, []);
  const em = (value: number) => `${Math.round(value * 1000) / 1000}em`;
  return (
    <svg className="mxac-light-bulbs-bricks" aria-hidden="true">
      <defs>
        <pattern
          id={`${id}-bricks`}
          width={em(BRICK.width * BRICK.columns)}
          height={em(BRICK.height * BRICK.rows)}
          patternUnits="userSpaceOnUse"
        >
          <rect width="100%" height="100%" fill="#2b1a22" fillOpacity={0.5} />
          {bricks.map(({ x, y, fill, opacity, wraps }) =>
            (wraps ? [x, x + BRICK.width * BRICK.columns] : [x]).map((left) => {
              const box = {
                x: em(left + 0.06),
                width: em(BRICK.width - 0.12),
                rx: em(0.1),
              };
              return (
                <g key={`${left}-${y}`}>
                  <rect
                    {...box}
                    y={em(y + 0.06)}
                    height={em(BRICK.height - 0.12)}
                    fill="var(--mxac-light-bulbs-wall)"
                  />
                  <rect
                    {...box}
                    y={em(y + 0.06)}
                    height={em(BRICK.height - 0.12)}
                    fill={fill}
                    fillOpacity={opacity}
                  />
                  <rect {...box} y={em(y + 0.06)} height={em(0.1)} fill="#fff" fillOpacity={0.26} />
                  <rect
                    {...box}
                    y={em(y + BRICK.height - 0.2)}
                    height={em(0.14)}
                    fill="#1c0710"
                    fillOpacity={0.34}
                  />
                </g>
              );
            }),
          )}
        </pattern>
        <radialGradient id={`${id}-glass`} cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#dfe9ff" stopOpacity="0.3" />
          <stop offset="0.6" stopColor="#8f9cc8" stopOpacity="0.2" />
          <stop offset="0.9" stopColor="#c9d6ff" stopOpacity="0.34" />
          <stop offset="1" stopColor="#eef3ff" stopOpacity="0.62" />
        </radialGradient>
        <radialGradient id={`${id}-lit`} cx="0.5" cy="0.56" r="0.62">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.3" stopColor="var(--mxac-light-bulbs-hot)" />
          <stop offset="0.78" stopColor="var(--mxac-light-bulbs-color)" stopOpacity="0.92" />
          <stop offset="1" stopColor="var(--mxac-light-bulbs-color)" stopOpacity="0.7" />
        </radialGradient>
        <linearGradient id={`${id}-brass`}>
          <stop offset="0" stopColor="#6c4b1c" />
          <stop offset="0.28" stopColor="#f2d48b" />
          <stop offset="0.52" stopColor="#b98a3f" />
          <stop offset="1" stopColor="#4a3110" />
        </linearGradient>
        <linearGradient id={`${id}-socket`}>
          <stop offset="0" stopColor="#0d0a12" />
          <stop offset="0.3" stopColor="#5b5162" />
          <stop offset="0.6" stopColor="#251f2c" />
          <stop offset="1" stopColor="#08060c" />
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id}-bricks)`} />
    </svg>
  );
}

const GLASS = "M15 23C15 31 3.5 35 3.5 49A16.5 16.5 0 0 0 36.5 49C36.5 35 25 31 25 23Z";
const FILAMENT = "M17 31L13 47L15.5 55L18 44L20 55L22 44L24.5 55L27 47L23 31";

function BulbArt({ id }: { id: string }) {
  return (
    <svg className="mxac-light-bulbs-art" viewBox="0 0 40 70" aria-hidden="true">
      <path d={GLASS} fill={`url(#${id}-glass)`} />
      <path d="M17.5 23L18 31M22.5 23L22 31M20 23V39" stroke="#3b3342" strokeWidth="0.7" />
      <path d={FILAMENT} fill="none" stroke="#54433a" strokeWidth="0.9" strokeLinejoin="round" />
      <g className="mxac-light-bulbs-glow">
        <path d={GLASS} fill={`url(#${id}-lit)`} />
      </g>
      {/* The wire goes from white-hot to a slowly dying orange. */}
      <g
        className="mxac-light-bulbs-ember"
        fill="none"
        stroke="var(--mxac-light-bulbs-color)"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={FILAMENT} strokeWidth="3.4" strokeOpacity="0.55" />
        <path d={FILAMENT} strokeWidth="1.3" />
      </g>
      <g className="mxac-light-bulbs-glow">
        <path
          d={FILAMENT}
          fill="none"
          stroke="#fff8e6"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <path
        d="M8 46C8 40 10.5 37 13.5 34"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.75"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M32.5 50C32 55.5 29 59.5 25 61.3"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.32"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path d="M13.6 14H26.4V24.5Q20 26.4 13.6 24.5Z" fill={`url(#${id}-brass)`} />
      <path
        d="M13.2 17.2L26.8 16M13.2 20.2L26.8 19M13.2 23.2L26.8 22"
        stroke="#3d290c"
        strokeOpacity="0.7"
        strokeWidth="0.8"
      />
      <path
        d="M18 0H22L23.5 3.4Q28.6 4.6 28.6 8.6V15.4H11.4V8.6Q11.4 4.6 16.5 3.4Z"
        fill={`url(#${id}-socket)`}
      />
      <rect x="10.4" y="13.6" width="19.2" height="2.8" rx="1.2" fill={`url(#${id}-socket)`} />
    </svg>
  );
}

/** A string of glass bulbs on a brick wall, each with its own switch and one for all of them. */
export function LightBulbs({
  count = 7,
  value,
  defaultValue,
  onValueChange,
  onToggle,
  color = "#ffab45",
  wall = "#c9765a",
  stagger = 110,
  autoPlay = false,
  paused,
  respectReducedMotion,
  ...rest
}: LightBulbsProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const id = useId().replace(/[^\w-]/g, "");
  const total = toInt(count, 7, 2, 12);
  const delay = toNumber(stagger, 110, 0, 2000);
  const [own, setOwn] = useState<readonly boolean[] | undefined>(defaultValue);
  const source = value ?? own;
  // Without a given state most are on, and so are bulbs that a higher `count` adds later.
  const given = value != null || defaultValue != null;
  const lights = Array.from({ length: total }, (_, index) =>
    Boolean(source?.[index] ?? (!given && index % 4 !== 1)),
  );
  /** Bulb under a mouse pointer: it lights up without being switched. */
  const [peek, setPeek] = useState(-1);
  const [used, setUsed] = useState(false);
  /** Where the running domino is heading, so the main switch flips at once. */
  const [heading, setHeading] = useState<boolean | null>(null);
  const allOn = heading ?? lights.every(Boolean);
  const litCount = lights.filter((on, index) => on || peek === index).length;

  const live = useLatest({ lights, onValueChange, onToggle, controlled: value != null });
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const clearTimers = useCallback(() => {
    for (const timer of timers.current) clearTimeout(timer);
    timers.current = [];
  }, []);
  useEffect(() => clearTimers, [clearTimers]);

  const { wide, tall, tops, rows } = useMemo(() => hangBulbs(total), [total]);

  const stageRef = useRef<HTMLDivElement>(null);
  const hangRefs = useRef<Array<HTMLDivElement | null>>([]);
  const swings = useRef(Array.from({ length: 12 }, () => ({ angle: 0, speed: 0 })));
  const clock = useRef(0);

  useVisibleLoop(
    stageRef,
    () => {
      clock.current += 1;
      for (let i = 0; i < total; i += 1) {
        const swing = swings.current[i]!;
        // A longer cord swings more slowly.
        swing.speed -= swing.angle * (0.0052 - wide[i]!.drop * 0.0005);
        swing.speed += Math.sin(clock.current * 0.013 + i * 0.8) * 0.0042;
        swing.speed *= 0.988;
        swing.angle = clamp(swing.angle + swing.speed, -38, 38);
        const node = hangRefs.current[i];
        if (node) node.style.transform = `rotate(${swing.angle.toFixed(2)}deg)`;
      }
    },
    { moving: !stopped },
  );

  const change = (index: number, on: boolean) => {
    const { lights: current, controlled } = live.current;
    // The string may have become shorter while the domino was still running.
    if (index >= current.length || current[index] === on) return;
    const next = current.map((old, i) => (i === index ? on : old));
    // Two changes may land before React renders again.
    live.current.lights = next;
    if (!controlled) setOwn(next);
    live.current.onToggle?.(index, on);
    live.current.onValueChange?.(next);
    swings.current[index]!.speed += index % 2 === 0 ? 0.09 : -0.09;
  };

  const sweep = (on: boolean) => {
    clearTimers();
    const due = live.current.lights.flatMap((old, index) => (old === on ? [] : [index]));
    setHeading(on);
    due.forEach((index, turn) => {
      if (turn === 0) change(index, on);
      else timers.current.push(setTimeout(() => change(index, on), turn * delay));
    });
    timers.current.push(setTimeout(() => setHeading(null), due.length * delay));
  };

  const beat = useRef(0);
  useDemoTimer(
    stageRef,
    () => {
      const turn = beat.current % 6;
      beat.current += 1;
      const pick = (share: number) => Math.min(total - 1, Math.floor(total * share));
      if (turn === 0) sweep(true);
      else if (turn === 1) change(pick(0.3), false);
      else if (turn === 2) change(pick(0.75), false);
      else if (turn === 3) change(pick(0.3), true);
      else if (turn === 4) sweep(false);
      else sweep(true);
    },
    { playing: autoPlay && !used && !stopped, everyMs: 1900, firstMs: 250 },
  );

  const takeOver = () => {
    if (!used) setUsed(true);
  };

  const handleEnter = (index: number) => (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    setPeek(index);
    swings.current[index]!.speed += clamp(event.movementX * 0.05, -0.9, 0.9);
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={360}
      label="String of light bulbs"
      defaultRole="group"
      styles={lightBulbsStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-light-bulbs-color": color,
        "--mxac-light-bulbs-wall": wall,
        "--mxac-light-bulbs-em-x": 20 / total,
        "--mxac-light-bulbs-em-y": 82 / (rows * 10.2 + 3),
        "--mxac-light-bulbs-share": litCount / total,
      }}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: only notices that someone is here */}
      <div
        className="mxac-light-bulbs"
        ref={stageRef}
        onPointerDown={takeOver}
        onPointerMove={takeOver}
        onFocus={takeOver}
      >
        <Wall id={id} />
        <div className="mxac-light-bulbs-map" aria-hidden="true">
          {lights.map((on, index) => (
            <div
              className="mxac-light-bulbs-spill"
              key={index}
              data-lit={on || peek === index}
              style={place(wide[index]!, tall[index]!)}
            />
          ))}
        </div>
        <Cable tops={[3]} sag={9} layout="landscape" />
        <Cable tops={tops} sag={4} layout="portrait" />
        {lights.map((on, index) => (
          <div
            className="mxac-light-bulbs-hang"
            key={index}
            style={place(wide[index]!, tall[index]!)}
            ref={(node) => {
              hangRefs.current[index] = node;
            }}
          >
            <div className="mxac-light-bulbs-cord" />
            <button
              type="button"
              className="mxac-light-bulbs-bulb"
              aria-pressed={on}
              aria-label={`Light ${index + 1}`}
              data-lit={on || peek === index}
              onPointerEnter={handleEnter(index)}
              onPointerLeave={() => setPeek(-1)}
              onClick={() => {
                // Switched off by hand it must go dark, even with the pointer still on it.
                if (on) setPeek(-1);
                change(index, !on);
              }}
            >
              <span className="mxac-light-bulbs-halo mxac-light-bulbs-glow" />
              <BulbArt id={id} />
            </button>
          </div>
        ))}
        <button
          type="button"
          role="switch"
          className="mxac-light-bulbs-switch"
          aria-checked={allOn}
          aria-label="All lights"
          onClick={() => sweep(!allOn)}
        >
          <span className="mxac-light-bulbs-slot">
            <span className="mxac-light-bulbs-rocker">
              <span className="mxac-light-bulbs-mark" />
              <span className="mxac-light-bulbs-mark" />
            </span>
          </span>
        </button>
      </div>
    </EffectRoot>
  );
}

const place = (wide: Hook, tall: Hook) =>
  ({
    "--mxac-light-bulbs-x": wide.x,
    "--mxac-light-bulbs-y": wide.y,
    "--mxac-light-bulbs-drop": wide.drop,
    "--mxac-light-bulbs-px": tall.x,
    "--mxac-light-bulbs-py": tall.y,
    "--mxac-light-bulbs-pd": tall.drop,
  }) as CSSProperties;
