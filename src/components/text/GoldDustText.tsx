"use client";

import { useEffect, useRef } from "react";
import { CanvasHost } from "../core/CanvasHost";
import { useMotionPaused } from "../core/hooks";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { toInt, toNumber } from "../core/utils";
import { setupGoldDust } from "./GoldDustTextScene";

export interface GoldDustTextProps extends CanvasEffectProps, InteractiveProps {
  /** Words or short phrases, written one after another. Long ones break into lines. @default ["GOLDEN HOUR", "STAY BRIGHT", "PURE MAGIC"] */
  words?: readonly string[];
  /** Colour of the metal and its dust. @default "#f5b52e" */
  color?: string;
  /** Colour of the night behind it. @default "#1c0716" */
  background?: string;
  /** Seconds a finished phrase stays. @default 2.6 */
  hold?: number;
  /** Most grains of dust in the letters (300–5000), scaled by the quality budget. @default 2600 */
  dust?: number;
}

const DEFAULT_WORDS = ["GOLDEN HOUR", "STAY BRIGHT", "PURE MAGIC"];

/** A flying spark throws gold dust that swirls into shining letters, which blow away for the next words. */
export function GoldDustText({
  words = DEFAULT_WORDS,
  color = "#f5b52e",
  background = "#1c0716",
  hold = 2.6,
  dust = 2600,
  interactive = true,
  paused,
  respectReducedMotion,
  ...rest
}: GoldDustTextProps) {
  const repaint = useRef<(() => void) | null>(null);
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const given = words.filter((word) => word.trim());
  const phrases = given.length > 0 ? given : DEFAULT_WORDS;
  const grains = toInt(dust, 2600, 300, 5000);

  // A stopped scene draws no frames, so a new colour has to ask for one.
  // biome-ignore lint/correctness/useExhaustiveDependencies: these are the options a frame reads
  useEffect(() => {
    if (stopped) repaint.current?.();
  }, [color, background]);

  return (
    <CanvasHost
      {...rest}
      paused={paused}
      respectReducedMotion={respectReducedMotion}
      setup={setupGoldDust}
      resetKey={JSON.stringify([phrases, grains])}
      options={{
        words: phrases,
        dust: grains,
        color,
        background,
        hold: toNumber(hold, 2.6, 0.3, 60),
        interactive: Boolean(interactive),
        stopped,
        repaint,
      }}
      followsPointer={Boolean(interactive)}
      defaultHeight={400}
      label={phrases.join(", ")}
    />
  );
}
