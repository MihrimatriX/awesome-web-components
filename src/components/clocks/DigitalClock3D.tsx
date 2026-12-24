"use client";

import { memo, type PointerEvent as ReactPointerEvent } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import type { BaseProps, InteractiveProps } from "../core/types";
import { cx, TAU } from "../core/utils";
import { type ClockProps, clockParts, useClock } from "./clock";

export interface DigitalClock3DProps extends BaseProps, ClockProps, InteractiveProps {
  /** Draw the animated network behind the digits. @default true */
  showNetwork?: boolean;
}

const SEGMENTS: Record<number, readonly number[]> = {
  0: [0, 1, 2, 4, 5, 6],
  1: [2, 5],
  2: [0, 2, 3, 4, 6],
  3: [0, 2, 3, 5, 6],
  4: [1, 2, 3, 5],
  5: [0, 1, 3, 5, 6],
  6: [0, 1, 3, 4, 5, 6],
  7: [0, 2, 5],
  8: [0, 1, 2, 3, 4, 5, 6],
  9: [0, 1, 2, 3, 5, 6],
};

const SevenSegmentDigit = memo(function SevenSegmentDigit({ value }: { value: number }) {
  const active = SEGMENTS[value] ?? SEGMENTS[0]!;
  return (
    <span className="mxac-seven-digit">
      {Array.from({ length: 7 }, (_, index) => (
        <span
          className={cx("mxac-seven-segment", active.includes(index) && "mxac-active")}
          key={index}
        />
      ))}
    </span>
  );
});

interface NetworkPoint {
  x: number;
  y: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  closest: NetworkPoint[];
}

// Lines and dots fade in three rings around the pointer (squared distances).
const RINGS = [
  { reach: 4000, alpha: 0.34 },
  { reach: 20000, alpha: 0.12 },
  { reach: 42000, alpha: 0.04 },
] as const;
/** Least spacing between points, so a phone-sized clock is not buried in lines. */
const MIN_CELL = 42;

const setupNetwork: CanvasSetup<null> = ({ loop, canvas, ctx, width, height, host, pointer }) => {
  const target = { x: width / 2, y: height / 2 };
  const points: NetworkPoint[] = [];

  const cols = Math.min(16, Math.ceil(width / MIN_CELL));
  const rows = Math.min(12, Math.ceil(height / MIN_CELL));
  for (let col = 0; col < cols; col += 1) {
    for (let row = 0; row < rows; row += 1) {
      const px = ((col + Math.random()) * width) / cols;
      const py = ((row + Math.random()) * height) / rows;
      points.push({
        x: px,
        y: py,
        ox: px,
        oy: py,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        closest: [],
      });
    }
  }

  const distance = (a: NetworkPoint, b: NetworkPoint) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
  points.forEach((point) => {
    point.closest = points
      .filter((candidate) => candidate !== point)
      .sort((a, b) => distance(point, a) - distance(point, b))
      .slice(0, 5);
  });

  // The digits sit on top of the canvas, so listen on the whole clock face.
  const surface = host.closest(".mxac-digital-clock") ?? canvas;
  const onPointerMove = (event: Event) => {
    Object.assign(target, pointer(event as PointerEvent));
  };
  const events = new AbortController();
  surface.addEventListener("pointermove", onPointerMove, { signal: events.signal });

  const step = () => {
    for (const point of points) {
      point.x += point.vx;
      point.y += point.vy;

      if (Math.abs(point.x - point.ox) > 34) point.vx *= -1;
      if (Math.abs(point.y - point.oy) > 34) point.vy *= -1;
    }
  };

  // One path per ring instead of two per point.
  const render = () => {
    ctx.clearRect(0, 0, width, height);
    let inner = -1;

    for (const { reach, alpha } of RINGS) {
      const lines = new Path2D();
      const dots = new Path2D();
      for (const point of points) {
        const d = (target.x - point.x) ** 2 + (target.y - point.y) ** 2;
        if (d >= reach || d < inner) continue;
        for (const other of point.closest) {
          lines.moveTo(point.x, point.y);
          lines.lineTo(other.x, other.y);
        }
        dots.moveTo(point.x + 1.7, point.y);
        dots.arc(point.x, point.y, 1.7, 0, TAU);
      }
      ctx.strokeStyle = `rgba(156,217,249,${alpha})`;
      ctx.stroke(lines);
      ctx.fillStyle = `rgba(156,217,249,${alpha * 2})`;
      ctx.fill(dots);
      inner = reach;
    }
  };

  const stop = loop(step, { render });

  return () => {
    stop();
    events.abort();
  };
};

/** A seven-segment clock that tilts in 3D towards the pointer. */
export function DigitalClock3D({
  value,
  use24HourClock = true,
  showSeconds = true,
  timeZone,
  interactive = true,
  showNetwork = true,
  paused,
  respectReducedMotion,
  ...rest
}: DigitalClock3DProps) {
  const now = useClock(value);
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const timeParts = clockParts(now, use24HourClock, showSeconds, timeZone);
  const digits = timeParts.join("").split("").map(Number);

  // Tilt is written straight to CSS variables: a pointer move never re-renders React.
  const setTilt = (face: HTMLElement, x: number, y: number) => {
    face.style.setProperty("--mxac-mouse-x", String(x));
    face.style.setProperty("--mxac-mouse-y", String(y));
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!interactive || stopped) return;
    const face = event.currentTarget;
    const rect = face.getBoundingClientRect();
    setTilt(
      face,
      (rect.width / 2 - (event.clientX - rect.left)) / rect.width,
      (rect.height / 2 - (event.clientY - rect.top)) / rect.height,
    );
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={340}
      label={now ? `Clock showing ${timeParts.join(":")}` : "Clock"}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-colon-play-state": stopped ? "paused" : "running",
        // Width of the digits and gaps in digit widths; the stylesheet fits it to the box.
        "--mxac-clock-digits": showSeconds ? 7.38 : 4.76,
      }}
    >
      <div
        className={cx("mxac-digital-clock", interactive && "mxac-follows-pointer")}
        onPointerMove={onPointerMove}
        onPointerLeave={(event) => setTilt(event.currentTarget, 0, 0)}
      >
        {showNetwork ? (
          <CanvasHost
            setup={setupNetwork}
            options={null}
            fill
            minHeight={0}
            decorative
            paused={paused}
            respectReducedMotion={respectReducedMotion}
            defaultHeight={340}
            label="Network background"
            surfaceClassName="mxac-digital-network"
          />
        ) : null}
        <div className="mxac-digital-time" aria-hidden="true">
          {digits.map((digit, index) => {
            const colon = index === 1 || (showSeconds && index === 3);
            return (
              // Stable key: remounting on every digit change skipped the segment transitions.
              <span className={cx("mxac-digital-slot", colon && "mxac-has-colon")} key={index}>
                <SevenSegmentDigit value={digit} />
                {colon ? <span className="mxac-digital-colon" /> : null}
              </span>
            );
          })}
        </div>
      </div>
    </EffectRoot>
  );
}
