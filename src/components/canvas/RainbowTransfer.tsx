"use client";

import { forwardRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps } from "../core/types";
import { TAU } from "../core/utils";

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

const setupTransfer: CanvasSetup<null> = ({
  loop,
  ctx,
  width: w,
  height: h,
  density,
}) => {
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

  const roundedPanel = () => {
    const radius = s * 0.19;
    ctx.beginPath();
    ctx.moveTo(ox + radius, oy);
    ctx.lineTo(ox + s - radius, oy);
    ctx.quadraticCurveTo(ox + s, oy, ox + s, oy + radius);
    ctx.lineTo(ox + s, oy + s - radius);
    ctx.quadraticCurveTo(ox + s, oy + s, ox + s - radius, oy + s);
    ctx.lineTo(ox + radius, oy + s);
    ctx.quadraticCurveTo(ox, oy + s, ox, oy + s - radius);
    ctx.lineTo(ox, oy + radius);
    ctx.quadraticCurveTo(ox, oy, ox + radius, oy);
    ctx.closePath();
  };

  const paintShell = () => {
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#222";
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.72)";
    ctx.shadowBlur = Math.max(8, s * 0.035);
    roundedPanel();
    ctx.fillStyle = "#333";
    ctx.fill();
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
    cloud.x = Math.random() < 0.5 ? cloudCx1 : cloudCx2;
    cloud.x += Math.random() * s * 0.1 * (Math.random() < 0.5 ? 1 : -1);
    cloud.y = cy + Math.random() * s * 0.02 * (Math.random() < 0.5 ? 1 : -1);
    cloud.maxRadius = s * 0.06 + s * 0.02 * Math.random();
    cloud.tick = 0;
    cloud.maxTick = (40 + 10 * Math.random()) | 0;
    return cloud;
  };

  const drawFrame = () => {
    ctx.fillStyle = "rgba(0,0,0,.04)";
    roundedPanel();
    ctx.fill();

    ctx.save();
    roundedPanel();
    ctx.clip();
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
      ctx.arc(cx, cy, arc.len, arc.rad, (arc.rad += arc.speed));
      ctx.stroke();
      if (arc.rad > 0) resetArc(arc);
    });

    clouds.forEach((cloud) => {
      cloud.tick += 1;
      const radius =
        cloud.maxRadius *
        (Math.cos((cloud.tick / cloud.maxTick) * TAU - Math.PI) / 2 + 0.5);
      const gradient = ctx.createRadialGradient(
        cloud.x,
        cloud.y,
        0,
        cloud.x,
        cloud.y,
        Math.max(0.01, radius),
      );
      gradient.addColorStop(0, "rgba(255,255,255,1)");
      gradient.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(cloud.x, cloud.y, Math.max(0, radius), 0, TAU);
      ctx.fill();
      if (cloud.tick > cloud.maxTick) resetCloud(cloud);
    });

    ctx.restore();
  };

  paintShell();
  for (let i = 0; i < 120; i += 1) drawFrame();
  return loop(drawFrame);
};

/** Rainbow arcs travelling between two clouds inside a rounded panel. */
export const RainbowTransfer = forwardRef<HTMLDivElement, RainbowTransferProps>(
  function RainbowTransfer(props, ref) {
    return (
      <CanvasHost
        {...props}
        ref={ref}
        setup={setupTransfer}
        options={null}
        defaultHeight={360}
        surfaceClassName="aw-rainbow-transfer"
        label="Rainbow arc transfer animation"
      />
    );
  },
);
