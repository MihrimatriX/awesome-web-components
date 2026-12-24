"use client";

import { type CSSProperties, memo } from "react";
import { EffectRoot } from "../core/EffectRoot";
import type { BaseProps } from "../core/types";
import { cx } from "../core/utils";
import { type ClockProps, clockParts, useClock } from "./clock";

export interface SlideClockProps extends Omit<BaseProps, "paused">, ClockProps {}

const RANGE_24 = [3, 10, 6, 10, 6, 10];
const RANGE_12 = [2, 10, 6, 10, 6, 10];
const DISTANCE_CLASSES = ["visible", "close", "far", "far", "distant", "distant"];

function distanceClass(active: number, value: number): string {
  return DISTANCE_CLASSES[Math.abs(active - value)] ?? "";
}

/** One digit column. Memoised: most seconds change a single column. */
const SlideColumn = memo(function SlideColumn({
  active,
  range,
}: {
  active: number;
  range: number;
}) {
  return (
    <span className="mxac-slide-column" style={{ "--mxac-digit": active } as CSSProperties}>
      {Array.from({ length: range }, (_, digit) => (
        <span className={cx("mxac-slide-num", distanceClass(active, digit))} key={digit}>
          {digit}
        </span>
      ))}
    </span>
  );
});

/** A clock whose digit columns slide into place every second. */
export function SlideClock({
  value,
  use24HourClock = true,
  showSeconds = true,
  timeZone,
  respectReducedMotion,
  ...rest
}: SlideClockProps) {
  const now = useClock(value);
  const timeParts = clockParts(now, use24HourClock, showSeconds, timeZone);
  const digits = timeParts.join("").split("").map(Number);
  const ranges = use24HourClock ? RANGE_24 : RANGE_12;

  return (
    <EffectRoot
      {...rest}
      defaultHeight={320}
      label={now ? `Clock showing ${timeParts.join(":")}` : "Clock"}
      motionAlways={respectReducedMotion === false}
      // Width of the digits and colons in ems; the stylesheet fits it to the box.
      cssVars={{ "--mxac-slide-ems": showSeconds ? 4.76 : 3.06 }}
    >
      <div className="mxac-slide-clock">
        <div className="mxac-slide-clock-inner" aria-hidden="true">
          {digits.map((activeDigit, index) => (
            <span className="mxac-slide-clock-part" key={index}>
              {index === 2 || index === 4 ? <span className="mxac-slide-colon">:</span> : null}
              <SlideColumn active={activeDigit} range={ranges[index] ?? 10} />
            </span>
          ))}
        </div>
      </div>
    </EffectRoot>
  );
}
