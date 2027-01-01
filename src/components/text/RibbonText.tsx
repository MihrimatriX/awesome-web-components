"use client";

import { useRef } from "react";
import { CanvasHost } from "../core/CanvasHost";
import type { CanvasEffectProps } from "../core/types";
import { toNumber } from "../core/utils";
import { setupRibbon } from "./RibbonTextScene";

export interface RibbonTextProps extends CanvasEffectProps {
  /** One stripe of text each; lines of similar length look best. @default five lines about the wind */
  lines?: readonly string[];
  /** Stripe colours, from top to bottom, repeated when there are more lines. */
  colors?: readonly string[];
  /** Colour of all letters. By default light or dark, whichever reads better on the stripe. */
  textColor?: string;
  /** Colour of the sky. @default "#a9d8f0" */
  background?: string;
  /** Strength of the wind: how high the waves in the cloth are (0–2). @default 1 */
  wind?: number;
}

const DEFAULT_LINES = [
  "SOFT AS SILK",
  "LIGHT AS AIR",
  "MADE OF WIND",
  "WAVE BY WAVE",
  "BLOWING FREE",
] as const;
const DEFAULT_COLORS = ["#f4573f", "#ffb02e", "#fff3dc", "#1fb5a7", "#2f4b9c"] as const;

/** Where the wind stands in the first frame, which is also the still picture. */
const START_TIME = 40;

/** A banner woven from lines of text, rippling in the wind; the pointer adds a gust. */
export function RibbonText({
  lines = DEFAULT_LINES,
  colors = DEFAULT_COLORS,
  textColor,
  background = "#a9d8f0",
  wind = 1,
  ...rest
}: RibbonTextProps) {
  const clock = useRef({ time: START_TIME });
  const texts = lines.length > 0 ? lines : [" "];
  const stripes = colors.length > 0 ? colors : DEFAULT_COLORS;
  const strength = toNumber(wind, 1, 0, 2);

  return (
    <CanvasHost
      {...rest}
      setup={setupRibbon}
      options={{
        lines: texts,
        colors: stripes,
        textColor: textColor || undefined,
        background,
        wind: strength,
        clock: clock.current,
      }}
      // All of these are baked into the painted cloth. The clock survives the rebuild.
      resetKey={JSON.stringify([texts, stripes, textColor, background, strength])}
      followsPointer
      defaultHeight={380}
      label={texts.join(", ").trim() || "Waving ribbon of text"}
    />
  );
}
