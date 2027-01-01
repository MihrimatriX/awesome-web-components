"use client";

import { type FocusEvent, type KeyboardEvent, type PointerEvent, useEffect, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import type { BaseProps, InteractiveProps, SpeedProps } from "../core/types";
import { clamp, toInt, toNumber } from "../core/utils";

export interface SiblingWaveProps extends BaseProps, SpeedProps, InteractiveProps {
  /** Number of bars. @default 32 */
  bars?: number;
  /** Neon colours from the first bar to the last. @default ["#22d3ee", "#4f7cff", "#b14bff", "#ff3d9a"] */
  colors?: readonly string[];
  /** How many neighbours on each side follow the hovered bar. @default 6 */
  spread?: number;
  /** Colour of a resting bar. @default "#232c45" */
  barColor?: string;
  /** Background, a plain CSS colour (the floor fades into it). @default "#090c17" */
  background?: string;
  /** Called with the index of the bar under the pointer or keyboard, and `null` when it is left. */
  onActiveChange?: (index: number | null) => void;
}

const DEFAULT_COLORS = ["#22d3ee", "#4f7cff", "#b14bff", "#ff3d9a"];
/** Height of a resting bar, as a part of the tallest one. */
const REST = 0.13;
const IDLE_HEIGHT = 0.66;
/** Steps the wave waits at the last place before it starts to wander again. */
const IDLE_DELAY = 45;
/** Steps a tapped bar stays up after the finger is gone. */
const TAP_HOLD = 75;

const styles = {
  id: "sibling-wave",
  css: `
.mxac-root .mxac-sibling-wave {
  position: relative;
  display: grid;
  /* Whole pixels keep the floor line sharp. */
  grid-template-rows: 74cqh 1fr;
  grid-template-rows: round(74cqh, 1px) 1fr;
  width: 100%;
  height: 100%;
  padding: 0 max(12px, 5cqw);
  overflow: hidden;
  background: var(--mxac-sibling-wave-background);
  outline: none;
  cursor: default;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-sibling-wave:focus-visible::after {
  content: "";
  position: absolute;
  inset: 6px;
  border: 2px solid rgba(255, 255, 255, .75);
  border-radius: 10px;
  pointer-events: none;
}
.mxac-root .mxac-sibling-wave-row {
  display: grid;
  grid-template-columns: repeat(var(--mxac-sibling-wave-bars), minmax(0, 1fr));
  height: 100%;
  /* Cuts the bars at the floor only, so the glow may spread to the sides. */
  clip-path: inset(-40px -100px 0);
  pointer-events: none;
}
.mxac-root .mxac-sibling-wave-mirror {
  position: relative;
  overflow: hidden;
  margin: 0 -100px;
  padding: 0 100px;
  pointer-events: none;
}
.mxac-root .mxac-sibling-wave-mirror .mxac-sibling-wave-row {
  /* As tall as the row above it. */
  height: 74cqh;
  height: round(74cqh, 1px);
  transform: scaleY(-1);
}
.mxac-root .mxac-sibling-wave-mirror::before {
  content: "";
  position: absolute;
  inset: 0 100px auto;
  height: 1px;
  background: var(--mxac-sibling-wave-line);
  opacity: .55;
}
.mxac-root .mxac-sibling-wave-mirror::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(transparent, var(--mxac-sibling-wave-background) 88%);
}
.mxac-root .mxac-sibling-wave-bar {
  position: relative;
  width: 70%;
  height: 100%;
  justify-self: center;
  border-radius: 4cqh 4cqh 0 0;
  background: linear-gradient(
    color-mix(in srgb, var(--mxac-sibling-wave-rest) 82%, #fff),
    var(--mxac-sibling-wave-rest) 30%,
    color-mix(in srgb, var(--mxac-sibling-wave-rest) 55%, var(--mxac-sibling-wave-background))
  );
  will-change: transform;
}
/* One layer per reflected bar instead of two: its light is simply turned down. */
.mxac-root .mxac-sibling-wave-mirror .mxac-sibling-wave-bar {
  background: linear-gradient(
    color-mix(in srgb, currentColor 60%, var(--mxac-sibling-wave-rest)),
    color-mix(in srgb, currentColor 75%, var(--mxac-sibling-wave-rest)) 40%
  );
  will-change: transform, opacity;
}
.mxac-root .mxac-sibling-wave-neon {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(
    color-mix(in srgb, currentColor 42%, #fff),
    color-mix(in srgb, currentColor 78%, #fff) 11%,
    currentColor 28%,
    color-mix(in srgb, currentColor 48%, transparent)
  );
  box-shadow: 0 0 clamp(8px, 3cqw, 34px) color-mix(in srgb, currentColor 78%, transparent);
  will-change: opacity;
}
`,
};

/** Height (0-1) each bar wants, for a crest at `center` with the height `peak`. */
function barLevel(index: number, center: number, peak: number, spread: number): number {
  const distance = (index - center) / (spread * 0.55);
  // Slightly more pointed than a bell curve, so the hovered bar stands out from the next one.
  return REST + (peak - REST) * Math.exp(-(Math.abs(distance) ** 1.6) * 0.5);
}

/** How neon a bar is at a height: only a resting bar is completely dark. */
function glowAt(level: number): number {
  return clamp((level - REST) / 0.5, 0, 1);
}

const mirrorGlowAt = (level: number) => 0.14 + 0.32 * glowAt(level);

/** Even the tallest bar keeps its lower end, and the glow around it, below the floor. */
const shiftAt = (level: number) => `translateY(${((1 - level * 0.92) * 100).toFixed(2)}%)`;

function barColorAt(colors: readonly string[], position: number): string {
  const at = position * (colors.length - 1);
  const first = Math.min(Math.floor(at), Math.max(0, colors.length - 2));
  const from = colors[first]!;
  const to = colors[first + 1] ?? from;
  return `color-mix(in oklab, ${to} ${((at - first) * 100).toFixed(1)}%, ${from})`;
}

/** A row of bars where the hovered one grows tallest and its neighbours follow in a neon wave. */
export function SiblingWave({
  bars = 32,
  colors = DEFAULT_COLORS,
  spread = 6,
  barColor = "#232c45",
  background = "#090c17",
  interactive = true,
  onActiveChange,
  speed,
  paused,
  respectReducedMotion,
  ...rest
}: SiblingWaveProps) {
  const count = toInt(bars, 32, 5, 80);
  const reach = toNumber(spread, 6, 1, 30);
  const palette = colors.length > 0 ? colors : DEFAULT_COLORS;
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const stillCenter = (count - 1) * 0.36;

  const stageRef = useRef<HTMLDivElement>(null);
  const live = useLatest({ count, reach, paused, stopped, onActiveChange });
  const wave = useRef({
    tick: 0,
    /** Bar position the pointer or the keyboard asks for; null when nobody does. */
    wanted: null as number | null,
    idleFor: IDLE_DELAY,
    /** Steps left until a tapped bar is let go; 0 when no tap is waiting. */
    releaseIn: 0,
    center: stillCenter,
    peak: IDLE_HEIGHT,
    levels: [] as number[],
    speeds: [] as number[],
    /** Levels the nodes show now; changes nobody can see are not written. */
    painted: [] as number[],
    active: null as number | null,
  });

  const findRows = () => stageRef.current?.querySelectorAll(".mxac-sibling-wave-row") ?? [];

  const paint = (rows: Iterable<Element>, index: number, level: number) => {
    wave.current.painted[index] = level;
    for (const row of rows) {
      const bar = row.children[index] as HTMLElement | undefined;
      if (!bar) continue;
      bar.style.transform = shiftAt(level);
      const neon = bar.firstElementChild as HTMLElement | null;
      if (neon) neon.style.opacity = glowAt(level).toFixed(2);
      else bar.style.opacity = mirrorGlowAt(level).toFixed(2);
    }
  };

  const step = () => {
    const state = wave.current;
    state.tick += 1;
    if (state.releaseIn > 0) {
      state.releaseIn -= 1;
      if (state.releaseIn === 0) moveTo(null);
    }
    let goal = state.wanted === null ? null : Math.min(state.wanted, count - 1);
    let peak = 1;
    if (goal === null) {
      state.idleFor += 1;
      // The wandering wave sets off from where the pointer left.
      const wander = (count - 1) * (0.5 + 0.42 * Math.sin(state.tick * 0.014 - 0.34));
      goal = state.idleFor > IDLE_DELAY ? wander : state.center;
      peak = IDLE_HEIGHT + 0.08 * Math.sin(state.tick * 0.031);
    }
    const pull = state.wanted === null ? 0.035 : 0.2;
    state.center += (goal - state.center) * pull;
    state.peak += (peak - state.peak) * 0.09;
    const rows = findRows();

    for (let i = 0; i < count; i += 1) {
      const swell = 0.022 * (1 + Math.sin(i * 0.55 - state.tick * 0.045));
      const target = barLevel(i, state.center, state.peak, reach) + swell;
      const level = state.levels[i] ?? REST;
      // A loose spring: bars overshoot a little, which makes the row feel like water.
      const velocity = ((state.speeds[i] ?? 0) + (target - level) * 0.11) * 0.72;
      const next = clamp(level + velocity, 0, 1);
      state.speeds[i] = velocity;
      state.levels[i] = next;
      if (Math.abs(next - (state.painted[i] ?? 0)) > 0.0015) paint(rows, i, next);
    }
  };
  useVisibleLoop(stageRef, step, { moving: !stopped, speed: toNumber(speed, 1, 0, 4) });

  // The markup shows the still wave for the current props; the animation goes on from there.
  // biome-ignore lint/correctness/useExhaustiveDependencies: only these change that markup
  useEffect(() => {
    const state = wave.current;
    state.levels = Array.from({ length: count }, (_, i) =>
      barLevel(i, stillCenter, IDLE_HEIGHT, reach),
    );
    state.speeds = [];
    state.center = stillCenter;
    state.peak = IDLE_HEIGHT;
    const rows = findRows();
    for (let i = 0; i < count; i += 1) paint(rows, i, state.levels[i]!);
    // Someone is on a bar: keep them on it, or on the last one if it is gone.
    if (state.wanted !== null) moveTo(state.wanted);
  }, [count, reach]);

  const moveTo = (position: number | null) => {
    // A paused wave takes no new orders, but it has to notice that the pointer is gone.
    if (live.current.paused && position !== null) return;
    const state = wave.current;
    const center = position === null ? null : clamp(position, 0, count - 1);
    const active = center === null ? null : Math.round(center);
    state.wanted = center;
    state.releaseIn = 0;
    if (center === null) state.idleFor = 0;

    if (live.current.stopped && !live.current.paused) {
      // Reduced motion: no gliding, the bars simply take their new heights.
      state.center = active ?? stillCenter;
      state.peak = active === null ? IDLE_HEIGHT : 1;
      const rows = findRows();
      for (let i = 0; i < count; i += 1) {
        state.levels[i] = barLevel(i, state.center, state.peak, reach);
        paint(rows, i, state.levels[i]!);
      }
    }
    if (active !== null) stageRef.current?.setAttribute("aria-valuenow", String(active + 1));
    if (active !== state.active) {
      state.active = active;
      live.current.onActiveChange?.(active);
    }
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: only needed when it is turned off
  useEffect(() => {
    if (!interactive && wave.current.wanted !== null) moveTo(null);
  }, [interactive]);

  const onPointerLeave = (event: PointerEvent<HTMLDivElement>) => {
    // A tap is over before the wave has even started to rise, so it is kept for a moment.
    if (event.pointerType !== "touch") moveTo(null);
    else if (wave.current.wanted !== null) wave.current.releaseIn = TAP_HOLD;
  };

  const followPointer = (event: PointerEvent<HTMLDivElement>) => {
    const row = event.currentTarget.querySelector(".mxac-sibling-wave-row");
    if (!row) return;
    const rect = row.getBoundingClientRect();
    const position = ((event.clientX - rect.left) / Math.max(1, rect.width)) * count - 0.5;
    // Rests on the hovered bar and hurries across the gaps, so one bar is always the tallest.
    const bar = Math.round(position);
    const off = position - bar;
    moveTo(bar + off * (2 * off) ** 2);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const current = wave.current.active ?? Math.round(wave.current.center);
    const targets: Record<string, number> = {
      ArrowRight: current + 1,
      ArrowUp: current + 1,
      ArrowLeft: current - 1,
      ArrowDown: current - 1,
      PageUp: current + 5,
      PageDown: current - 5,
      Home: 0,
      End: count - 1,
    };
    const target = targets[event.key];
    if (target === undefined) return;
    event.preventDefault();
    moveTo(target);
  };

  const onFocus = (event: FocusEvent<HTMLDivElement>) => {
    if (event.currentTarget.matches(":focus-visible")) moveTo(Math.round(wave.current.center));
  };

  const handlers = interactive
    ? {
        role: "slider",
        tabIndex: 0,
        "aria-label": "Crest of the wave",
        "aria-valuemin": 1,
        "aria-valuemax": count,
        "aria-valuenow": Math.round(stillCenter) + 1,
        onPointerMove: followPointer,
        onPointerDown: followPointer,
        onPointerLeave,
        onPointerCancel: () => moveTo(null),
        onKeyDown,
        onFocus,
        onBlur: () => moveTo(null),
      }
    : undefined;

  const renderRow = (mirrored: boolean) => (
    <div className="mxac-sibling-wave-row">
      {Array.from({ length: count }, (_, i) => {
        const level = barLevel(i, stillCenter, IDLE_HEIGHT, reach);
        const color = barColorAt(palette, i / (count - 1));
        return mirrored ? (
          <div
            key={i}
            className="mxac-sibling-wave-bar"
            style={{ color, transform: shiftAt(level), opacity: mirrorGlowAt(level) }}
          />
        ) : (
          <div key={i} className="mxac-sibling-wave-bar" style={{ transform: shiftAt(level) }}>
            <div className="mxac-sibling-wave-neon" style={{ color, opacity: glowAt(level) }} />
          </div>
        );
      })}
    </div>
  );

  return (
    <EffectRoot
      {...rest}
      defaultHeight={360}
      label="A row of bars that rise in a wave"
      defaultRole={interactive ? "group" : "img"}
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-sibling-wave-bars": count,
        "--mxac-sibling-wave-rest": barColor,
        "--mxac-sibling-wave-line": `linear-gradient(90deg, transparent, ${palette.join(", ")}, transparent)`,
        "--mxac-sibling-wave-background": background,
      }}
    >
      <div
        {...handlers}
        ref={stageRef}
        className={`mxac-sibling-wave${interactive ? " mxac-follows-pointer" : ""}`}
      >
        {renderRow(false)}
        <div className="mxac-sibling-wave-mirror" aria-hidden="true">
          {renderRow(true)}
        </div>
      </div>
    </EffectRoot>
  );
}
