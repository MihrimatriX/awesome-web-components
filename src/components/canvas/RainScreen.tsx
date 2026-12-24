"use client";

import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, rand, TAU, toNumber } from "../core/utils";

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

/** A pre-rendered drop: its outline (for the refraction) and its shading. */
interface DropShape {
  round: boolean;
  /** Outline in units of the drop's own radii. */
  outline: Path2D;
  sprite: HTMLCanvasElement;
}

interface Runner {
  x: number;
  y: number;
  shape: DropShape;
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
}

const SHAPES_PER_KIND = 10;
/** Half-size of a drop sprite in drop radii; leaves room for the contact shadow. */
const SPRITE_EXTENT = 1.6;
/** Radius the sprites are drawn at; the largest drops are about this big at DPR 2. */
const SPRITE_RADIUS = 26;
const BACKDROP_EVERY = 6;

function createSurface(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(width));
  canvas.height = Math.max(1, Math.ceil(height));
  return { canvas, ctx: canvas.getContext("2d")! };
}

/** Outline of a drop at the origin with radii 1 × 1. */
function dropOutline(round: boolean): Path2D {
  const path = new Path2D();
  const lean = rand(-0.46, 0.46);

  if (round) {
    path.moveTo(-0.42 + lean * 0.18, -0.78);
    path.bezierCurveTo(
      -0.08 + lean * 0.82,
      -1.02,
      0.62 + lean * 0.58,
      -0.86,
      0.88 + lean * 0.26,
      -0.32,
    );
    path.bezierCurveTo(1.08, 0.36, 0.42, 0.98, -0.12, 0.96);
    path.bezierCurveTo(-0.88, 0.88, -1, -0.22, -0.42 + lean * 0.18, -0.78);
    path.closePath();
    return path;
  }

  const shoulder = rand(0.48, 1.08);
  const belly = rand(0.78, 1.18);
  const tail = rand(0.9, 1.38);
  const cap = rand(0.18, 0.46);
  path.moveTo(-cap + lean * 0.22, -tail);
  path.bezierCurveTo(
    -cap * 0.35 + lean * 0.64,
    -tail - 0.1,
    cap * 0.85 + lean * 0.7,
    -tail + 0.02,
    cap + lean * 0.36,
    -tail + 0.18,
  );
  path.bezierCurveTo(shoulder + lean, -0.38, belly * 0.92 + lean * 0.18, 0.36, 0.22, 0.96);
  path.bezierCurveTo(
    -belly * 0.98,
    0.56,
    -shoulder * 0.78 + lean * 0.22,
    -0.48,
    lean * 0.32,
    -tail,
  );
  path.closePath();
  return path;
}

/**
 * Draws a drop's shadow, shading, rim and highlights once. Doing this per drop per
 * frame (a clip, two gradients and four strokes each) was most of the effect's cost.
 */
function createDropShape(round: boolean): DropShape {
  const outline = dropOutline(round);
  const rx = SPRITE_RADIUS;
  const ry = rx * (round ? 1.6 : 3.4);
  const { canvas, ctx } = createSurface(rx * SPRITE_EXTENT * 2, ry * SPRITE_EXTENT * 2);
  const glint = rand(0.55, 1);
  const scaled = (grow: number) => {
    const path = new Path2D();
    path.addPath(outline, new DOMMatrix([rx * grow, 0, 0, ry * grow, 0, 0]));
    return path;
  };
  const body = scaled(1);

  ctx.translate(canvas.width / 2, canvas.height / 2);

  // Soft contact shadow, kept outside the glass so the refraction stays clear.
  ctx.save();
  ctx.translate(rx * 0.22, ry * 0.15);
  ctx.fillStyle = "rgba(0, 0, 0, 0.08)";
  ctx.fill(scaled(1.22));
  ctx.fill(scaled(1.08));
  ctx.restore();
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = "#000";
  ctx.fill(body);
  ctx.globalCompositeOperation = "source-over";

  // The refraction shows the backdrop with its haze; glass over it reads darker.
  ctx.fillStyle = "rgba(0, 8, 14, 0.11)";
  ctx.fill(body);

  const shade = ctx.createRadialGradient(
    -rx * 0.42,
    -ry * 0.48,
    0,
    rx * 0.08,
    ry * 0.08,
    ry * 1.18,
  );
  shade.addColorStop(0, "rgba(255, 255, 255, 0.24)");
  shade.addColorStop(0.16, "rgba(241, 249, 255, 0.1)");
  shade.addColorStop(0.58, "rgba(0, 8, 13, 0.02)");
  shade.addColorStop(1, "rgba(0, 0, 0, 0.24)");
  ctx.fillStyle = shade;
  ctx.fill(body);

  const rim = ctx.createLinearGradient(-rx * 1.1, 0, rx * 1.1, 0);
  rim.addColorStop(0, "rgba(255, 255, 255, 0.22)");
  rim.addColorStop(0.38, "rgba(255, 255, 255, 0)");
  rim.addColorStop(0.72, "rgba(255, 255, 255, 0)");
  rim.addColorStop(1, "rgba(5, 10, 14, 0.24)");
  ctx.fillStyle = rim;
  ctx.fill(body);

  ctx.strokeStyle = "rgba(238, 249, 255, 0.5)";
  ctx.lineWidth = rx * 0.1;
  ctx.stroke(body);
  ctx.strokeStyle = "rgba(0, 6, 10, 0.2)";
  ctx.lineWidth = rx * 0.08;
  ctx.stroke(scaled(0.82));

  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = `rgba(255, 255, 255, ${0.5 * glint})`;
  ctx.lineWidth = rx * 0.13;
  ctx.beginPath();
  ctx.moveTo(-rx * 0.48, -ry * 0.58);
  ctx.bezierCurveTo(-rx * 0.82, -ry * 0.18, -rx * 0.62, ry * 0.36, -rx * 0.26, ry * 0.54);
  ctx.stroke();
  ctx.fillStyle = `rgba(255, 255, 255, ${0.72 * glint})`;
  ctx.beginPath();
  ctx.ellipse(-rx * 0.28, -ry * 0.5, rx * 0.18, ry * 0.08, -0.52, 0, TAU);
  ctx.fill();

  return { round, outline, sprite: canvas };
}

/** A 1px-wide strip that fades along its length; stretched to any streak or trail. */
function createStrip(stops: ReadonlyArray<readonly [number, number]>): HTMLCanvasElement {
  const { canvas, ctx } = createSurface(1, 128);
  const gradient = ctx.createLinearGradient(0, 0, 0, 128);
  for (const [offset, alpha] of stops) {
    gradient.addColorStop(offset, `rgba(233, 246, 255, ${alpha})`);
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1, 128);
  return canvas;
}

function createBeadSprite(): HTMLCanvasElement {
  const { canvas, ctx } = createSurface(32, 32);
  const glow = ctx.createRadialGradient(11.5, 10.9, 0, 16, 16, 57.6);
  glow.addColorStop(0, "rgba(255, 255, 255, 1)");
  glow.addColorStop(0.34, "rgba(205, 225, 232, 0.24)");
  glow.addColorStop(0.58, "rgba(5, 12, 18, 0.18)");
  glow.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = glow;
  ctx.arc(16, 16, 16, 0, TAU);
  ctx.fill();
  return canvas;
}

/** An out-of-focus city light. The stops fake the blur, so no canvas filter is needed. */
function createLightSprite(light: Light): HTMLCanvasElement {
  const size = 64;
  const { canvas, ctx } = createSurface(size, size);
  const spot = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  spot.addColorStop(0, `hsla(${light.hue}, 70%, 64%, ${light.alpha * 0.5})`);
  spot.addColorStop(0.25, `hsla(${light.hue}, 69%, 60%, ${light.alpha * 0.32})`);
  spot.addColorStop(0.55, `hsla(${light.hue}, 68%, 57%, ${light.alpha * 0.1})`);
  spot.addColorStop(1, `hsla(${light.hue}, 68%, 56%, 0)`);
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

/** Window shine and vignette. Both are smooth, so a quarter-size copy is plenty. */
function createOverlay(w: number, h: number): HTMLCanvasElement {
  const { canvas, ctx } = createSurface(w / 4, h / 4);
  ctx.scale(canvas.width / w, canvas.height / h);
  const shine = ctx.createLinearGradient(0, 0, w, h);
  shine.addColorStop(0, "rgba(255, 255, 255, 0.085)");
  shine.addColorStop(0.22, "rgba(255, 255, 255, 0.02)");
  shine.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = shine;
  ctx.fillRect(0, 0, w, h);
  const reach = Math.max(w, h) * 0.72;
  const vignette = ctx.createRadialGradient(w / 2, h * 0.44, 0, w / 2, h * 0.44, reach);
  vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
  vignette.addColorStop(1, "rgba(0, 0, 0, 0.28)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);
  return canvas;
}

const setupRain: CanvasSetup<RainOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  density: budget,
  options,
  pointer,
}) => {
  let tick = 0;
  let frameCount = 0;
  const densityValue = options().density * Math.max(0.6, budget);
  const short = Math.min(w, h);

  const beadCount = Math.floor(
    Math.min(920, Math.max(120, Math.floor((w * h) / 520))) * densityValue,
  );
  const runnerCount = Math.floor(
    Math.min(82, Math.max(16, Math.min(w / 7, (w * h) / 2400))) * densityValue,
  );
  const streakCount = Math.floor(Math.min(120, Math.max(24, Math.floor(w / 5))) * densityValue);
  const lightCount = Math.min(40, Math.max(12, Math.floor(w / 21)));

  const lights: Light[] = Array.from({ length: lightCount }, () => ({
    x: Math.random() * w,
    y: rand(h * 0.08, h * 0.72),
    r: rand(short * 0.025, short * 0.13),
    hue: Math.random() > 0.42 ? rand(28, 48) : rand(176, 214),
    alpha: rand(0.12, 0.36),
    drift: rand(-0.16, 0.16),
    phase: Math.random() * TAU,
  }));
  lights.push(
    { x: w * 0.27, y: h * 0.38, r: short * 0.18, hue: 42, alpha: 0.38, drift: 0.07, phase: 0.5 },
    { x: w * 0.76, y: h * 0.23, r: short * 0.16, hue: 188, alpha: 0.28, drift: -0.05, phase: 2.2 },
  );
  const lightSprites = lights.map(createLightSprite);

  const silhouettes: Silhouette[] = [];
  for (let x = -Math.random() * 32; x < w + 80; x += rand(24, 64)) {
    silhouettes.push({
      x,
      width: rand(18, 58),
      top: rand(h * 0.44, h * 0.76),
      alpha: rand(0.22, 0.62),
    });
  }

  const shapes = Array.from({ length: SHAPES_PER_KIND * 2 }, (_, i) =>
    createDropShape(i < SHAPES_PER_KIND),
  );
  const beadSprite = createBeadSprite();
  const streakSprite = createStrip([
    [0, 0],
    [0.52, 1],
    [1, 0],
  ]);
  const trailSprite = createStrip([
    [0, 0],
    [0.62, 0.3],
    [1, 1],
  ]);
  const overlay = createOverlay(w, h);

  const resetStreak = (streak = {} as Streak, randomY = true): Streak => {
    streak.length = rand(h * 0.18, h * 0.62);
    streak.x = Math.random() * w;
    streak.y = randomY ? Math.random() * h : rand(-h * 0.35, 0);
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
    const shape = shapes[Math.floor(Math.random() * shapes.length)]!;
    drop.shape = shape;
    drop.x = Math.random() * w;
    drop.y = randomY ? rand(-h * 0.08, h * 0.92) : rand(-h * 0.55, -18);
    drop.rx = shape.round ? rand(4.4, 13.5) : rand(3.2, 9.4);
    drop.ry = drop.rx * (shape.round ? rand(1.05, 2.1) : rand(2.4, 4.8));
    drop.speed = rand(0.05, 0.48) + drop.rx * 0.035;
    drop.trail = shape.round ? rand(22, 90) : rand(58, 240);
    drop.phase = Math.random() * TAU;
    drop.alpha = rand(0.42, 0.86);
    drop.mass = rand(0.7, 1.8);
    drop.pause = Math.random() > 0.58 ? rand(12, 100) : 0;
    drop.refractX = rand(-10, 10);
    drop.refractY = rand(-12, 4);
    return drop;
  };

  const beads = Array.from({ length: beadCount }, () => resetBead());
  const runners = Array.from({ length: runnerCount }, () => resetRunner());
  const streaks = Array.from({ length: streakCount }, () => resetStreak());

  const { canvas: backdrop, ctx: backdropCtx } = createSurface(w, h);
  const sky = backdropCtx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#172938");
  sky.addColorStop(0.36, "#243d4b");
  sky.addColorStop(0.68, "#14212c");
  sky.addColorStop(1, "#05090f");
  const lowFog = backdropCtx.createLinearGradient(0, h * 0.45, 0, h);
  lowFog.addColorStop(0, "rgba(120, 153, 160, 0.02)");
  lowFog.addColorStop(0.38, "rgba(38, 57, 65, 0.28)");
  lowFog.addColorStop(1, "rgba(0, 0, 0, 0.62)");

  // The refraction fills each drop's outline with this pattern instead of clipping an
  // image to it; an anti-aliased clip per drop is far slower.
  let refraction: CanvasPattern | null = null;
  const refractionMatrix = new DOMMatrix();
  let paintedCity = false;

  const paintBackdrop = () => {
    const time = tick * 0.006;
    paintedCity = options().showCity;
    backdropCtx.fillStyle = sky;
    backdropCtx.fillRect(0, 0, w, h);
    lights.forEach((light, i) => {
      const x = light.x + Math.sin(time + light.phase) * light.drift * 28;
      const y = light.y + Math.cos(time * 0.7 + light.phase) * light.drift * 16;
      const reach = light.r + 20;
      backdropCtx.drawImage(lightSprites[i]!, x - reach, y - reach, reach * 2, reach * 2);
    });

    if (paintedCity) {
      for (const shape of silhouettes) {
        backdropCtx.fillStyle = `rgba(3, 8, 12, ${shape.alpha})`;
        backdropCtx.fillRect(shape.x, shape.top, shape.width, h - shape.top);
      }
    }

    backdropCtx.fillStyle = lowFog;
    backdropCtx.fillRect(0, h * 0.42, w, h * 0.58);
    // Haze on the pane.
    backdropCtx.fillStyle = "rgba(216, 232, 238, 0.055)";
    backdropCtx.fillRect(0, 0, w, h);
    refraction = ctx.createPattern(backdrop, "repeat");
  };

  const pulse = { x: w / 2, y: h / 2, life: 0 };
  const onPointer = (event: PointerEvent) => {
    if (!options().interactive) return;
    Object.assign(pulse, pointer(event), { life: 1 });
  };
  const events = new AbortController();
  canvas.addEventListener("pointerdown", onPointer, { signal: events.signal });
  canvas.addEventListener("pointermove", onPointer, { signal: events.signal });

  const step = () => {
    const speed = options().speed;
    const pushing = pulse.life > 0.01;
    tick += speed;

    for (const streak of streaks) {
      streak.y += streak.speed * speed;
      streak.x += streak.sway * 0.018 * speed;
      if (streak.y - streak.length > h) resetStreak(streak, false);
    }

    for (const bead of beads) {
      bead.life -= 1;
      bead.wobble += 0.018 * speed;
      bead.y += bead.vy * speed;
      bead.x += Math.sin(bead.wobble) * 0.015 * speed;

      if (pushing) {
        const dx = bead.x - pulse.x;
        const dy = bead.y - pulse.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < 120) {
          bead.x += (dx / Math.max(1, d)) * pulse.life * 1.4;
          bead.y += (dy / Math.max(1, d)) * pulse.life * 0.8;
        }
      }

      if (bead.life <= 0 || bead.y > h + 8) resetBead(bead, false);
    }

    for (const drop of runners) {
      drop.phase += 0.012 * speed;
      if (drop.pause > 0) {
        drop.pause -= speed;
        drop.y += drop.speed * 0.14 * speed;
      } else {
        drop.y += drop.speed * speed;
        if (Math.random() < 0.006) drop.pause = rand(8, 46);
        if (drop.ry > drop.rx * 2.8) drop.speed += 0.006 * speed;
      }
      drop.x += Math.sin(drop.phase) * 0.06 * drop.mass * speed;

      if (pushing) {
        const dx = drop.x - pulse.x;
        const dy = drop.y - pulse.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < 132) {
          drop.x += (dx / Math.max(1, d)) * pulse.life * 2.4;
          drop.speed += pulse.life * 0.016;
        }
      }

      // Drops swallow the beads they roll over and grow a little.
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
    }

    pulse.life *= 0.94 ** Math.max(0.2, speed);
  };

  const drawRunner = (drop: Runner) => {
    const { rx, ry, shape } = drop;
    const top = drop.y - drop.trail;
    const trailHeight = drop.trail - ry * 0.2;

    if (trailHeight > 0) {
      const trailWidth = Math.max(0.8, rx * 0.26);
      ctx.save();
      // A slight shear stands in for the wiggle of the water track.
      ctx.transform(1, 0, (-Math.sin(drop.phase) * rx * 0.5) / trailHeight, 1, drop.x, drop.y);
      ctx.globalAlpha = drop.alpha * 0.25;
      ctx.drawImage(trailSprite, -trailWidth / 2, top - drop.y, trailWidth, trailHeight);
      ctx.restore();
    }

    if (drop.y + ry * SPRITE_EXTENT < 0 || drop.y - ry * SPRITE_EXTENT > h) return;

    ctx.save();
    ctx.translate(drop.x, drop.y);
    ctx.rotate(Math.sin(drop.phase) * 0.05);
    if (refraction) {
      // Glass magnifies what is behind it about two times, slightly off-centre.
      const zoom = 1.9;
      // Stay on the backdrop: past its edge the pattern would wrap to the other side.
      const reachX = Math.min(w / 2, rx);
      const reachY = Math.min(h / 2, ry);
      const x = clamp(drop.x + drop.refractX, reachX, w - reachX);
      const y = clamp(drop.y + drop.refractY, reachY, h - reachY);
      refractionMatrix.a = zoom / rx;
      refractionMatrix.d = zoom / ry;
      refractionMatrix.e = (-x * zoom) / rx;
      refractionMatrix.f = (-y * zoom) / ry;
      refraction.setTransform(refractionMatrix);
      ctx.save();
      ctx.scale(rx, ry);
      ctx.globalAlpha = 0.96;
      ctx.fillStyle = refraction;
      ctx.fill(shape.outline);
      ctx.restore();
    }
    ctx.globalAlpha = drop.alpha;
    ctx.drawImage(
      shape.sprite,
      -rx * SPRITE_EXTENT,
      -ry * SPRITE_EXTENT,
      rx * SPRITE_EXTENT * 2,
      ry * SPRITE_EXTENT * 2,
    );
    ctx.restore();
  };

  const render = () => {
    // The backdrop drifts well under a pixel per frame, so repainting it every few
    // frames is invisible and skips the costliest draw call. A showCity flip is immediate.
    if (frameCount % BACKDROP_EVERY === 0 || paintedCity !== options().showCity) paintBackdrop();
    frameCount += 1;

    ctx.globalAlpha = 1;
    ctx.drawImage(backdrop, 0, 0, w, h);

    for (const streak of streaks) {
      ctx.globalAlpha = streak.alpha;
      ctx.drawImage(
        streakSprite,
        streak.x - streak.width / 2,
        streak.y - streak.length,
        streak.width,
        streak.length,
      );
    }

    for (const bead of beads) {
      ctx.globalAlpha = bead.alpha;
      ctx.drawImage(
        beadSprite,
        bead.x - bead.r,
        bead.y - bead.r * bead.squash,
        bead.r * 2,
        bead.r * 2 * bead.squash,
      );
    }

    runners.forEach(drawRunner);

    ctx.globalAlpha = 1;
    ctx.drawImage(overlay, 0, 0, w, h);
  };

  const stop = loop(step, { nativeSpeed: true, render });
  return () => {
    stop();
    events.abort();
  };
};

/** Rain on a window pane: beads, running drops with refraction and an optional city behind. */
export function RainScreen({
  density = 1,
  speed = 1,
  interactive = true,
  showCity = true,
  ...rest
}: RainScreenProps) {
  const densityValue = toNumber(density, 1, 0.2, 2.4);
  return (
    <CanvasHost
      {...rest}
      speed={speed}
      setup={setupRain}
      resetKey={String(densityValue)}
      options={{
        density: densityValue,
        speed: toNumber(speed, 1, 0, 4),
        interactive: Boolean(interactive),
        showCity: Boolean(showCity),
      }}
      followsPointer={Boolean(interactive)}
      defaultHeight={360}
      surfaceClassName="mxac-rain-screen"
      label="Rain on glass animation"
    />
  );
}
