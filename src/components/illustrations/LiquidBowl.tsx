"use client";

import { useEffect, useRef } from "react";
import { CanvasHost } from "../core/CanvasHost";
import { useMotionPaused } from "../core/hooks";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { toNumber } from "../core/utils";
import { type LiquidBowlVariant, setupLiquidBowl } from "./LiquidBowlScene";

export type { LiquidBowlVariant };

export interface LiquidBowlVessel {
  /** Any CSS colour. */
  color: string;
  /** How full this vessel is, from 0 to 1. Falls back to the `level` prop. */
  level?: number;
}

export interface LiquidBowlProps extends CanvasEffectProps, InteractiveProps {
  /** Round bowls or tall tubes. @default "bowls" */
  variant?: LiquidBowlVariant;
  /** One entry per vessel (up to 8). Defaults to three bowls, or four tubes filled to different heights. */
  vessels?: readonly LiquidBowlVessel[];
  /** How full the vessels without a level of their own are, from 0 to 1. @default 0.55 */
  level?: number;
  /** Amount of bubbles, from 0 to 2. @default 1 */
  bubbles?: number;
  /** Strength of the coloured light around the vessels and on the table, from 0 to 1.5. @default 1 */
  glow?: number;
  /** Colour of the room. @default "#12132b" */
  background?: string;
}

const MAX_VESSELS = 8;

// The offset keeps the default tubes at different heights while `level` moves all of them.
const DEFAULT_VESSELS: Record<LiquidBowlVariant, readonly { color: string; offset: number }[]> = {
  bowls: [
    { color: "#22e07a", offset: 0 },
    { color: "#b03cff", offset: 0.05 },
    { color: "#ff7a2f", offset: -0.05 },
  ],
  tubes: [
    { color: "#ff3f7f", offset: -0.12 },
    { color: "#ffb52e", offset: -0.27 },
    { color: "#1fe0a8", offset: 0.06 },
    { color: "#7a6bff", offset: 0.24 },
  ],
};

/** Glass vessels of glowing liquid that sloshes when the pointer rushes past. */
export function LiquidBowl({
  variant = "bowls",
  vessels,
  level = 0.55,
  bubbles = 1,
  glow = 1,
  background = "#12132b",
  interactive = true,
  ...rest
}: LiquidBowlProps) {
  const kind: LiquidBowlVariant = variant === "tubes" ? "tubes" : "bowls";
  const levelValue = toNumber(level, 0.55, 0, 1);
  const filled = vessels?.length
    ? vessels.slice(0, MAX_VESSELS).map((vessel) => ({
        color: vessel.color,
        level: toNumber(vessel.level, levelValue, 0, 1),
      }))
    : DEFAULT_VESSELS[kind].map(({ color, offset }) => ({
        color,
        level: toNumber(levelValue + offset, levelValue, 0, 1),
      }));
  const bubblesValue = toNumber(bubbles, 1, 0, 2);
  const glowValue = toNumber(glow, 1, 0, 1.5);

  const repaint = useRef<(() => void) | null>(null);
  const stopped =
    useMotionPaused(rest.paused, rest.respectReducedMotion) || toNumber(rest.speed, 1, 0) === 0;
  const look = JSON.stringify([filled, glowValue, background]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `look` holds what changes the picture
  useEffect(() => {
    if (stopped) repaint.current?.();
  }, [stopped, look]);

  return (
    <CanvasHost
      {...rest}
      setup={setupLiquidBowl}
      options={{
        variant: kind,
        vessels: filled,
        bubbles: bubblesValue,
        glow: glowValue,
        background,
        interactive: Boolean(interactive),
        repaint,
      }}
      resetKey={`${kind}-${filled.length}`}
      followsPointer={Boolean(interactive)}
      defaultHeight={380}
      label={`${kind === "tubes" ? "Glass tubes" : "Glass bowls"} of glowing coloured liquid`}
    />
  );
}
