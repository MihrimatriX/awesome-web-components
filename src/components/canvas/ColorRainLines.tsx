"use client";

import { forwardRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps } from "../core/types";
import { rand, toNumber } from "../core/utils";

export interface ColorRainLinesProps extends CanvasEffectProps {
  /** Line count multiplier (0.2–3). The base count already follows the box width. Rebuilds the scene when changed. @default 1 */
  density?: number;
}

interface ColorRainOptions {
  density: number;
}

interface RainLine {
  x: number;
  y: number;
  speed: number;
  alpha: number;
  width: number;
  tip: boolean;
}

const setupColorRain: CanvasSetup<ColorRainOptions> = ({
  loop,
  ctx,
  width: w,
  height: h,
  density: budget,
  options,
}) => {
  let tick = Math.random() * 360;
  const base = Math.min(900, Math.max(150, Math.floor(w * 1.05)));
  const count = Math.round(base * options().density * Math.max(0.6, budget));
  const lineHeight = Math.max(420, h * 1.9);

  const resetLine = (line: RainLine): RainLine => {
    line.x = Math.random() * w;
    line.y = rand(-lineHeight, h);
    line.speed = rand(5, 13);
    line.alpha = rand(0.05, 0.32);
    line.width = rand(0.55, 2.1);
    line.tip = Math.random() > 0.9;
    return line;
  };

  // A gradient per line per frame is the bottleneck, so each 5° hue band is
  // rendered once as a 1px strip and stretched to the line's width.
  const sprites: HTMLCanvasElement[] = [];
  const lineSprite = (hue: number): HTMLCanvasElement => {
    const band = Math.round(hue / 5) % 72;
    const cached = sprites[band];
    if (cached) return cached;

    const sprite = document.createElement("canvas");
    sprite.width = 1;
    sprite.height = Math.ceil(lineHeight);
    const spriteCtx = sprite.getContext("2d");
    if (spriteCtx) {
      const gradient = spriteCtx.createLinearGradient(0, 0, 0, sprite.height);
      gradient.addColorStop(0, `hsla(${band * 5}, 100%, 70%, 0)`);
      gradient.addColorStop(0.08, `hsla(${band * 5}, 100%, 62%, 1)`);
      gradient.addColorStop(1, `hsla(${band * 5 + 70}, 100%, 50%, 0)`);
      spriteCtx.fillStyle = gradient;
      spriteCtx.fillRect(0, 0, 1, sprite.height);
    }
    sprites[band] = sprite;
    return sprite;
  };

  const lines: RainLine[] = Array.from({ length: count }, () =>
    resetLine({ x: 0, y: 0, speed: 0, alpha: 0, width: 0, tip: false }),
  );
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);

  return loop(() => {
    tick += 0.8;

    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "rgba(0,0,0,.22)";
    ctx.fillRect(0, 0, w, h);

    for (const line of lines) {
      line.y += line.speed;
      if (line.y > h + 20) resetLine(line);

      const hue = (line.x / w) * 360 + tick;
      ctx.globalAlpha = line.alpha;
      ctx.drawImage(lineSprite(hue), line.x - line.width / 2, line.y, line.width, lineHeight);
      ctx.globalAlpha = 1;

      if (line.tip) {
        ctx.fillStyle = `hsla(${hue}, 100%, 80%, .7)`;
        ctx.fillRect(line.x - line.width, line.y + lineHeight - 12, line.width * 2, 12);
      }
    }

    const topFade = ctx.createLinearGradient(0, 0, 0, h * 0.24);
    topFade.addColorStop(0, "rgba(0,0,0,.72)");
    topFade.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = topFade;
    ctx.fillRect(0, 0, w, h * 0.24);

    const bottomFade = ctx.createLinearGradient(0, h * 0.68, 0, h);
    bottomFade.addColorStop(0, "rgba(0,0,0,0)");
    bottomFade.addColorStop(1, "rgba(0,0,0,.92)");
    ctx.fillStyle = bottomFade;
    ctx.fillRect(0, h * 0.68, w, h * 0.32);
  });
};

/** Colourful lines pouring down like rain. */
export const ColorRainLines = forwardRef<HTMLDivElement, ColorRainLinesProps>(
  function ColorRainLines({ density = 1, ...rest }, ref) {
    const value = toNumber(density, 1, 0.2, 3);
    return (
      <CanvasHost
        {...rest}
        ref={ref}
        setup={setupColorRain}
        resetKey={String(value)}
        options={{ density: value }}
        defaultHeight={340}
        label="Colourful rain lines animation"
      />
    );
  },
);
