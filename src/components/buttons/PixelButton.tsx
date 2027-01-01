"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import { observeResize } from "../core/observe";
import type { BaseProps, SpeedProps } from "../core/types";
import { clamp, toNumber } from "../core/utils";
import { PixelSurface, type PixelVariant } from "./PixelButtonSurface";

export type { PixelVariant };

export interface PixelButtonItem {
  label: string;
  /** Colour of the lit pixels. */
  color?: string;
  /**
   * - `"trail"`: pixels light up around the pointer and fade out behind it.
   * - `"flood"`: they spread from the pointer until they fill the button.
   * - `"sparkle"`: they glitter all over the button, densest near the pointer.
   */
  variant?: PixelVariant;
  /** Renders a link instead of a button. */
  href?: string;
}

export interface PixelButtonProps extends Omit<BaseProps, "onSelect">, SpeedProps {
  /** The buttons. Pass one item for a single button. */
  items?: readonly PixelButtonItem[];
  /** Pixels from the top to the bottom edge of a button (4–16). @default 8 */
  rows?: number;
  /** Face of the unlit buttons. @default "#1b1a22" */
  buttonColor?: string;
  /** Label on the unlit buttons. @default "#f4f3f8" */
  textColor?: string;
  /** Stage behind the buttons; any CSS background, `"transparent"` too. @default "#0c0b10" */
  background?: string;
  /** Let pixels wander over the buttons until someone uses them. @default true */
  autoPlay?: boolean;
  /** Called when a button is pressed. */
  onSelect?: (item: PixelButtonItem, index: number) => void;
}

const DEFAULT_ITEMS: readonly PixelButtonItem[] = [
  { label: "New game", color: "#ff5a1f", variant: "trail" },
  { label: "Continue", color: "#2aa8ff", variant: "flood" },
  { label: "High scores", color: "#b9f53d", variant: "sparkle" },
];

/** Corners with two square notches, like a sprite. */
const NOTCH =
  "polygon(0 2em, 1em 2em, 1em 1em, 2em 1em, 2em 0, calc(100% - 2em) 0, calc(100% - 2em) 1em, calc(100% - 1em) 1em, calc(100% - 1em) 2em, 100% 2em, 100% calc(100% - 2em), calc(100% - 1em) calc(100% - 2em), calc(100% - 1em) calc(100% - 1em), calc(100% - 2em) calc(100% - 1em), calc(100% - 2em) 100%, 2em 100%, 2em calc(100% - 1em), 1em calc(100% - 1em), 1em calc(100% - 2em), 0 calc(100% - 2em))";

const styles = {
  id: "pixel-button",
  css: `
.mxac-root .mxac-pixel-button {
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  display: flex;
  flex-wrap: wrap;
  /* The side padding leaves room for exactly --cols buttons, so a short last row is centred. */
  justify-content: center;
  align-content: safe center;
  padding: 1em max(1.4em, calc((100cqw - (var(--mxac-pixel-button-cols) * (var(--mxac-pixel-button-unit) + 2.4) - 2.4) * 1em) / 2 - 1px));
  --mxac-pixel-button-width: calc((100% - (var(--mxac-pixel-button-cols) - 1) * 2.4em) / var(--mxac-pixel-button-cols) - 0.1px);
  gap: 2em 2.4em;
  overflow: auto;
  scrollbar-width: none;
  background: var(--mxac-pixel-button-background);
  font-family: ui-monospace, "Cascadia Mono", "SF Mono", Menlo, Consolas, "Liberation Mono", monospace;
  font-size: clamp(11px, min(100cqw / ((var(--mxac-pixel-button-unit) + 2.4) * var(--mxac-pixel-button-cols) + 1), 8cqh, 80cqh / (5.8 * var(--mxac-pixel-button-rows))), 32px);
}
/* Reduced motion gives everything a 0.01ms transition; a font size caught in one would be
   measured at its old value when the label is copied to the canvas. */
.mxac-root .mxac-pixel-button,
.mxac-root .mxac-pixel-button-item,
.mxac-root .mxac-pixel-button-label,
.mxac-root .mxac-pixel-button-text {
  transition: none;
}
.mxac-root .mxac-pixel-button-item {
  position: relative;
  display: block;
  flex: none;
  box-sizing: border-box;
  width: min(var(--mxac-pixel-button-unit) * 1em, var(--mxac-pixel-button-width));
  height: 3.8em;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: none;
  appearance: none;
  color: var(--mxac-pixel-button-ink);
  font: inherit;
  text-align: center;
  text-decoration: none;
  cursor: pointer;
  outline: 0 solid transparent;
  outline-offset: 0.5em;
  -webkit-tap-highlight-color: transparent;
  -webkit-user-select: none;
  user-select: none;
}
.mxac-root .mxac-pixel-button-item:focus-visible {
  outline: 0.14em solid var(--mxac-pixel-button-color);
}
.mxac-root .mxac-pixel-button-item:active :is(.mxac-pixel-button-frame, .mxac-pixel-button-label, .mxac-pixel-button-canvas) {
  transform: translateY(0.14em);
}
.mxac-root .mxac-pixel-button-frame,
.mxac-root .mxac-pixel-button-frame::before {
  position: absolute;
  inset: 0;
  display: block;
  /* The notches are measured in em. */
  font-size: 0.16em;
  background: color-mix(in srgb, var(--mxac-pixel-button-color) 46%, var(--mxac-pixel-button-face));
  clip-path: ${NOTCH};
  transition: background 200ms linear;
}
.mxac-root .mxac-pixel-button-frame::before {
  content: "";
  inset: 1em;
  font-size: 1em;
  background: var(--mxac-pixel-button-face);
}
.mxac-root .mxac-pixel-button-item:is(:hover, :focus-visible) .mxac-pixel-button-frame {
  background: var(--mxac-pixel-button-color);
}
.mxac-root .mxac-pixel-button-label {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 0.9em;
  font-weight: 700;
  line-height: 1.2;
  white-space: normal;
}
.mxac-root .mxac-pixel-button-text {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-height: 1.12;
  /* Keeps the clipping clear of descenders and accents without moving the label. */
  margin: -0.14em -0.06em;
  padding: 0.14em 0.06em;
  overflow-wrap: anywhere;
  text-wrap: balance;
  font-size: 1.3em;
  letter-spacing: 0.01em;
}
.mxac-root .mxac-pixel-button-item[data-mxac-pixel-button-long] .mxac-pixel-button-text {
  font-size: 1em;
}
/* Reaches past the button: a few pixels escape over its edge. */
.mxac-root .mxac-pixel-button-canvas {
  position: absolute;
  display: block;
  max-width: none;
  pointer-events: none;
}
@container (max-width: 540px) or (max-aspect-ratio: 1/1) {
  .mxac-root .mxac-pixel-button {
    padding-inline: max(1.4em, calc((100cqw - (var(--mxac-pixel-button-narrow-cols) * (var(--mxac-pixel-button-unit) + 1.8) - 1.8) * 1em) / 2 - 1px));
    --mxac-pixel-button-width: calc((100% - (var(--mxac-pixel-button-narrow-cols) - 1) * 1.8em) / var(--mxac-pixel-button-narrow-cols) - 0.1px);
    gap: clamp(0.8em, 4cqh, 1.6em) 1.8em;
    font-size: clamp(11px, min(92cqw / ((var(--mxac-pixel-button-unit) + 1.8) * var(--mxac-pixel-button-narrow-cols)), 88cqh / (4.1 * var(--mxac-pixel-button-narrow-rows))), 30px);
  }
  .mxac-root .mxac-pixel-button-item {
    height: 3.1em;
  }
}
@container (max-aspect-ratio: 3/4) {
  .mxac-root .mxac-pixel-button {
    gap: 2em 1.8em;
    font-size: clamp(11px, min(90cqw / ((var(--mxac-pixel-button-unit) + 1.8) * var(--mxac-pixel-button-narrow-cols)), 86cqh / (6 * var(--mxac-pixel-button-narrow-rows))), 34px);
  }
  .mxac-root .mxac-pixel-button-item {
    height: 4em;
  }
}
`,
};

/** Steps one button is played for, and the rest before the next one. */
const PLAY_STEPS = 130;
const REST_STEPS = 50;
/** About four seconds without input before the automatic motion comes back. */
const QUIET_STEPS = 240;
/** Widest a button gets, in em. */
const MAX_UNIT = 19;

/** Dark, notched buttons whose face lights up as a flickering mosaic of square pixels. */
export function PixelButton({
  items = DEFAULT_ITEMS,
  rows = 8,
  buttonColor = "#1b1a22",
  textColor = "#f4f3f8",
  background = "#0c0b10",
  autoPlay = true,
  speed = 1,
  onSelect,
  paused,
  respectReducedMotion,
  ...rest
}: PixelButtonProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const surfacesRef = useRef<PixelSurface[]>([]);
  const play = useRef({ tick: 0, quiet: 0 });
  const speedValue = toNumber(speed, 1, 0, 4);
  const stopped = useMotionPaused(paused, respectReducedMotion) || speedValue === 0;
  const rowCount = Math.round(toNumber(rows, 8, 4, 16));
  const live = useLatest({ stopped });

  const count = Math.max(1, items.length);
  const cols = count === 4 ? 2 : Math.min(3, count);
  // All buttons get the width, in em, that the longest label needs. Past the cap a label wraps
  // in smaller type instead of shrinking every other button.
  const needs = items.map((item) => item.label.length * 0.76 + 2.6);
  const unit = clamp(Math.max(0, ...needs), 10.5, MAX_UNIT);
  const narrowCols = count > 4 && unit < 13 ? 2 : 1;

  // The surfaces live as long as the button elements; this keeps their settings current.
  const sync = useLatest(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const before = surfacesRef.current;
    surfacesRef.current = Array.from(stage.children, (node, index) => {
      const button = node as HTMLElement;
      const surface =
        before.find((candidate) => candidate.button === button) ?? new PixelSurface(button);
      const item = items[index];
      const wasLit = !surface.dark;
      const changed = surface.configure({
        label: item?.label ?? "",
        color: item?.color ?? "#ff5a1f",
        variant: item?.variant ?? "trail",
        rows: rowCount,
        face: buttonColor,
        ink: textColor,
      });
      if (changed && stopped) {
        if (surface.held) surface.fillStill();
        // Stopped in mid-play it keeps its pixels, unless a new grid has just dropped them.
        else if (surface.dark && (wasLit || surface.posed)) surface.pose();
      }
      return surface;
    });
  });

  // On every render, as any of them may carry new settings; configure() skips unchanged ones.
  useEffect(() => sync.current());

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    // A frame later: during the observer's callback Chrome still reports the buttons at the
    // size their container units gave them before the resize.
    let resizeFrame = 0;
    const stopResize = observeResize(stage, () => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => sync.current());
    });

    const surfaceOf = (event: Event) => {
      const button = (event.target as Element).closest(".mxac-pixel-button-item");
      return surfacesRef.current.find((surface) => surface.button === button);
    };
    const touch = () => {
      if (play.current.quiet === 0) for (const surface of surfacesRef.current) surface.auto = false;
      play.current.quiet = QUIET_STEPS;
    };
    const settle = (surface: PixelSurface) => {
      if (!live.current.stopped) return;
      if (surface.held) surface.fillStill();
      else if (surface.posed) surface.pose();
      else surface.clear();
    };

    const onPointer = (event: PointerEvent) => {
      touch();
      const surface = surfaceOf(event);
      if (!surface) return;
      const entered = !surface.hovered;
      surface.hover(event);
      if (event.type === "pointerdown") surface.burst(event);
      if (entered) settle(surface);
    };
    const onOut = (event: PointerEvent) => {
      const surface = surfaceOf(event);
      if (!surface || surface.button.contains(event.relatedTarget as Node | null)) return;
      surface.hovered = false;
      settle(surface);
    };
    const onFocus = (event: FocusEvent) => {
      const surface = surfaceOf(event);
      if (!surface) return;
      touch();
      surface.focused = event.type === "focusin" && surface.button.matches(":focus-visible");
      settle(surface);
    };
    const onClick = (event: MouseEvent) => {
      // detail is 0 when the click comes from the keyboard; pointers burst on press.
      if (event.detail === 0) surfaceOf(event)?.burst();
    };

    const events = new AbortController();
    const { signal } = events;
    stage.addEventListener("pointerover", onPointer, { signal });
    stage.addEventListener("pointermove", onPointer, { signal });
    stage.addEventListener("pointerdown", onPointer, { signal });
    stage.addEventListener("pointerout", onOut, { signal });
    stage.addEventListener("focusin", onFocus, { signal });
    stage.addEventListener("focusout", onFocus, { signal });
    stage.addEventListener("click", onClick, { signal });
    return () => {
      events.abort();
      stopResize();
      cancelAnimationFrame(resizeFrame);
      surfacesRef.current = [];
    };
  }, [live, sync]);

  const step = () => {
    const surfaces = surfacesRef.current;
    const state = play.current;
    const inUse = surfaces.some((surface) => surface.held);
    if (state.quiet > 0 && !inUse) state.quiet -= 1;

    if (autoPlay && state.quiet === 0 && !inUse && surfaces.length > 0) {
      const beat = PLAY_STEPS + REST_STEPS;
      const turn = Math.floor(state.tick / beat);
      const time = state.tick % beat;
      const surface = surfaces[turn % surfaces.length]!;
      surface.auto = time < PLAY_STEPS;
      if (surface.auto) surface.wander(time / PLAY_STEPS);
      state.tick += 1;
    }
    for (const surface of surfaces) surface.step();
  };
  useVisibleLoop(stageRef, step, { moving: !stopped, speed: speedValue });

  // A still component shows a finished mosaic, unless it was stopped in the middle of one.
  useEffect(() => {
    const surfaces = surfacesRef.current;
    if (!autoPlay) {
      for (const surface of surfaces) {
        surface.auto = false;
        surface.posed = false;
        if (stopped && !surface.held) surface.clear();
      }
      return;
    }
    if (!stopped) return;
    if (surfaces.every((surface) => surface.dark)) for (const surface of surfaces) surface.pose();
    // So that it comes back after a visit by the pointer.
    for (const surface of surfaces) if (!surface.dark && !surface.held) surface.posed = true;
  }, [stopped, autoPlay]);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={340}
      label={count > 1 ? "Pixel buttons" : "Pixel button"}
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-pixel-button-background": background,
        "--mxac-pixel-button-face": buttonColor,
        "--mxac-pixel-button-ink": textColor,
        "--mxac-pixel-button-unit": unit,
        "--mxac-pixel-button-cols": cols,
        "--mxac-pixel-button-rows": Math.ceil(count / cols),
        "--mxac-pixel-button-narrow-cols": narrowCols,
        "--mxac-pixel-button-narrow-rows": Math.ceil(count / narrowCols),
      }}
    >
      <div className="mxac-pixel-button" ref={stageRef}>
        {items.map((item, index) => {
          const shared = {
            className: "mxac-pixel-button-item mxac-follows-pointer",
            "data-mxac-pixel-button-long": needs[index]! > MAX_UNIT ? "" : undefined,
            onClick: () => onSelect?.(item, index),
            style: { "--mxac-pixel-button-color": item.color ?? "#ff5a1f" } as CSSProperties,
          };
          const content = (
            <>
              <span className="mxac-pixel-button-frame" aria-hidden="true" />
              <span className="mxac-pixel-button-label">
                <span className="mxac-pixel-button-text">{item.label}</span>
              </span>
              <canvas className="mxac-pixel-button-canvas" />
            </>
          );
          return item.href ? (
            <a {...shared} key={index} href={item.href}>
              {content}
            </a>
          ) : (
            <button {...shared} key={index} type="button">
              {content}
            </button>
          );
        })}
      </div>
    </EffectRoot>
  );
}
