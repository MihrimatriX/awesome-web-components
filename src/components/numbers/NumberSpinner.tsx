"use client";

import {
  type CSSProperties,
  Fragment,
  type KeyboardEvent,
  memo,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused } from "../core/hooks";
import { observeResize } from "../core/observe";
import type { BaseProps } from "../core/types";
import { clamp, cx, toNumber } from "../core/utils";
import { numberSpinnerStyles } from "./NumberSpinnerStyles";

export interface NumberSpinnerItem {
  /** Name under the pill, also read out by screen readers. */
  label: string;
  /** Fill colour. Falls back to a built-in palette. */
  color?: string;
  /** Overrides the component's `min` for this pill. */
  min?: number;
  /** Overrides the component's `max` for this pill. */
  max?: number;
  /** Overrides the component's `step` for this pill. */
  step?: number;
}

export interface NumberSpinnerProps extends Omit<BaseProps, "defaultValue"> {
  /** One pill per entry. */
  items?: readonly NumberSpinnerItem[];
  /** Controlled values, one per item. */
  value?: readonly number[];
  /** Starting values when uncontrolled. Missing ones start at their minimum. */
  defaultValue?: readonly number[];
  /** Called with all values and the index of the one that changed. */
  onValueChange?: (value: number[], index: number) => void;
  /** Smallest value. @default 0 */
  min?: number;
  /** Largest value. @default 100 */
  max?: number;
  /** Distance between two values; decimals are fine. @default 1 */
  step?: number;
  /** Turn off all input. @default false */
  disabled?: boolean;
}

const DEFAULT_ITEMS: readonly NumberSpinnerItem[] = [
  { label: "Bass", color: "#22e6a8" },
  { label: "Mid", color: "#4d9dff" },
  { label: "Treble", color: "#ff4d7e" },
];
const DEFAULT_VALUES = [36, 58, 82];
const PALETTE = ["#22e6a8", "#4d9dff", "#ff4d7e", "#ffb52e", "#b57bff"];

const HOLD_DELAY_MS = 420;
const REPEAT_START_MS = 110;
const REPEAT_MIN_MS = 28;

interface Range {
  min: number;
  max: number;
  step: number;
  decimals: number;
}

function countDecimals(value: number): number {
  const [, fraction = "", exponent = "0"] = /(?:\.(\d+))?(?:e([+-]?\d+))?$/.exec(`${value}`) ?? [];
  return clamp(fraction.length - Number(exponent), 0, 6);
}

function toRange(min: unknown, max: unknown, step: unknown): Range {
  const low = toNumber(min, 0);
  const size = Math.abs(toNumber(step, 1)) || 1;
  const decimals = Math.max(countDecimals(size), countDecimals(low));
  // A maximum finer than the numbers shown would read as more than it is.
  const scale = 10 ** decimals;
  const high = Math.floor(toNumber(max, 100) * scale + 1e-6) / scale;
  return { min: low, max: Math.max(low, high), step: size, decimals };
}

/** Nearest allowed value; rounding removes the 0.30000000000000004 kind of noise. */
function snap(value: number, { min, max, step, decimals }: Range): number {
  const stepped = min + Math.round((value - min) / step) * step;
  return Number(clamp(stepped, min, max).toFixed(decimals));
}

interface OdometerProps {
  value: number;
  range: Range;
}

/**
 * One rolling strip per digit. Each strip gets the running count of its place (123 is
 * 123 ones, 12 tens, 1 hundred) and CSS wraps it every ten, so 9 rolls on to 0.
 */
function Odometer({ value, range }: OdometerProps) {
  const scale = 10 ** range.decimals;
  const whole = Math.round(Math.abs(value) * scale);
  const largest = Math.round(Math.max(Math.abs(range.min), Math.abs(range.max)) * scale);
  const places = Math.max(`${largest}`.length, range.decimals + 1);

  return (
    <span
      className="mxac-number-spinner-number"
      aria-hidden="true"
      style={
        {
          "--mxac-number-spinner-chars":
            places + (range.decimals > 0 ? 0.4 : 0) + (range.min < 0 ? 1.1 : 0),
        } as CSSProperties
      }
    >
      <span className="mxac-number-spinner-sign" data-hidden={value >= 0 || undefined}>
        {"\u2212"}
      </span>
      {Array.from({ length: places }, (_, index) => {
        const place = places - 1 - index;
        const count = Math.floor(whole / 10 ** place);
        return (
          <Fragment key={place}>
            <span
              className="mxac-number-spinner-digit"
              data-hidden={(count === 0 && place > range.decimals) || undefined}
            >
              <span
                className="mxac-number-spinner-strip"
                style={{ "--mxac-number-spinner-count": count } as CSSProperties}
              >
                {"0\n1\n2\n3\n4\n5\n6\n7\n8\n9\n0"}
              </span>
            </span>
            {place > 0 && place === range.decimals ? <span>.</span> : null}
          </Fragment>
        );
      })}
    </span>
  );
}

interface SpinnerProps {
  index: number;
  label: string;
  color: string;
  value: number;
  min: number;
  max: number;
  step: number;
  decimals: number;
  disabled: boolean;
  onChange: (index: number, value: number) => void;
}

/** Memoised: dragging one pill leaves the others alone. */
const Spinner = memo(function Spinner(props: SpinnerProps) {
  const { index, label, color, value, disabled } = props;
  const { min, max, step, decimals } = props;
  const range: Range = { min, max, step, decimals };
  const live = useLatest({ ...props, range });

  const pillRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pressed = useRef(false);
  /** Distance from the pointer to the middle of the thumb, kept while dragging. */
  const grabOffset = useRef<number | null>(null);

  const stopHold = useCallback(() => clearTimeout(holdTimer.current), []);
  useEffect(() => stopHold, [stopHold]);

  // Flat boxes lay the pill down (a container query does that), and the slider has to say so.
  useEffect(() => {
    const pill = pillRef.current;
    if (!pill) return undefined;
    return observeResize(pill, () => {
      const flat = pill.offsetWidth > pill.offsetHeight;
      thumbRef.current?.setAttribute("aria-orientation", flat ? "horizontal" : "vertical");
    });
  }, []);

  const change = (next: number) => {
    const now = live.current;
    const snapped = snap(next, now.range);
    if (!now.disabled && snapped !== now.value) now.onChange(now.index, snapped);
  };
  /** Lands on the next allowed value even from one between two steps, like an uneven maximum. */
  const stepBy = (steps: number) => {
    const { value: current, range: limits } = live.current;
    const at = (current - limits.min) / limits.step;
    const from = steps > 0 ? Math.floor(at + 1e-6) : Math.ceil(at - 1e-6);
    change(limits.min + (from + steps) * limits.step);
  };

  const startHold = (event: ReactPointerEvent, direction: 1 | -1) => {
    if (event.button !== 0 || disabled) return;
    // Keep focus on the slider, where the arrow keys work.
    event.preventDefault();
    thumbRef.current?.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    pressed.current = true;
    stepBy(direction);

    let delay = REPEAT_START_MS;
    const repeat = () => {
      const { value: current, range: limits } = live.current;
      if (current === (direction > 0 ? limits.max : limits.min)) return;
      stepBy(direction);
      delay = Math.max(REPEAT_MIN_MS, delay * 0.9);
      holdTimer.current = setTimeout(repeat, delay);
    };
    stopHold();
    holdTimer.current = setTimeout(repeat, HOLD_DELAY_MS);
  };

  // Screen readers and voice control click without a pointerdown.
  const clickStep = (direction: 1 | -1) => {
    if (!pressed.current) stepBy(direction);
    pressed.current = false;
  };

  const startDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const thumb = thumbRef.current;
    if (event.button !== 0 || disabled || !thumb) return;
    event.preventDefault();
    thumb.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    pillRef.current?.toggleAttribute("data-dragging", true);

    const onThumb = event.target instanceof Node && thumb.contains(event.target);
    const box = thumb.getBoundingClientRect();
    const track = event.currentTarget.getBoundingClientRect();
    const flat = track.width > track.height;
    const middle = flat ? box.left + box.width / 2 : box.top + box.height / 2;
    grabOffset.current = onThumb ? middle - (flat ? event.clientX : event.clientY) : 0;
    if (!onThumb) drag(event);
  };

  const drag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const thumb = thumbRef.current;
    if (grabOffset.current === null || !thumb) return;
    const track = event.currentTarget.getBoundingClientRect();
    const flat = track.width > track.height;
    const thumbLength = flat ? thumb.offsetWidth : thumb.offsetHeight;
    const travel = Math.max(1, (flat ? track.width : track.height) - thumbLength);
    const middle = (flat ? event.clientX : event.clientY) + grabOffset.current;
    const along = flat ? middle - track.left : track.bottom - middle;
    const { range: limits } = live.current;
    change(limits.min + ((along - thumbLength / 2) / travel) * (limits.max - limits.min));
  };

  const endDrag = () => {
    grabOffset.current = null;
    pillRef.current?.toggleAttribute("data-dragging", false);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const page = Math.max(1, Math.round((max - min) / step / 10));
    if (event.key === "ArrowUp" || event.key === "ArrowRight") stepBy(1);
    else if (event.key === "ArrowDown" || event.key === "ArrowLeft") stepBy(-1);
    else if (event.key === "PageUp") stepBy(page);
    else if (event.key === "PageDown") stepBy(-page);
    else if (event.key === "Home") change(min);
    else if (event.key === "End") change(max);
    else return;
    event.preventDefault();
  };

  const button = (direction: 1 | -1) => (
    <button
      type="button"
      className={cx(
        "mxac-number-spinner-button",
        direction > 0 ? "mxac-number-spinner-plus" : "mxac-number-spinner-minus",
      )}
      // The slider itself handles the keyboard; a stop on each button would only slow it down.
      tabIndex={-1}
      aria-label={`${direction > 0 ? "Increase" : "Decrease"} ${label}`}
      aria-disabled={disabled || value === (direction > 0 ? max : min)}
      onPointerDown={(event) => startHold(event, direction)}
      onPointerUp={stopHold}
      onPointerCancel={() => {
        // No click follows, so the next one is a real one.
        pressed.current = false;
        stopHold();
      }}
      onLostPointerCapture={stopHold}
      onContextMenu={(event) => event.preventDefault()}
      onClick={() => clickStep(direction)}
    />
  );

  return (
    <div
      className="mxac-number-spinner-item"
      data-disabled={disabled || undefined}
      style={
        {
          "--mxac-number-spinner-color": color,
          "--mxac-number-spinner-delay": `${Math.min(index * 0.12, 0.8)}s`,
        } as CSSProperties
      }
    >
      <div
        className="mxac-number-spinner-pill"
        ref={pillRef}
        style={
          {
            "--mxac-number-spinner-fill": max > min ? (value - min) / (max - min) : 0,
          } as CSSProperties
        }
      >
        <div className="mxac-number-spinner-liquid" aria-hidden="true">
          <span className="mxac-number-spinner-level" />
        </div>
        {button(1)}
        <div
          className="mxac-number-spinner-track"
          onPointerDown={startDrag}
          onPointerMove={drag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={endDrag}
        >
          <div className="mxac-number-spinner-carriage">
            <div
              className="mxac-number-spinner-thumb"
              ref={thumbRef}
              role="slider"
              tabIndex={disabled ? -1 : 0}
              aria-label={label}
              aria-orientation="vertical"
              aria-valuemin={min}
              aria-valuemax={max}
              aria-valuenow={value}
              aria-disabled={disabled || undefined}
              onKeyDown={onKeyDown}
            >
              <Odometer value={value} range={range} />
            </div>
          </div>
        </div>
        {button(-1)}
      </div>
      <span className="mxac-number-spinner-label" aria-hidden="true">
        {label}
      </span>
    </div>
  );
});

/** Dark pill sliders with plus and minus ends that fill with colour while the number rolls like an odometer. */
export function NumberSpinner({
  items = DEFAULT_ITEMS,
  value,
  defaultValue,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  disabled = false,
  paused,
  respectReducedMotion,
  ...rest
}: NumberSpinnerProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const [ownValues, setOwnValues] = useState<readonly number[]>(
    defaultValue ?? (items === DEFAULT_ITEMS ? DEFAULT_VALUES : []),
  );

  const spinners = items.map((item, index) => {
    const range = toRange(item.min ?? min, item.max ?? max, item.step ?? step);
    const wanted = toNumber((value ?? ownValues)[index], range.min, range.min, range.max);
    return { ...range, value: Number(wanted.toFixed(6)) };
  });

  const live = useLatest({ values: spinners.map((spinner) => spinner.value), onValueChange });
  const change = useCallback(
    (index: number, next: number) => {
      const values = [...live.current.values];
      values[index] = next;
      // Kept in step here too, so two pills changed before the next render both count.
      live.current.values = values;
      setOwnValues(values);
      live.current.onValueChange?.([...values], index);
    },
    [live],
  );

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label="Number sliders"
      defaultRole="group"
      styles={numberSpinnerStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{ "--mxac-number-spinner-items": Math.max(1, items.length) }}
    >
      <div className="mxac-number-spinner">
        {items.map((item, index) => {
          const spinner = spinners[index]!;
          return (
            <Spinner
              key={index}
              {...spinner}
              index={index}
              label={item.label}
              color={item.color ?? PALETTE[index % PALETTE.length]!}
              disabled={disabled}
              onChange={change}
            />
          );
        })}
      </div>
    </EffectRoot>
  );
}
