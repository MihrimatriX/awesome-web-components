"use client";

import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps } from "../core/types";
import { clamp, TAU } from "../core/utils";

export type RainbowTransferProps = CanvasEffectProps;

interface Arc {
  rad: number;
  speed: number;
  color: string;
  len: number;
}

interface Cloud {
  x: number;
  y: number;
  maxRadius: number;
  tick: number;
  maxTick: number;
}

const PUFF_SIZE = 64;

const setupTransfer: CanvasSetup<null> = ({ loop, ctx, width: w, height: h, density }) => {
  // The scene is a square panel that fits the shorter side, so it stays whole
  // in portrait and landscape boxes alike.
  const s = Math.min(w, h) * 0.92;
  const ox = (w - s) / 2;
  const oy = (h - s) / 2;
  const arcs: Arc[] = [];
  const clouds: Cloud[] = [];
  const cx = s / 2;
  const cy = (s / 3) * 2;
  const cloudCx1 = cx - s / 3;
  const cloudCx2 = cx + s / 3;
  const maxArcs = Math.round(200 * Math.max(0.5, density));
  const maxClouds = Math.round(30 * Math.max(0.5, density));

  ctx.lineWidth = Math.max(1.4, s / 250);

  const radius = s * 0.19;
  const panel = new Path2D();
  panel.moveTo(ox + radius, oy);
  panel.lineTo(ox + s - radius, oy);
  panel.quadraticCurveTo(ox + s, oy, ox + s, oy + radius);
  panel.lineTo(ox + s, oy + s - radius);
  panel.quadraticCurveTo(ox + s, oy + s, ox + s - radius, oy + s);
  panel.lineTo(ox + radius, oy + s);
  panel.quadraticCurveTo(ox, oy + s, ox, oy + s - radius);
  panel.lineTo(ox, oy + radius);
  panel.quadraticCurveTo(ox, oy, ox + radius, oy);
  panel.closePath();

  // One puff scaled per cloud instead of a radial gradient per cloud per frame.
  const puff = document.createElement("canvas");
  puff.width = puff.height = PUFF_SIZE;
  const puffCtx = puff.getContext("2d");
  if (!puffCtx) return undefined;
  const half = PUFF_SIZE / 2;
  const puffFill = puffCtx.createRadialGradient(half, half, 0, half, half, half);
  puffFill.addColorStop(0, "rgba(255,255,255,1)");
  puffFill.addColorStop(1, "rgba(255,255,255,0)");
  puffCtx.fillStyle = puffFill;
  puffCtx.fillRect(0, 0, PUFF_SIZE, PUFF_SIZE);

  const paintShell = () => {
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#222";
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.72)";
    ctx.shadowBlur = Math.max(8, s * 0.035);
    ctx.fillStyle = "#333";
    ctx.fill(panel);
    ctx.restore();
  };

  const resetArc = (arc: Arc): Arc => {
    arc.rad = -Math.PI;
    arc.speed = 0.01 + Math.random() * 0.02;
    const depth = Math.random() * (s * 0.16);
    arc.color = `hsl(${(depth / (s * 0.16)) * 360}, 80%, 50%)`;
    arc.len = s / 3 + depth - s * 0.08;
    return arc;
  };

  const resetCloud = (cloud: Cloud): Cloud => {
    cloud.maxRadius = s * 0.06 + s * 0.02 * Math.random();
    cloud.x = Math.random() < 0.5 ? cloudCx1 : cloudCx2;
    cloud.x += Math.random() * s * 0.1 * (Math.random() < 0.5 ? 1 : -1);
    // Keep the whole puff on the panel: nothing fades out what lands beside it.
    cloud.x = clamp(cloud.x, cloud.maxRadius, s - cloud.maxRadius);
    cloud.y = cy + Math.random() * s * 0.02 * (Math.random() < 0.5 ? 1 : -1);
    cloud.tick = 0;
    cloud.maxTick = (40 + 10 * Math.random()) | 0;
    return cloud;
  };

  const drawFrame = () => {
    ctx.fillStyle = "rgba(0,0,0,.04)";
    ctx.fill(panel);

    // No clip needed: arcs end well inside the panel and clouds are kept on it.
    ctx.save();
    ctx.translate(ox, oy);

    if (arcs.length < maxArcs && Math.random() < 0.5) {
      arcs.push(resetArc({ rad: 0, speed: 0, color: "", len: 0 }));
    }
    if (clouds.length < maxClouds && Math.random() < 0.1) {
      clouds.push(resetCloud({ x: 0, y: 0, maxRadius: 0, tick: 0, maxTick: 1 }));
    }

    arcs.forEach((arc) => {
      ctx.strokeStyle = arc.color;
      ctx.beginPath();
      const start = arc.rad;
      arc.rad += arc.speed;
      ctx.arc(cx, cy, arc.len, start, arc.rad);
      ctx.stroke();
      if (arc.rad > 0) resetArc(arc);
    });

    clouds.forEach((cloud) => {
      cloud.tick += 1;
      const size = cloud.maxRadius * (Math.cos((cloud.tick / cloud.maxTick) * TAU - Math.PI) + 1);
      ctx.drawImage(puff, cloud.x - size / 2, cloud.y - size / 2, size, size);
      if (cloud.tick > cloud.maxTick) resetCloud(cloud);
    });

    ctx.restore();
  };

  paintShell();
  return loop(drawFrame, { warmup: 120 });
};

/** Rainbow arcs travelling between two clouds inside a rounded panel. */
export function RainbowTransfer(props: RainbowTransferProps) {
  return (
    <CanvasHost
      {...props}
      setup={setupTransfer}
      options={null}
      defaultHeight={360}
      surfaceClassName="mxac-rainbow-transfer"
      label="Rainbow arc transfer animation"
    />
  );
}
