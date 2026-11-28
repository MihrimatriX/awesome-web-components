"use client";

import { forwardRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { TAU, clamp, pointerPosition, rand, toNumber } from "../core/utils";

export interface RainScreenProps extends CanvasEffectProps, InteractiveProps {
  /** Amount of drops, trails and beads (0.2–2.4). Rebuilds the scene when changed. @default 1 */
  density?: number;
  /** Draw the blurred city skyline behind the glass. @default true */
  showCity?: boolean;
}

interface RainOptions {
  density: number;
  speed: number;
  interactive: boolean;
  showCity: boolean;
}

interface Light {
  x: number;
  y: number;
  r: number;
  hue: number;
  alpha: number;
  drift: number;
  phase: number;
  sprite?: HTMLCanvasElement;
}

interface Silhouette {
  x: number;
  width: number;
  top: number;
  alpha: number;
}

interface Streak {
  x: number;
  y: number;
  length: number;
  speed: number;
  alpha: number;
  width: number;
  sway: number;
}

interface Bead {
  x: number;
  y: number;
  r: number;
  alpha: number;
  life: number;
  vy: number;
  wobble: number;
  squash: number;
}

interface Runner {
  x: number;
  y: number;
  round: boolean;
  rx: number;
  ry: number;
  speed: number;
  trail: number;
  phase: number;
  alpha: number;
  mass: number;
  pause: number;
  refractX: number;
  refractY: number;
  shoulder: number;
  belly: number;
  tail: number;
  lean: number;
  glint: number;
  topWidth: number;
}

const setupRain: CanvasSetup<RainOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  density: budget,
  options,
}) => {
  let tick = 0;
  let frameCount = 0;
  const densityValue = options().density * Math.max(0.6, budget);
  const backdrop = document.createElement("canvas");
  const backdropCtx = backdrop.getContext("2d");
  if (!backdropCtx) return undefined;
  backdrop.width = w;
  backdrop.height = h;

  const beads: Bead[] = [];
  const runners: Runner[] = [];
  const streaks: Streak[] = [];
  const bokeh: Light[] = [];
  const silhouettes: Silhouette[] = [];
  let pointerPulse = { x: w / 2, y: h / 2, life: 0 };

  const beadCount = Math.floor(
    Math.min(920, Math.max(280, Math.floor((w * h) / 520))) * densityValue,
  );
  const runnerCount = Math.floor(
    Math.min(82, Math.max(34, Math.floor(w / 7))) * densityValue,
  );
  const streakCount = Math.floor(
    Math.min(120, Math.max(48, Math.floor(w / 5))) * densityValue,
  );
  const lightCount = Math.min(40, Math.max(18, Math.floor(w / 21)));

  for (let i = 0; i < lightCount; i += 1) {
    bokeh.push({
      x: Math.random() * w,
      y: rand(h * 0.08, h * 0.72),
      r: rand(Math.min(w, h) * 0.025, Math.min(w, h) * 0.13),
      hue: Math.random() > 0.42 ? rand(28, 48) : rand(176, 214),
      alpha: rand(0.12, 0.36),
      drift: rand(-0.16, 0.16),
      phase: Math.random() * TAU,
    });
  }
  bokeh.push(
    {
      x: w * 0.27,
      y: h * 0.38,
      r: Math.min(w, h) * 0.18,
      hue: 42,
      alpha: 0.38,
      drift: 0.07,
      phase: 0.5,
    },
    {
      x: w * 0.76,
      y: h * 0.23,
      r: Math.min(w, h) * 0.16,
      hue: 188,
      alpha: 0.28,
      drift: -0.05,
      phase: 2.2,
    },
  );

  // Blur each light once up front; a canvas blur filter every frame was the
  // single most expensive call in this effect.
  bokeh.forEach((light) => {
    const pad = 26;
    const size = Math.ceil((light.r + pad) * 2);
    const center = size / 2;
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = size;
    light.sprite = sprite;
    const spriteCtx = sprite.getContext("2d");
    if (!spriteCtx) return;
    const spot = spriteCtx.createRadialGradient(
      center,
      center,
      0,
      center,
      center,
      light.r,
    );
    spot.addColorStop(0, `hsla(${light.hue}, 72%, 72%, ${light.alpha})`);
    spot.addColorStop(
      0.34,
      `hsla(${light.hue}, 68%, 56%, ${light.alpha * 0.32})`,
    );
    spot.addColorStop(1, "rgba(255,255,255,0)");
    spriteCtx.filter = "blur(13px)";
    spriteCtx.fillStyle = spot;
    spriteCtx.arc(center, center, light.r, 0, TAU);
    spriteCtx.fill();
  });

  // Always built so toggling showCity is instant; it is only skipped when drawing.
  {
    for (let x = -Math.random() * 32; x < w + 80; x += rand(24, 64)) {
      silhouettes.push({
        x,
        width: rand(18, 58),
        top: rand(h * 0.44, h * 0.76),
        alpha: rand(0.22, 0.62),
      });
    }
  }

  const resetStreak = (streak = {} as Streak, randomY = true): Streak => {
    streak.x = Math.random() * w;
    streak.y = randomY ? Math.random() * h : rand(-h * 0.35, 0);
    streak.length = rand(h * 0.18, h * 0.62);
    streak.speed = rand(2.6, 7.2);
    streak.alpha = rand(0.04, 0.16);
    streak.width = rand(0.35, 1.15);
    streak.sway = rand(-0.4, 0.4);
    return streak;
  };

  const resetBead = (bead = {} as Bead, randomY = true): Bead => {
    bead.x = Math.random() * w;
    bead.y = randomY ? Math.random() * h : rand(-24, 0);
    bead.r = Math.random() > 0.88 ? rand(1.5, 3.1) : rand(0.35, 1.35);
    bead.alpha = rand(0.07, 0.32);
    bead.life = rand(180, 680);
    bead.vy = rand(0.001, 0.012);
    bead.wobble = Math.random() * TAU;
    bead.squash = rand(0.82, 1.26);
    return bead;
  };

  const resetRunner = (drop = {} as Runner, randomY = true): Runner => {
    drop.x = Math.random() * w;
    drop.y = randomY ? rand(-h * 0.08, h * 0.92) : rand(-h * 0.55, -18);
    drop.round = Math.random() > 0.42;
    drop.rx = drop.round ? rand(4.4, 13.5) : rand(3.2, 9.4);
    drop.ry = drop.rx * (drop.round ? rand(1.05, 2.1) : rand(2.4, 4.8));
    drop.speed = rand(0.05, 0.48) + drop.rx * 0.035;
    drop.trail = drop.round ? rand(22, 90) : rand(58, 240);
    drop.phase = Math.random() * TAU;
    drop.alpha = rand(0.42, 0.86);
    drop.mass = rand(0.7, 1.8);
    drop.pause = Math.random() > 0.58 ? rand(12, 100) : 0;
    drop.refractX = rand(-10, 10);
    drop.refractY = rand(-12, 4);
    drop.shoulder = rand(0.48, 1.08);
    drop.belly = rand(0.78, 1.18);
    drop.tail = drop.round ? rand(0.72, 0.98) : rand(0.9, 1.38);
    drop.lean = rand(-0.46, 0.46);
    drop.glint = rand(0.55, 1);
    drop.topWidth = drop.round ? rand(0.42, 0.88) : rand(0.18, 0.46);
    return drop;
  };

  // One pre-rendered bead (alpha 1, radius 16) scaled per bead is far cheaper
  // than a fresh radial gradient for each of the ~900 beads every frame.
  const beadSprite = document.createElement("canvas");
  beadSprite.width = beadSprite.height = 32;
  const spriteCtx = beadSprite.getContext("2d");
  if (!spriteCtx) return undefined;
  const spriteGlow = spriteCtx.createRadialGradient(11.5, 10.9, 0, 16, 16, 57.6);
  spriteGlow.addColorStop(0, "rgba(255,255,255,1)");
  spriteGlow.addColorStop(0.34, "rgba(205,225,232,.24)");
  spriteGlow.addColorStop(0.58, "rgba(5,12,18,.18)");
  spriteGlow.addColorStop(1, "rgba(255,255,255,0)");
  spriteCtx.fillStyle = spriteGlow;
  spriteCtx.arc(16, 16, 16, 0, TAU);
  spriteCtx.fill();

  for (let i = 0; i < beadCount; i += 1) beads.push(resetBead());
  for (let i = 0; i < runnerCount; i += 1) runners.push(resetRunner());
  for (let i = 0; i < streakCount; i += 1) streaks.push(resetStreak());

  const paintBackdrop = () => {
    const time = tick * 0.006;
    const base = backdropCtx.createLinearGradient(0, 0, 0, h);
    base.addColorStop(0, "#172938");
    base.addColorStop(0.36, "#243d4b");
    base.addColorStop(0.68, "#14212c");
    base.addColorStop(1, "#05090f");
    backdropCtx.fillStyle = base;
    backdropCtx.fillRect(0, 0, w, h);
    bokeh.forEach((light) => {
      const x = light.x + Math.sin(time + light.phase) * light.drift * 28;
      const y =
        light.y + Math.cos(time * 0.7 + light.phase) * light.drift * 16;
      if (!light.sprite) return;
    const half = light.sprite.width / 2;
      backdropCtx.drawImage(light.sprite, x - half, y - half);
    });

    if (options().showCity) {
      silhouettes.forEach((shape) => {
        backdropCtx.fillStyle = `rgba(3, 8, 12, ${shape.alpha})`;
        backdropCtx.fillRect(
          shape.x,
          shape.top,
          shape.width,
          h - shape.top,
        );
      });
    }

    const lowFog = backdropCtx.createLinearGradient(0, h * 0.45, 0, h);
    lowFog.addColorStop(0, "rgba(120, 153, 160, 0.02)");
    lowFog.addColorStop(0.38, "rgba(38, 57, 65, 0.28)");
    lowFog.addColorStop(1, "rgba(0, 0, 0, 0.62)");
    backdropCtx.fillStyle = lowFog;
    backdropCtx.fillRect(0, h * 0.42, w, h * 0.58);
  };

  const drawDropPath = (
    targetCtx: CanvasRenderingContext2D,
    drop: Runner,
    grow = 1,
  ) => {
    const rx = drop.rx * grow;
    const ry = drop.ry * grow;
    const lean = (drop.lean + Math.sin(drop.phase) * 0.08) * rx;
    if (drop.round) {
      targetCtx.beginPath();
      targetCtx.moveTo(
        drop.x - rx * 0.42 + lean * 0.18,
        drop.y - ry * 0.78,
      );
      targetCtx.bezierCurveTo(
        drop.x - rx * 0.08 + lean * 0.82,
        drop.y - ry * 1.02,
        drop.x + rx * 0.62 + lean * 0.58,
        drop.y - ry * 0.86,
        drop.x + rx * 0.88 + lean * 0.26,
        drop.y - ry * 0.32,
      );
      targetCtx.bezierCurveTo(
        drop.x + rx * 1.08,
        drop.y + ry * 0.36,
        drop.x + rx * 0.42,
        drop.y + ry * 0.98,
        drop.x - rx * 0.12,
        drop.y + ry * 0.96,
      );
      targetCtx.bezierCurveTo(
        drop.x - rx * 0.88,
        drop.y + ry * 0.88,
        drop.x - rx * 1,
        drop.y - ry * 0.22,
        drop.x - rx * 0.42 + lean * 0.18,
        drop.y - ry * 0.78,
      );
      targetCtx.closePath();
      return;
    }

    const shoulder = drop.shoulder * rx;
    const belly = drop.belly * rx;
    const tail = drop.tail * ry;
    const cap = drop.topWidth * rx;
    targetCtx.beginPath();
    targetCtx.moveTo(drop.x - cap + lean * 0.22, drop.y - tail);
    targetCtx.bezierCurveTo(
      drop.x - cap * 0.35 + lean * 0.64,
      drop.y - tail - ry * 0.1,
      drop.x + cap * 0.85 + lean * 0.7,
      drop.y - tail + ry * 0.02,
      drop.x + cap + lean * 0.36,
      drop.y - tail + ry * 0.18,
    );
    targetCtx.bezierCurveTo(
      drop.x + shoulder + lean,
      drop.y - ry * 0.38,
      drop.x + belly * 0.92 + lean * 0.18,
      drop.y + ry * 0.36,
      drop.x + rx * 0.22,
      drop.y + ry * 0.96,
    );
    targetCtx.bezierCurveTo(
      drop.x - belly * 0.98,
      drop.y + ry * 0.56,
      drop.x - shoulder * 0.78 + lean * 0.22,
      drop.y - ry * 0.48,
      drop.x + lean * 0.32,
      drop.y - tail,
    );
    targetCtx.closePath();
  };

  const drawRefractedBackdrop = (drop: Runner) => {
    const dx = drop.x - drop.rx * 2.25;
    const dy = drop.y - drop.ry * 1.42;
    const dw = drop.rx * 4.5;
    const dh = drop.ry * 2.95;
    const sw = Math.max(1, dw * 0.52);
    const sh = Math.max(1, dh * 0.54);
    const sx = clamp(
      drop.x - sw / 2 + drop.refractX,
      0,
      Math.max(1, w - sw),
    );
    const sy = clamp(
      drop.y - sh / 2 + drop.refractY,
      0,
      Math.max(1, h - sh),
    );
    ctx.drawImage(backdrop, sx, sy, sw, sh, dx, dy, dw, dh);
  };

  const drawDropSurface = (drop: Runner) => {
    const rx = drop.rx;
    const ry = drop.ry;

    // Soft contact shadow: two offset fills instead of shadowBlur, which
    // halved the frame rate with ~80 drops on screen.
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${0.08 * drop.alpha})`;
    ctx.translate(rx * 0.22, ry * 0.15);
    drawDropPath(ctx, drop, 1.22);
    ctx.fill();
    drawDropPath(ctx, drop, 1.08);
    ctx.fill();
    ctx.restore();

    ctx.save();
    drawDropPath(ctx, drop);
    ctx.clip();
    ctx.globalAlpha = 0.96;
    drawRefractedBackdrop(drop);
    ctx.globalAlpha = 1;

    const body = ctx.createRadialGradient(
      drop.x - rx * 0.42,
      drop.y - ry * 0.48,
      0,
      drop.x + rx * 0.08,
      drop.y + ry * 0.08,
      ry * 1.18,
    );
    body.addColorStop(0, `rgba(255,255,255,${0.24 * drop.alpha})`);
    body.addColorStop(0.16, `rgba(241,249,255,${0.1 * drop.alpha})`);
    body.addColorStop(0.58, `rgba(0, 8, 13, ${0.02 * drop.alpha})`);
    body.addColorStop(1, `rgba(0, 0, 0, ${0.24 * drop.alpha})`);
    ctx.fillStyle = body;
    ctx.fillRect(drop.x - rx * 2.1, drop.y - ry * 1.4, rx * 4.2, ry * 2.8);

    const rim = ctx.createLinearGradient(
      drop.x - rx * 1.1,
      drop.y,
      drop.x + rx * 1.1,
      drop.y,
    );
    rim.addColorStop(0, `rgba(255,255,255,${0.22 * drop.alpha})`);
    rim.addColorStop(0.38, "rgba(255,255,255,0)");
    rim.addColorStop(0.72, "rgba(255,255,255,0)");
    rim.addColorStop(1, `rgba(5,10,14,${0.24 * drop.alpha})`);
    ctx.fillStyle = rim;
    ctx.fillRect(drop.x - rx * 1.2, drop.y - ry * 1.2, rx * 2.4, ry * 2.4);
    ctx.restore();

    ctx.strokeStyle = `rgba(238, 249, 255, ${0.5 * drop.alpha})`;
    ctx.lineWidth = Math.max(0.65, rx * 0.1);
    drawDropPath(ctx, drop);
    ctx.stroke();

    ctx.strokeStyle = `rgba(0, 6, 10, ${0.2 * drop.alpha})`;
    ctx.lineWidth = Math.max(0.55, rx * 0.08);
    drawDropPath(ctx, drop, 0.82);
    ctx.stroke();

    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * drop.alpha * drop.glint})`;
    ctx.lineWidth = Math.max(0.75, rx * 0.13);
    ctx.beginPath();
    ctx.moveTo(drop.x - rx * 0.48, drop.y - ry * 0.58);
    ctx.bezierCurveTo(
      drop.x - rx * 0.82,
      drop.y - ry * 0.18,
      drop.x - rx * 0.62,
      drop.y + ry * 0.36,
      drop.x - rx * 0.26,
      drop.y + ry * 0.54,
    );
    ctx.stroke();

    ctx.fillStyle = `rgba(255,255,255,${0.72 * drop.alpha * drop.glint})`;
    ctx.beginPath();
    ctx.ellipse(
      drop.x - rx * 0.28,
      drop.y - ry * 0.5,
      Math.max(0.9, rx * 0.18),
      Math.max(1.1, ry * 0.08),
      -0.52,
      0,
      TAU,
    );
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
  };

  const onPointer = (event: PointerEvent) => {
    if (!options().interactive) return;
    pointerPulse = { ...pointerPosition(event, canvas), life: 1 };
  };
  canvas.addEventListener("pointerdown", onPointer);
  canvas.addEventListener("pointermove", onPointer);

  let lastShowCity = options().showCity;
  const anim = () => {
    const speedValue = options().speed;
    tick += speedValue;
    // Repaint the backdrop right away when showCity flips instead of up to 6 frames later.
    if (lastShowCity !== options().showCity) {
      lastShowCity = options().showCity;
      paintBackdrop();
    }

    ctx.globalCompositeOperation = "source-over";
    // The blurred backdrop drifts well under a pixel per frame, so repainting
    // it every few frames is invisible and skips the costliest draw call.
    frameCount += 1;
    if (frameCount % 6 === 1) paintBackdrop();
    ctx.drawImage(backdrop, 0, 0);

    ctx.fillStyle = "rgba(216, 232, 238, 0.055)";
    ctx.fillRect(0, 0, w, h);

    streaks.forEach((streak) => {
      streak.y += streak.speed * speedValue;
      streak.x += streak.sway * 0.018 * speedValue;
      if (streak.y - streak.length > h) resetStreak(streak, false);

      const rain = ctx.createLinearGradient(
        streak.x,
        streak.y - streak.length,
        streak.x,
        streak.y,
      );
      rain.addColorStop(0, "rgba(230,245,255,0)");
      rain.addColorStop(0.52, `rgba(230,245,255,${streak.alpha})`);
      rain.addColorStop(1, "rgba(230,245,255,0)");
      ctx.strokeStyle = rain;
      ctx.lineWidth = streak.width;
      ctx.beginPath();
      ctx.moveTo(streak.x, streak.y - streak.length);
      ctx.lineTo(streak.x + streak.sway, streak.y);
      ctx.stroke();
    });

    beads.forEach((bead) => {
      bead.life -= 1;
      bead.wobble += 0.018 * speedValue;
      bead.y += bead.vy * speedValue;
      bead.x += Math.sin(bead.wobble) * 0.015 * speedValue;

      const dx = bead.x - pointerPulse.x;
      const dy = bead.y - pointerPulse.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (pointerPulse.life > 0 && d < 120) {
        bead.x += (dx / Math.max(1, d)) * pointerPulse.life * 1.4;
        bead.y += (dy / Math.max(1, d)) * pointerPulse.life * 0.8;
      }

      if (bead.life <= 0 || bead.y > h + 8) resetBead(bead, false);

      ctx.globalAlpha = bead.alpha;
      ctx.drawImage(
        beadSprite,
        bead.x - bead.r,
        bead.y - bead.r * bead.squash,
        bead.r * 2,
        bead.r * 2 * bead.squash,
      );
    });
    ctx.globalAlpha = 1;

    runners.forEach((drop) => {
      drop.phase += 0.012 * speedValue;
      if (drop.pause > 0) {
        drop.pause -= speedValue;
        drop.y += drop.speed * 0.14 * speedValue;
      } else {
        drop.y += drop.speed * speedValue;
        if (Math.random() < 0.006) drop.pause = rand(8, 46);
        if (drop.ry > drop.rx * 2.8) drop.speed += 0.006 * speedValue;
      }
      drop.x += Math.sin(drop.phase) * 0.06 * drop.mass * speedValue;

      const dx = drop.x - pointerPulse.x;
      const dy = drop.y - pointerPulse.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (pointerPulse.life > 0 && d < 132) {
        drop.x += (dx / Math.max(1, d)) * pointerPulse.life * 2.4;
        drop.speed += pointerPulse.life * 0.016;
      }

      for (let i = 0; i < beads.length; i += 13) {
        const bead = beads[i]!;
        if (
          Math.abs(bead.x - drop.x) < drop.rx * 1.55 &&
          Math.abs(bead.y - drop.y) < drop.ry * 1.25
        ) {
          drop.ry = Math.min(drop.ry + bead.r * 0.045, drop.rx * 4.1);
          drop.rx = Math.min(drop.rx + bead.r * 0.012, 10);
          bead.alpha *= 0.72;
        }
      }

      if (drop.y - drop.trail > h + drop.ry) resetRunner(drop, false);

      const trail = ctx.createLinearGradient(
        drop.x,
        drop.y - drop.trail,
        drop.x,
        drop.y + drop.ry * 0.8,
      );
      trail.addColorStop(0, "rgba(240,250,255,0)");
      trail.addColorStop(0.62, `rgba(235,247,255,${drop.alpha * 0.075})`);
      trail.addColorStop(1, `rgba(235,247,255,${drop.alpha * 0.25})`);
      ctx.strokeStyle = trail;
      ctx.lineWidth = Math.max(0.8, drop.rx * 0.26);
      ctx.beginPath();
      ctx.moveTo(drop.x, drop.y - drop.trail);
      ctx.bezierCurveTo(
        drop.x + Math.sin(drop.phase) * drop.rx,
        drop.y - drop.trail * 0.56,
        drop.x - Math.cos(drop.phase) * drop.rx * 0.45,
        drop.y - drop.trail * 0.18,
        drop.x,
        drop.y - drop.ry * 0.2,
      );
      ctx.stroke();

      drawDropSurface(drop);
    });

    const shine = ctx.createLinearGradient(0, 0, w, h);
    shine.addColorStop(0, "rgba(255,255,255,0.085)");
    shine.addColorStop(0.22, "rgba(255,255,255,0.02)");
    shine.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = shine;
    ctx.fillRect(0, 0, w, h);

    const vignette = ctx.createRadialGradient(
      w * 0.5,
      h * 0.44,
      0,
      w * 0.5,
      h * 0.44,
      Math.max(w, h) * 0.72,
    );
    vignette.addColorStop(0, "rgba(0,0,0,0)");
    vignette.addColorStop(1, "rgba(0,0,0,0.28)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);

    pointerPulse.life *= Math.pow(0.94, Math.max(0.2, speedValue));
    ctx.globalCompositeOperation = "source-over";
  };

  const stop = loop(anim, { nativeSpeed: true });
  return () => {
    stop();
    canvas.removeEventListener("pointerdown", onPointer);
    canvas.removeEventListener("pointermove", onPointer);
  };
};

/** Rain on a window pane: beads, running drops with refraction and an optional city behind. */
export const RainScreen = forwardRef<HTMLDivElement, RainScreenProps>(
  function RainScreen(
    { density = 1, speed = 1, interactive = true, showCity = true, ...rest },
    ref,
  ) {
    const densityValue = toNumber(density, 1, 0.2, 2.4);
    return (
      <CanvasHost
        {...rest}
        ref={ref}
        setup={setupRain}
        resetKey={String(densityValue)}
        options={{
          density: densityValue,
          speed: toNumber(speed, 1, 0, 3),
          interactive: Boolean(interactive),
          showCity: Boolean(showCity),
        }}
        defaultHeight={360}
        surfaceClassName="aw-rain-screen"
        label="Rain on glass animation"
      />
    );
  },
);

