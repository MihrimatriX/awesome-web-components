"use client";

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
  { className: "mxac-fire mxac-fire-red", flames: 7 },
  { className: "mxac-fire mxac-fire-orange", flames: 7 },
  { className: "mxac-fire mxac-fire-yellow", flames: 5 },
  { className: "mxac-fire mxac-fire-white", flames: 6 },
] as const;

function repeat(count: number, className: string) {
  return Array.from({ length: count }, (_, index) => <span className={className} key={index} />);
}

/** A pure-CSS campfire. No canvas, so it renders on the server too. */
export function Campfire({
  intensity = 1,
  sparks = true,
  logs = true,
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: CampfireProps) {
  const intensityValue = toNumber(intensity, 1, 0.45, 1.8);
  // speed 0 is treated as a pause; CSS cannot run an animation at zero speed.
  const speedValue = toNumber(speed, 1, 0, 4);
  const stopped = useMotionPaused(paused, respectReducedMotion) || speedValue === 0;
  const tempo = intensityValue * Math.max(speedValue, 0.05);

  return (
    <EffectRoot
      {...rest}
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
      <div className="mxac-campfire">
        <div className="mxac-campfire-stage">
          <div className="mxac-campfire-core">
            {sparks ? <div className="mxac-sparks">{repeat(8, "mxac-spark")}</div> : null}
            {FLAME_LAYERS.map((layer) => (
              <div className={layer.className} key={layer.className}>
                {repeat(layer.flames, "mxac-flame")}
              </div>
            ))}
            <div className="mxac-sticks">{repeat(4, "mxac-stick")}</div>
            {logs ? (
              <div className="mxac-logs">
                {Array.from({ length: LOG_COUNT }, (_, logIndex) => (
                  <span className="mxac-log" key={logIndex}>
                    {repeat(STREAK_COUNT, "mxac-log-streak")}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </EffectRoot>
  );
}
