"use client";

import { type CSSProperties, type PointerEvent, useEffect, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { clamp, seededRandom, toNumber } from "../core/utils";
import { PRESSED, styles } from "./AquaButtonStyles";

export interface AquaButtonItem {
  label: string;
  /** Colour of the gel: any CSS colour. Taken from the default set if left out. */
  tint?: string;
  /** Renders a link instead of a button. */
  href?: string;
  /** Called on click, tap, Enter or Space. */
  onPress?: () => void;
}

export interface AquaButtonProps extends BaseProps {
  /** The buttons, in reading order. Pass one item for a single button. */
  buttons?: readonly AquaButtonItem[];
  /** One tint for every button that has none of its own. */
  tint?: string;
  /** Strength of the rippling light inside the gel and in the shadows (0–1). @default 0.8 */
  caustics?: number;
  /** How far a press squashes the drop (0–1). @default 0.6 */
  squash?: number;
  /** Colour of the pale table. @default "#eef2f6" */
  background?: string;
  /** Press the buttons one after another until someone uses them. @default true */
  autoPlay?: boolean;
}

const DEFAULT_TINTS = ["#1fa9ff", "#ff5f8d", "#18cfa4"] as const;
const DEFAULT_BUTTONS: readonly AquaButtonItem[] = [
  { label: "Dive in" },
  { label: "Refresh" },
  { label: "Splash" },
];

/** A tap can be shorter than a frame; the drop stays down long enough to be seen. */
const MIN_PRESS_MS = 150;
const BUBBLES = 4;

/** Each button gets its own set, the same on the server and in the browser. */
function bubbles(seed: number) {
  const random = seededRandom(seed * 97 + 5);
  return Array.from({ length: BUBBLES }, (_, index) => {
    const time = 3.4 + random() * 3;
    return {
      "--mxac-aqua-button-left": `${Math.round(8 + ((index + random() * 0.8) / BUBBLES) * 84)}%`,
      "--mxac-aqua-button-size": `${(0.16 + random() * 0.26).toFixed(2)}em`,
      "--mxac-aqua-button-time": `${time.toFixed(2)}s`,
      "--mxac-aqua-button-delay": `${(-random() * time).toFixed(2)}s`,
    } as CSSProperties;
  });
}

/** Glossy pills of wet, clear gel with rippling light inside; they squash like a drop when pressed. */
export function AquaButton({
  buttons = DEFAULT_BUTTONS,
  tint,
  caustics = 0.8,
  squash = 0.6,
  background = "#eef2f6",
  autoPlay = true,
  paused,
  respectReducedMotion,
  ...rest
}: AquaButtonProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const stageRef = useRef<HTMLDivElement>(null);
  const timers = useRef(new Map<Element, ReturnType<typeof setTimeout>>());
  const turn = useRef(0);
  const [used, setUsed] = useState(false);
  const count = Math.max(1, buttons.length);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const timer of pending.values()) clearTimeout(timer);
    };
  }, []);

  const press = (button: Element | undefined, ms = MIN_PRESS_MS) => {
    if (!button) return;
    clearTimeout(timers.current.get(button));
    button.setAttribute(PRESSED, "");
    timers.current.set(
      button,
      setTimeout(() => button.removeAttribute(PRESSED), ms),
    );
  };

  const items = () =>
    Array.from(stageRef.current?.querySelectorAll(".mxac-aqua-button-item") ?? []);

  const aim = (item: Element, x: number) => {
    const style = (item as HTMLElement).style;
    style.setProperty("--mxac-aqua-button-x", x.toFixed(3));
    // The reflection follows the curve of the pill: lower towards the ends.
    style.setProperty("--mxac-aqua-button-x2", (x * x).toFixed(3));
  };

  // The lamp wanders from side to side, and the drops are pressed in turn.
  useDemoTimer(
    stageRef,
    () => {
      const step = turn.current;
      turn.current += 1;
      const all = items();
      const side = step % 2 === 0 ? 0.55 : -0.45;
      for (const item of all) aim(item, side);
      press(all[step % count]?.querySelector(".mxac-aqua-button") ?? undefined, 190);
    },
    { playing: autoPlay && !used && !stopped, everyMs: 1700, firstMs: 1100 },
  );

  const followPointer = (event: PointerEvent<HTMLDivElement>) => {
    setUsed(true);
    const reach = Math.max(1, event.currentTarget.clientWidth * 0.42);
    for (const item of items()) {
      const rect = item.getBoundingClientRect();
      aim(item, clamp((event.clientX - rect.left - rect.width / 2) / reach, -1, 1));
    }
  };

  const cols = Math.min(count, count === 4 ? 4 : 3);
  const midCols = Math.min(count, 2);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={340}
      label="Glossy gel buttons"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-aqua-button-bg": background,
        "--mxac-aqua-button-caustics": toNumber(caustics, 0.8, 0, 1),
        "--mxac-aqua-button-squash": toNumber(squash, 0.6, 0, 1),
        "--mxac-aqua-button-cols": cols,
        "--mxac-aqua-button-rows": Math.ceil(count / cols),
        "--mxac-aqua-button-cols-mid": midCols,
        "--mxac-aqua-button-rows-mid": Math.ceil(count / midCols),
        "--mxac-aqua-button-count": count,
      }}
    >
      <div
        className="mxac-aqua-button-stage mxac-follows-pointer"
        ref={stageRef}
        onPointerMove={followPointer}
        onPointerDown={followPointer}
      >
        <span className="mxac-aqua-button-table" aria-hidden="true" />
        {buttons.map((button, index) => {
          const shared = {
            className: "mxac-aqua-button",
            onPointerDown: (event: PointerEvent) => press(event.currentTarget),
            onClick: (event: { currentTarget: Element; detail: number }) => {
              // Enter and Space: the keyboard has no pointerdown to show.
              if (event.detail === 0) press(event.currentTarget);
              button.onPress?.();
            },
            onFocus: () => setUsed(true),
            children: (
              <span className="mxac-aqua-button-drop">
                <span className="mxac-aqua-button-water" />
                <span className="mxac-aqua-button-exit" />
                {bubbles(index + 1).map((bubble, at) => (
                  <span className="mxac-aqua-button-bubble" key={at} style={bubble} />
                ))}
                <span className="mxac-aqua-button-shine" />
                <span className="mxac-aqua-button-glint" />
                <span className="mxac-aqua-button-label">{button.label}</span>
              </span>
            ),
          };
          return (
            <div
              className="mxac-aqua-button-item"
              key={index}
              style={
                {
                  "--mxac-aqua-button-tint":
                    button.tint ?? tint ?? DEFAULT_TINTS[index % DEFAULT_TINTS.length],
                  // No two buttons show the same piece of water.
                  "--mxac-aqua-button-phase": `${-((index * 4.1) % 15).toFixed(1)}s`,
                } as CSSProperties
              }
            >
              <span className="mxac-aqua-button-shadow" aria-hidden="true" />
              {button.href === undefined ? (
                <button type="button" {...shared} />
              ) : (
                <a href={button.href} {...shared} />
              )}
            </div>
          );
        })}
      </div>
    </EffectRoot>
  );
}
