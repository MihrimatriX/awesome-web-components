"use client";

import { forwardRef, type CSSProperties } from "react";
import { EffectRoot } from "../core/EffectRoot";
import type { BaseProps } from "../core/types";
import { cx } from "../core/utils";
import { clockParts, useClock, type ClockProps } from "./clock";

export interface SlideClockProps
  extends Omit<BaseProps, "paused">,
    ClockProps {}

const RANGE_24 = [3, 10, 6, 10, 6, 10];
const RANGE_12 = [2, 10, 6, 10, 6, 10];
const DISTANCE_CLASSES = ["visible", "close", "far", "far", "distant", "distant"];

function distanceClass(active: number, value: number): string {
  return DISTANCE_CLASSES[Math.abs(active - value)] ?? "";
}

/** A clock whose digit columns slide into place every second. */
export const SlideClock = forwardRef<HTMLDivElement, SlideClockProps>(
  function SlideClock(
    {
      value,
      use24HourClock = true,
      showSeconds = true,
      timeZone,
      respectReducedMotion,
      ...rest
    },
    ref,
  ) {
    const now = useClock(value);
    const timeParts = clockParts(now, use24HourClock, showSeconds, timeZone);
    const digits = timeParts.join("").split("").map(Number);
    const ranges = use24HourClock ? RANGE_24 : RANGE_12;

    return (
      <EffectRoot
        {...rest}
        ref={ref}
        defaultHeight={320}
        label={now ? `Clock showing ${timeParts.join(":")}` : "Clock"}
        motionAlways={respectReducedMotion === false}
      >
        <div className="aw-slide-clock">
          <div className="aw-slide-clock-inner" aria-hidden="true">
            {digits.map((activeDigit, index) => (
              <span className="aw-slide-clock-part" key={index}>
                {index === 2 || index === 4 ? (
                  <span className="aw-slide-colon">:</span>
                ) : null}
                <span
                  className="aw-slide-column"
                  style={{ "--mxac-digit": activeDigit } as CSSProperties}
                >
                  {Array.from({ length: ranges[index] ?? 10 }, (_, digit) => (
                    <span
                      className={cx("aw-slide-num", distanceClass(activeDigit, digit))}
                      key={digit}
                    >
                      {digit}
                    </span>
                  ))}
                </span>
              </span>
            ))}
          </div>
        </div>
      </EffectRoot>
    );
  },
);
