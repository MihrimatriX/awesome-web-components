"use client";

import { useEffect, useRef } from "react";
import { CanvasHost } from "../core/CanvasHost";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { toNumber } from "../core/utils";
import { type Controls, DEFAULTS, setupRain } from "./HeartRainScene";

export interface HeartRainProps extends CanvasEffectProps, InteractiveProps {
  /** Colour of the hearts. @default "#ff1744" */
  color?: string;
  /** Colour of the room around them. @default "#ffc9d4" */
  background?: string;
  /** Small hearts per second (0–60), scaled by the quality budget. @default 26 */
  rate?: number;
  /** Heartbeats per minute (20–160). @default 58 */
  bpm?: number;
  /** Name of the button that covers the scene, for screen readers. @default "Send more hearts" */
  buttonLabel?: string;
}

const styles = {
  id: "heart-rain",
  css: `
.mxac-root .mxac-heart-rain {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.mxac-root .mxac-heart-rain-button {
  position: absolute;
  inset: 0;
  z-index: 1;
  display: block;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
  appearance: none;
  cursor: pointer;
  outline: none;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

.mxac-root .mxac-heart-rain-button:focus-visible::after {
  content: "";
  position: absolute;
  inset: 8px;
  border: 3px solid #fff;
  border-radius: 14px;
  box-shadow: 0 0 0 2px #7a0f35, inset 0 0 0 2px #7a0f35;
}
`,
};

/** A big glazed heart that beats and sends out small hearts, which rain down and burst on the floor. */
export function HeartRain({
  color = DEFAULTS.color,
  background = DEFAULTS.background,
  rate = 26,
  bpm = 58,
  buttonLabel = "Send more hearts",
  interactive = true,
  speed,
  quality,
  paused,
  respectReducedMotion,
  ...rest
}: HeartRainProps) {
  const controls = useRef<Controls | null>(null);
  const stopped = useMotionPaused(paused, respectReducedMotion);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new look redraws a paused scene
  useEffect(() => controls.current?.repaint(), [color, background]);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      defaultRole={interactive ? "group" : "img"}
      label="Beating heart raining small hearts"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
    >
      <div className="mxac-heart-rain">
        <CanvasHost
          fill
          decorative
          defaultHeight={400}
          label=""
          setup={setupRain}
          speed={speed}
          quality={quality}
          paused={stopped}
          respectReducedMotion={false}
          options={{
            color,
            background,
            rate: toNumber(rate, 26, 0, 60),
            bpm: toNumber(bpm, 58, 20, 160),
            motion:
              paused || toNumber(speed, 1, 0, 4) === 0 ? "paused" : stopped ? "reduced" : "moving",
            controls,
          }}
        />
        {interactive ? (
          <button
            type="button"
            className="mxac-heart-rain-button"
            aria-label={buttonLabel}
            onClick={() => controls.current?.burst()}
          />
        ) : null}
      </div>
    </EffectRoot>
  );
}
