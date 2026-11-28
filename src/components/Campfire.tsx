"use client";

import { forwardRef } from "react";
import { EffectRoot } from "./core/EffectRoot";
import { useMotionPaused } from "./core/hooks";
import type { BaseProps, SpeedProps } from "./core/types";
import { toNumber } from "./core/utils";

export interface CampfireProps extends BaseProps, SpeedProps {
  /** Flame size and liveliness (0.45–1.8). @default 1 */
  intensity?: number;
  /** Show the flying sparks. @default true */
  sparks?: boolean;
  /** Show the log pile. @default true */
  logs?: boolean;
}

const LOG_COUNT = 7;
const STREAK_COUNT = 10;
const FLAME_LAYERS = [
  { className: "aw-fire aw-fire-red", flames: 7 },
  { className: "aw-fire aw-fire-orange", flames: 7 },
  { className: "aw-fire aw-fire-yellow", flames: 5 },
  { className: "aw-fire aw-fire-white", flames: 6 },
] as const;

function repeat(count: number, className: string) {
  return Array.from({ length: count }, (_, index) => (
    <span className={className} key={index} />
  ));
}

/** A pure-CSS campfire. No canvas, so it renders on the server too. */
export const Campfire = forwardRef<HTMLDivElement, CampfireProps>(
  function Campfire(
    {
      intensity = 1,
      sparks = true,
      logs = true,
      speed = 1,
      paused,
      respectReducedMotion,
      ...rest
    },
    ref,
  ) {
    const intensityValue = toNumber(intensity, 1, 0.45, 1.8);
    // speed 0 is treated as a pause; CSS cannot run an animation at zero speed.
    const speedValue = toNumber(speed, 1, 0, 4);
    const stopped = useMotionPaused(paused, respectReducedMotion) || speedValue === 0;
    const tempo = intensityValue * Math.max(speedValue, 0.05);

    return (
      <EffectRoot
        {...rest}
        ref={ref}
        defaultHeight={360}
        label="Animated campfire"
        motionAlways={respectReducedMotion === false}
        cssVars={{
          "--mxac-campfire-core-scale": 0.76 * intensityValue,
          "--mxac-campfire-flame-duration": `${1.25 / tempo}s`,
          "--mxac-campfire-spark-duration": `${2 / tempo}s`,
          "--mxac-campfire-play-state": stopped ? "paused" : "running",
        }}
      >
        <div className="aw-campfire">
          <div className="aw-campfire-stage">
            <div className="aw-campfire-core">
              {sparks ? <div className="aw-sparks">{repeat(8, "aw-spark")}</div> : null}
              {FLAME_LAYERS.map((layer) => (
                <div className={layer.className} key={layer.className}>
                  {repeat(layer.flames, "aw-flame")}
                </div>
              ))}
              <div className="aw-sticks">{repeat(4, "aw-stick")}</div>
              {logs ? (
                <div className="aw-logs">
                  {Array.from({ length: LOG_COUNT }, (_, logIndex) => (
                    <span className="aw-log" key={logIndex}>
                      {repeat(STREAK_COUNT, "aw-log-streak")}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </EffectRoot>
    );
  },
);
