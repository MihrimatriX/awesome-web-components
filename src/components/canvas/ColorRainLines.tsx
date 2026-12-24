"use client";

import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps } from "../core/types";
import { hueColors, hueIndex, rand, toNumber } from "../core/utils";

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

const HUE_BANDS = 72;
const ATLAS_HEIGHT = 256;

const setupColorRain: CanvasSetup<ColorRainOptions> = ({
  loop,
  ctx,
  width: w,
  height: h,
  density: budget,
  options,
  still,
}) => {
  let tick = Math.random() * 360;
  const base = Math.min(900, Math.max(150, Math.floor(w * 1.05)));
  const count = Math.round(base * options().density * Math.max(0.6, budget));
  const lineHeight = Math.max(420, h * 1.9);
  const tipColors = hueColors(100, 80);

  const resetLine = (line: RainLine): RainLine => {
    line.x = Math.random() * w;
    line.y = rand(-lineHeight, h);
    line.speed = rand(5, 13);
    line.alpha = rand(0.05, 0.32);
    line.width = rand(0.55, 2.1);
    line.tip = Math.random() > 0.9;
    return line;
  };

  // A gradient per line per frame is the bottleneck, so every 5° hue band is rendered
  // once as a 1px column. One shared atlas lets the browser batch all the lines.
  const atlas = document.createElement("canvas");
  atlas.width = HUE_BANDS;
  atlas.height = ATLAS_HEIGHT;
  const atlasCtx = atlas.getContext("2d");
  if (!atlasCtx) return undefined;
  for (let band = 0; band < HUE_BANDS; band += 1) {
    const hue = band * 5;
    const gradient = atlasCtx.createLinearGradient(0, 0, 0, ATLAS_HEIGHT);
    gradient.addColorStop(0, `hsla(${hue}, 100%, 70%, 0)`);
    gradient.addColorStop(0.08, `hsla(${hue}, 100%, 62%, 1)`);
    gradient.addColorStop(1, `hsla(${hue + 70}, 100%, 50%, 0)`);
    atlasCtx.fillStyle = gradient;
    atlasCtx.fillRect(band, 0, 1, ATLAS_HEIGHT);
  }

  const topFade = ctx.createLinearGradient(0, 0, 0, h * 0.24);
  topFade.addColorStop(0, "rgba(0,0,0,.72)");
  topFade.addColorStop(1, "rgba(0,0,0,0)");
  const bottomFade = ctx.createLinearGradient(0, h * 0.68, 0, h);
  bottomFade.addColorStop(0, "rgba(0,0,0,0)");
  bottomFade.addColorStop(1, "rgba(0,0,0,.92)");

  const lines: RainLine[] = Array.from({ length: count }, () =>
    resetLine({ x: 0, y: 0, speed: 0, alpha: 0, width: 0, tip: false }),
  );
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);

  const step = () => {
    tick += 0.8;

    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "rgba(0,0,0,.22)";
    ctx.fillRect(0, 0, w, h);

    for (const line of lines) {
      line.y += line.speed;
      if (line.y > h + 20) resetLine(line);

      const hue = (line.x / w) * 360 + tick;
      const band = Math.round(hue / 5) % HUE_BANDS;
      const left = line.x - line.width / 2;
      ctx.globalAlpha = line.alpha;
      ctx.drawImage(atlas, band, 0, 1, ATLAS_HEIGHT, left, line.y, line.width, lineHeight);

      if (line.tip) {
        ctx.globalAlpha = 0.7;
        ctx.fillStyle = tipColors[hueIndex(hue)]!;
        ctx.fillRect(line.x - line.width, line.y + lineHeight - 12, line.width * 2, 12);
      }
    }

    ctx.globalAlpha = 1;
    ctx.fillStyle = topFade;
    ctx.fillRect(0, 0, w, h * 0.24);
    ctx.fillStyle = bottomFade;
    ctx.fillRect(0, h * 0.68, w, h * 0.32);
  };

  // The lines brighten as their trails overlap, so a still frame needs a few steps behind it.
  return loop(step, { warmup: still ? 12 : 1 });
};

/** Colourful lines pouring down like rain. */
export function ColorRainLines({ density = 1, ...rest }: ColorRainLinesProps) {
  const value = toNumber(density, 1, 0.2, 3);
  return (
    <CanvasHost
      {...rest}
      setup={setupColorRain}
      resetKey={String(value)}
      options={{ density: value }}
      defaultHeight={340}
      label="Colourful rain lines animation"
    />
  );
}
