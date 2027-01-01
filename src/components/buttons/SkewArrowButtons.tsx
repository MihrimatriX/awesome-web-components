"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { clamp, toNumber } from "../core/utils";
import { styles } from "./SkewArrowButtonsStyles";

export interface SkewArrowButtonsProps extends BaseProps {
  /** Current value, when the parent controls it. Pair it with `onValueChange`. */
  value?: number;
  /** Starting value when the component keeps its own state. @default 60 */
  defaultValue?: number;
  /** Called with the new value after a press, a hold-to-repeat tick or an arrow key. */
  onValueChange?: (value: number) => void;
  /** Called when the green button raises the value. */
  onIncrement?: (value: number) => void;
  /** Called when the red button lowers the value. */
  onDecrement?: (value: number) => void;
  /** Lowest value. Use `-Infinity` for no limit. @default 0 */
  min?: number;
  /** Highest value. Use `Infinity` for no limit. @default 100 */
  max?: number;
  /** How much one press changes the value. Decimals are fine. @default 1 */
  step?: number;
  /** Small caption above the number; also its accessible name. @default "Level" */
  label?: string;
  /** Light of the up button. @default "#1dff5a" */
  upColor?: string;
  /** Light of the down button. @default "#ff2b3d" */
  downColor?: string;
}

type Direction = "up" | "down";

const TICKS = 20;
const HOLD_DELAY = 380;
const HOLD_INTERVAL = 75;
const DIGITS = "0123456789";

function decimals(value: number): number {
  const [mantissa = "", exponent = "0"] = String(value).split("e");
  return clamp((mantissa.split(".")[1]?.length ?? 0) - Number(exponent), 0, 8);
}

const limit = (value: number | undefined, fallback: number) =>
  value === Infinity || value === -Infinity ? value : toNumber(value, fallback);

/** Two bevelled, skewed keys with a lit green up and red down arrow, and the number they change. */
export function SkewArrowButtons({
  value,
  defaultValue = 60,
  onValueChange,
  onIncrement,
  onDecrement,
  min,
  max,
  step,
  label = "Level",
  upColor = "#1dff5a",
  downColor = "#ff2b3d",
  paused,
  respectReducedMotion,
  ...rest
}: SkewArrowButtonsProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const low = limit(min, 0);
  const high = Math.max(low, limit(max, 100));
  const stepSize = Math.abs(toNumber(step, 1)) || 1;
  const [inner, setInner] = useState(() => toNumber(defaultValue, 60));
  const current = clamp(toNumber(value, inner), low, high);
  // Shows every decimal the value can have, whether it comes from the step, a limit or the start.
  const precision = Math.max(
    decimals(stepSize),
    Number.isFinite(low) ? decimals(low) : 0,
    Number.isFinite(high) ? decimals(high) : 0,
    decimals(current),
  );
  const numberRef = useRef<HTMLDivElement>(null);
  const upRef = useRef<HTMLButtonElement>(null);
  const downRef = useRef<HTMLButtonElement>(null);
  const hold = useRef({ timer: 0, repeated: false });

  const change = (next: number, direction: Direction) => {
    const rounded = Number(clamp(next, low, high).toFixed(precision));
    if (rounded === current) return;
    setInner(rounded);
    onValueChange?.(rounded);
    (direction === "up" ? onIncrement : onDecrement)?.(rounded);
  };
  const stepBy = useLatest((direction: Direction, times = 1) =>
    change(current + (direction === "up" ? stepSize : -stepSize) * times, direction),
  );

  const endHold = () => window.clearTimeout(hold.current.timer);
  useEffect(() => {
    const held = hold.current;
    return () => window.clearTimeout(held.timer);
  }, []);

  const startHold = (direction: Direction) => (event: PointerEvent) => {
    if (event.button !== 0) return;
    endHold();
    hold.current.repeated = false;
    const repeat = () => {
      hold.current.repeated = true;
      stepBy.current(direction);
      hold.current.timer = window.setTimeout(repeat, HOLD_INTERVAL);
    };
    hold.current.timer = window.setTimeout(repeat, HOLD_DELAY);
  };
  const press = (direction: Direction) => (event: MouseEvent) => {
    // The click that ends a hold must not count once more. Keyboard clicks have detail 0.
    if (!hold.current.repeated || event.detail === 0) stepBy.current(direction);
    hold.current.repeated = false;
  };

  // The number flashes in the colour of the direction it moved in.
  const previous = useRef(current);
  useEffect(() => {
    const direction = current - previous.current;
    previous.current = current;
    if (!direction || stopped) return;
    const color = direction > 0 ? upColor : downColor;
    numberRef.current?.animate?.(
      [{ color, textShadow: `0 0 0.35em ${color}` }, { textShadow: "0 0 0.35em transparent" }],
      { duration: 650, easing: "cubic-bezier(0.3, 0, 0.3, 1)" },
    );
  }, [current, stopped, upColor, downColor]);

  const releaseKeys = () => {
    upRef.current?.removeAttribute("data-pressed");
    downRef.current?.removeAttribute("data-pressed");
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const big = event.key.startsWith("Page");
    if (event.key === "ArrowUp" || event.key === "ArrowRight" || event.key === "PageUp") {
      upRef.current?.setAttribute("data-pressed", "");
      stepBy.current("up", big ? 10 : 1);
    } else if (event.key === "ArrowDown" || event.key === "ArrowLeft" || event.key === "PageDown") {
      downRef.current?.setAttribute("data-pressed", "");
      stepBy.current("down", big ? 10 : 1);
    } else if (event.key === "Home" && Number.isFinite(low)) change(low, "down");
    else if (event.key === "End" && Number.isFinite(high)) change(high, "up");
    else return;
    event.preventDefault();
  };

  const text = current.toFixed(precision);
  const bounded = Number.isFinite(low) && Number.isFinite(high) && high > low;
  const lit = bounded ? Math.round(((current - low) / (high - low)) * TICKS) : 0;

  const key = (direction: Direction) => {
    const up = direction === "up";
    const shape = up ? "M16 7 28 26H4Z" : "M16 25 28 6H4Z";
    return (
      <button
        ref={up ? upRef : downRef}
        type="button"
        className="mxac-skew-arrow-buttons-key"
        data-direction={direction}
        aria-label={`${up ? "Increase" : "Decrease"} ${label}`.trim()}
        aria-disabled={up ? current >= high : current <= low}
        style={
          {
            "--mxac-skew-arrow-buttons-light": `var(--mxac-skew-arrow-buttons-${direction})`,
          } as CSSProperties
        }
        onPointerDown={startHold(direction)}
        onPointerUp={endHold}
        onPointerLeave={endHold}
        onPointerCancel={endHold}
        onContextMenu={(event) => event.preventDefault()}
        onClick={press(direction)}
      >
        <span className="mxac-skew-arrow-buttons-cap">
          <svg className="mxac-skew-arrow-buttons-arrow" viewBox="0 0 32 32" aria-hidden="true">
            <path className="mxac-skew-arrow-buttons-halo" d={shape} />
            <path d={shape} />
            <path className="mxac-skew-arrow-buttons-core" d={shape} />
          </svg>
        </span>
      </button>
    );
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={320}
      label="Number control with an up and a down button"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-skew-arrow-buttons-up": upColor,
        "--mxac-skew-arrow-buttons-down": downColor,
      }}
    >
      <div className="mxac-skew-arrow-buttons">
        <div className="mxac-skew-arrow-buttons-plate">
          {key("up")}
          <div
            className="mxac-skew-arrow-buttons-display"
            role="spinbutton"
            tabIndex={0}
            aria-label={label || "Value"}
            aria-valuenow={current}
            aria-valuetext={text}
            aria-valuemin={Number.isFinite(low) ? low : undefined}
            aria-valuemax={Number.isFinite(high) ? high : undefined}
            onKeyDown={onKeyDown}
            onKeyUp={releaseKeys}
            onBlur={releaseKeys}
          >
            <span className="mxac-skew-arrow-buttons-label">{label}</span>
            <div
              ref={numberRef}
              className="mxac-skew-arrow-buttons-number"
              aria-hidden="true"
              style={{ "--mxac-skew-arrow-buttons-length": text.length } as CSSProperties}
            >
              {Array.from(text, (char, index) => {
                const place = text.length - index;
                const digit = DIGITS.indexOf(char);
                // Keyed from the right, so the ones column stays the ones column at 99 to 100.
                if (digit < 0) return <span key={`${char}${place}`}>{char}</span>;
                return (
                  <span className="mxac-skew-arrow-buttons-digit" key={place}>
                    <span
                      className="mxac-skew-arrow-buttons-strip"
                      style={{ "--mxac-skew-arrow-buttons-digit": digit } as CSSProperties}
                    >
                      {Array.from(DIGITS, (each) => (
                        <span key={each}>{each}</span>
                      ))}
                    </span>
                  </span>
                );
              })}
            </div>
            {bounded ? (
              <div className="mxac-skew-arrow-buttons-ticks" aria-hidden="true">
                {Array.from({ length: TICKS }, (_, index) => (
                  <span
                    className="mxac-skew-arrow-buttons-tick"
                    data-lit={index < lit || undefined}
                    key={index}
                    style={
                      {
                        "--mxac-skew-arrow-buttons-mix": `${(index / (TICKS - 1)) * 100}%`,
                      } as CSSProperties
                    }
                  />
                ))}
              </div>
            ) : null}
          </div>
          {key("down")}
        </div>
      </div>
    </EffectRoot>
  );
}
