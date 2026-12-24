"use client";

import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps } from "../core/types";
import { hueColors, hueIndex, TAU, toInt } from "../core/utils";

export interface RainbowGridProps extends CanvasEffectProps {
  /** Most lines crawling the grid at once, scaled by the quality budget. @default 44 */
  lines?: number;
}

interface GridOptions {
  lines: number;
}

const OPTS = {
  lineSpawnProb: 0.12,
  lineMaxLength: 10,
  lineIncrementProb: 0.5,
  lineDecrementProb: 0.7,
  lineSafeTime: 150,
  lineMidJitter: 7,
  lineMidPoints: 3,
  lineHueVariation: 30,
  lineAlpha: 1,
  gridSideNum: 6,
  gridRotationVel: 0.002,
  gridScalingInputMultiplier: 0.01,
  gridScalingMultiplier: 0.3,
  gridHueChange: 0.6,
  gridRepaintAlpha: 0.1,
};

interface Vec {
  x: number;
  y: number;
}

interface GridLine {
  head: Vec;
  path: Vec[];
  life: number;
  hue: number;
}

const RAD_PART = TAU / OPTS.gridSideNum;

const setupGrid: CanvasSetup<GridOptions> = ({
  loop,
  ctx,
  width: w,
  height: h,
  density,
  options,
}) => {
  // The geometric mean lets the grid spread into wide and tall boxes instead of
  // sitting in a square in the middle.
  const gridSide = Math.max(14, Math.sqrt(w * h) / 13);
  const colors = hueColors(80, 50);
  const centerX = w / 2;
  const centerY = h / 2;
  let tick = Math.random() * 360;
  const lines: GridLine[] = [];

  const randomPos = (previous: Vec): Vec => {
    const rad = RAD_PART * ((Math.random() * OPTS.gridSideNum) | 0);
    return { x: Math.cos(rad) + previous.x, y: Math.sin(rad) + previous.y };
  };

  const resetLine = (line: GridLine): GridLine => {
    line.head = { x: 0, y: 0 };
    line.path = [line.head];
    line.life = 0;
    line.hue = ((tick * OPTS.gridHueChange) % 360) | 0;
    return line;
  };

  const stepLine = (line: GridLine) => {
    line.life += 1;

    if (Math.random() <= OPTS.lineIncrementProb) {
      let vec: Vec;
      const lastHead = line.path[line.path.length - 2];
      do {
        vec = randomPos(line.head);
      } while (lastHead && vec.x === lastHead.x && vec.y === lastHead.y);

      line.head = vec;
      line.path.push(vec);
      if (line.path.length >= OPTS.lineMaxLength) line.path.shift();
    }

    if (line.life >= OPTS.lineSafeTime && Math.random() <= OPTS.lineDecrementProb) {
      if (line.path.length > 0) line.path.shift();
      else resetLine(line);
    }
  };

  const jitter = () => Math.random() * OPTS.lineMidJitter - OPTS.lineMidJitter / 2;

  const drawLine = (line: GridLine) => {
    if (line.path.length === 0) return;

    // Lines start bright and fade with age.
    ctx.globalAlpha = Math.min(1, OPTS.lineAlpha / (line.life / 80));

    let x1 = line.path[0]!.x;
    let y1 = line.path[0]!.y;

    for (let i = 1; i < line.path.length; i += 1) {
      const x2 = line.path[i]!.x;
      const y2 = line.path[i]!.y;
      const dx = (x2 - x1) / OPTS.lineMidPoints;
      const dy = (y2 - y1) / OPTS.lineMidPoints;

      ctx.strokeStyle = colors[hueIndex(line.hue + Math.random() * OPTS.lineHueVariation)]!;
      ctx.beginPath();
      ctx.moveTo(x1 * gridSide + jitter(), y1 * gridSide + jitter());

      for (let j = 1; j < OPTS.lineMidPoints - 1; j += 1) {
        ctx.lineTo((x1 + dx * j) * gridSide + jitter(), (y1 + dy * j) * gridSide + jitter());
      }

      ctx.lineTo(x2 * gridSide + jitter(), y2 * gridSide + jitter());
      ctx.stroke();

      x1 = x2;
      y1 = y2;
    }
  };

  const drawFrame = () => {
    const max = Math.max(6, Math.round(options().lines * density));
    if (lines.length < max && Math.random() < OPTS.lineSpawnProb) {
      lines.push(resetLine({ head: { x: 0, y: 0 }, path: [], life: 0, hue: 0 }));
    } else if (lines.length > max) {
      lines.length = max;
    }

    tick += 1;
    lines.forEach(stepLine);

    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = `rgba(0,0,0,${OPTS.gridRepaintAlpha})`;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";

    ctx.save();
    const scaleFactor =
      1 + Math.sin(tick * OPTS.gridScalingInputMultiplier) * OPTS.gridScalingMultiplier;
    ctx.translate(centerX, centerY);
    ctx.rotate(tick * OPTS.gridRotationVel);
    ctx.scale(scaleFactor, scaleFactor);
    ctx.lineWidth = 0.2;
    lines.forEach(drawLine);
    ctx.restore();
    ctx.globalCompositeOperation = "source-over";
  };

  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  return loop(drawFrame, { warmup: 78 });
};

/** Electric rainbow lines crawling a rotating hexagonal grid. */
export function RainbowGrid({ lines = 44, ...rest }: RainbowGridProps) {
  return (
    <CanvasHost
      {...rest}
      setup={setupGrid}
      options={{ lines: toInt(lines, 44, 6, 300) }}
      defaultHeight={340}
      label="Rotating rainbow grid animation"
    />
  );
}
