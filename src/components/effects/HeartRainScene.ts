import type { RefObject } from "react";
import type { CanvasSetup } from "../core/CanvasHost";
import { clamp, rand, TAU } from "../core/utils";
import {
  glaze,
  HEART_SPAN,
  mirror,
  mix,
  type Rgb,
  rgba,
  type Sculpture,
  sculpt,
} from "./HeartRainSculpture";

export interface RainOptions {
  color: string;
  background: string;
  rate: number;
  bpm: number;
  /** Moving, held by `paused`, or a still picture because of reduced motion. */
  motion: "moving" | "paused" | "reduced";
  controls: RefObject<Controls | null>;
}

/** What the component may ask of the running scene. */
export interface Controls {
  repaint: () => void;
  burst: () => void;
}

interface Heart {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** 0 far away, 1 close to the viewer. */
  near: number;
  size: number;
  age: number;
  spin: number;
  phase: number;
  /** Has cleared the big heart, so it may pass in front of it. */
  free: boolean;
}

interface Crumb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  age: number;
  spin: number;
  near: number;
}

interface Look {
  key: string;
  big: HTMLCanvasElement;
  near: HTMLCanvasElement[];
  far: HTMLCanvasElement[];
  backdrop: HTMLCanvasElement;
  ring: string;
  shadow: HTMLCanvasElement;
}

export const DEFAULTS = { color: "#ff1744", background: "#ffc9d4" };
const MAX_HEARTS = 280;
/** Views of the small heart, turned from left to right, so it tumbles in 3D. */
const VIEWS = 11;
const MAX_YAW = 1.15;
const SMALL = 76;
const CRUMB_LIFE = 34;
const RING_LIFE = 110;
const WHITE: Rgb = [255, 255, 255];

// Carving takes a few milliseconds, so scenes on one page share the results.
let smallHearts: Sculpture[] | undefined;
const bigHearts = new Map<number, Sculpture>();

function bigHeart(size: number): Sculpture {
  let heart = bigHearts.get(size);
  if (!heart) {
    if (bigHearts.size >= 3) bigHearts.clear();
    heart = sculpt(size, 0.24);
    bigHearts.set(size, heart);
  }
  return heart;
}

function carveSmallHearts(): Sculpture[] {
  const middle = (VIEWS - 1) / 2;
  const right = Array.from({ length: middle + 1 }, (_, i) => sculpt(SMALL, (i / middle) * MAX_YAW));
  return [...right.slice(1).reverse().map(mirror), ...right];
}

function surface(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return { canvas, ctx: canvas.getContext("2d") as CanvasRenderingContext2D };
}

/** Any CSS colour as RGB, painted and read back; an invalid one gives the fallback. */
function parseColor(color: string, fallback: string): Rgb {
  const { ctx } = surface(1, 1);
  ctx.fillStyle = fallback;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

/** Flat heart outline, about one unit wide around 0. */
function outline(): Path2D {
  const path = new Path2D();
  for (let i = 0; i <= 120; i += 1) {
    const t = (i / 120) * TAU;
    const x = (16 * Math.sin(t) ** 3) / 33;
    const y =
      -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 33 - 0.06;
    if (i === 0) path.moveTo(x, y);
    else path.lineTo(x, y);
  }
  path.closePath();
  return path;
}

const bump = (phase: number, at: number, width: number) => {
  const t = (phase - at) / width;
  return t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t ** 0.62) ** 2;
};

export const setupRain: CanvasSetup<RainOptions> = ({
  loop,
  ctx,
  width: w,
  height: h,
  dpr,
  density,
  options,
}) => {
  const body = Math.min(h * 0.6, w * 0.66);
  const heartX = w / 2;
  const heartY = Math.max(h * 0.4, body * 0.56);
  const gravity = h * 0.00026;
  const shape = outline();

  const hearts: Heart[] = [];
  const crumbs: Crumb[] = [];
  const ripples: Array<{ x: number; y: number; age: number; size: number }> = [];
  const rings: number[] = [];
  let phase = 0.55;
  let owed = 0;
  /** Hearts still to come from the last beat and from clicks: they stream out, not in one lump. */
  let surge = 0;
  let extra = 0;
  let launched = Math.floor(rand(0, 1000));
  /** Extra squeeze from a click, fading out. */
  let kick = 0;
  let time = 0;
  let look: Look | undefined;

  const floorOf = (near: number) => h * (0.83 + 0.13 * near);

  const buildLook = (key: string): Look => {
    const color = parseColor(options().color, DEFAULTS.color);
    const room = parseColor(options().background, DEFAULTS.background);
    smallHearts ??= carveSmallHearts();
    const near = smallHearts.map((heart) => glaze(heart, color, room));
    // Hearts in the distance take on the colour of the air.
    const far = near.map((sprite) => {
      const copy = surface(SMALL, SMALL);
      copy.ctx.drawImage(sprite, 0, 0);
      copy.ctx.globalCompositeOperation = "source-atop";
      copy.ctx.fillStyle = rgba(mix(room, WHITE, 0.1), 0.5);
      copy.ctx.fillRect(0, 0, SMALL, SMALL);
      return copy.canvas;
    });

    const backdrop = surface(w * dpr, h * dpr);
    const paint = backdrop.ctx;
    paint.scale(dpr, dpr);
    // White light makes a dark room look dusty, so there the heart itself lights it.
    const isDark = (room[0] * 0.3 + room[1] * 0.59 + room[2] * 0.11) / 255 < 0.4;
    const light = isDark ? mix(color, WHITE, 0.12) : WHITE;
    const power = isDark ? 0.55 : 1;
    const wall = paint.createLinearGradient(0, 0, 0, h);
    wall.addColorStop(0, rgba(mix(room, color, 0.1)));
    wall.addColorStop(0.72, rgba(mix(room, light, 0.16 * power)));
    wall.addColorStop(0.8, rgba(mix(room, light, 0.3 * power)));
    wall.addColorStop(1, rgba(mix(room, color, 0.16)));
    paint.fillStyle = wall;
    paint.fillRect(0, 0, w, h);
    const glow = paint.createRadialGradient(heartX, heartY, 0, heartX, heartY, body * 1.35);
    glow.addColorStop(0, rgba(mix(room, light, 0.75 * power), 0.95));
    glow.addColorStop(0.5, rgba(mix(room, light, 0.55 * power), 0.5));
    glow.addColorStop(1, rgba(mix(room, light, 0.4 * power), 0));
    paint.fillStyle = glow;
    paint.fillRect(0, 0, w, h);

    const shadow = surface(128, 128);
    const fade = shadow.ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    const dusk = mix(color, [70, 0, 50], 0.45);
    for (let i = 0; i <= 8; i += 1) fade.addColorStop(i / 8, rgba(dusk, (1 - i / 8) ** 1.8));
    shadow.ctx.fillStyle = fade;
    shadow.ctx.fillRect(0, 0, 128, 128);

    const carved = Math.round(clamp((body * 1.12 * dpr) / HEART_SPAN / 40, 2, 12)) * 40;
    return {
      key,
      near,
      far,
      backdrop: backdrop.canvas,
      big: glaze(bigHeart(carved), color, room),
      ring: rgba(isDark ? mix(color, WHITE, 0.35) : mix(room, WHITE, 0.72)),
      shadow: shadow.canvas,
    };
  };

  const launch = (strong: boolean) => {
    if (hearts.length >= MAX_HEARTS) hearts.shift();
    const near = rand(0, 1);
    const drip = !strong && Math.random() < 0.3;
    // The golden ratio sends each heart somewhere else than the one before it.
    launched += 1;
    const side = ((launched * 0.618034) % 1) * 2 - 1;
    const lift = Math.sqrt(2 * gravity * h * (drip ? 0.01 : rand(0.04, strong ? 0.46 : 0.34)));
    const reach = (w * 0.0042 + body * 0.0035) * rand(0.6, 1.2) * (strong ? 1.15 : 1);
    hearts.push({
      x: heartX + side * body * 0.22,
      y: heartY + rand(-0.1, 0.18) * body,
      // Wide boxes throw the hearts further, so the rain reaches both ends.
      vx: side * (drip ? body * 0.0016 : reach),
      vy: -lift,
      near,
      size: clamp(body * (0.1 + 0.115 * near) * rand(0.82, 1.18), 9, 96),
      age: 0,
      spin: rand(0.03, 0.065) * (Math.random() < 0.5 ? -1 : 1),
      phase: rand(0, TAU),
      free: false,
    });
  };

  const pop = (heart: Heart) => {
    const y = floorOf(heart.near);
    ripples.push({ x: heart.x, y, age: 0, size: heart.size });
    if (crumbs.length > 260) return;
    for (let i = 0; i < 6; i += 1) {
      const angle = -Math.PI * ((i + 0.5) / 6) + rand(-0.2, 0.2);
      const force = heart.size * rand(0.06, 0.12);
      crumbs.push({
        x: heart.x,
        y: y - heart.size * 0.3,
        vx: Math.cos(angle) * force,
        vy: Math.sin(angle) * force * 1.35,
        size: heart.size * rand(0.14, 0.32),
        age: 0,
        spin: rand(-0.12, 0.12),
        near: heart.near,
      });
    }
  };

  const step = () => {
    const { rate, bpm } = options();
    time += 1;
    const before = phase;
    phase += bpm / 3600;
    // Each beat pushes out most of its hearts at once, the rest trickle after it.
    const perBeat = (rate * density * 60) / bpm;
    owed += ((perBeat * bpm) / 3600) * 0.6;
    if (before < 0.1 && phase >= 0.1) {
      surge += perBeat * 0.4;
      rings.push(0);
    }
    if (phase >= 1) phase -= 1;
    owed += surge * 0.09;
    surge *= 0.91;
    while (owed >= 1) {
      owed -= 1;
      launch(false);
    }
    if (extra > 0) {
      extra -= 1;
      launch(true);
    }
    kick *= 0.9;

    for (let i = hearts.length - 1; i >= 0; i -= 1) {
      const heart = hearts[i]!;
      heart.age += 1;
      heart.vy = (heart.vy + gravity) * 0.994;
      heart.vx *= 0.994;
      heart.x += heart.vx + Math.sin(heart.phase + heart.age * 0.045) * heart.size * 0.008;
      heart.y += heart.vy;
      heart.free ||= Math.hypot(heart.x - heartX, heart.y - heartY) > body * 0.58;
      if (heart.y > floorOf(heart.near) - heart.size * 0.3) {
        hearts.splice(i, 1);
        if (heart.x > -heart.size && heart.x < w + heart.size) pop(heart);
      }
    }
    for (let i = crumbs.length - 1; i >= 0; i -= 1) {
      const crumb = crumbs[i]!;
      crumb.age += 1;
      crumb.vy += gravity * 2.6;
      crumb.x += crumb.vx;
      crumb.y += crumb.vy;
      if (crumb.age >= CRUMB_LIFE) crumbs.splice(i, 1);
    }
    for (let i = ripples.length - 1; i >= 0; i -= 1) {
      if (++ripples[i]!.age >= CRUMB_LIFE) ripples.splice(i, 1);
    }
    for (let i = rings.length - 1; i >= 0; i -= 1) {
      if (++rings[i]! >= RING_LIFE) rings.splice(i, 1);
    }
  };

  /** Draws a sprite around a point, `size` being the width of the heart in it. */
  const stamp = (
    sprite: HTMLCanvasElement,
    x: number,
    y: number,
    size: number,
    angle: number,
    stretch = 1,
  ) => {
    const full = size / HEART_SPAN;
    const c = Math.cos(angle) * dpr;
    const s = Math.sin(angle) * dpr;
    ctx.setTransform(c, s, -s * stretch, c * stretch, x * dpr, y * dpr);
    ctx.drawImage(sprite, -full / 2, -full / 2, full, full);
  };

  const drawHeart = (heart: Heart, { near, far }: Look) => {
    const yaw = Math.sin(heart.phase + heart.age * heart.spin);
    const view = Math.round(((yaw + 1) / 2) * (VIEWS - 1));
    const grown = Math.min(1, heart.age / 16);
    const sheet = heart.near < 0.42 ? far : near;
    stamp(
      sheet[view]!,
      heart.x,
      heart.y,
      heart.size * (1 - (1 - grown) ** 2),
      Math.sin(heart.phase * 1.7 + heart.age * heart.spin * 0.6) * 0.5,
    );
  };

  const shade = (sprite: HTMLCanvasElement, x: number, y: number, rx: number, alpha: number) => {
    ctx.globalAlpha = alpha;
    ctx.drawImage(sprite, x - rx, y - rx * 0.2, rx * 2, rx * 0.4);
  };

  const render = () => {
    const { color, background } = options();
    const key = `${color}|${background}`;
    if (look?.key !== key) look = buildLook(key);
    const scene = look;

    // Lub, then a softer dub.
    const lub = bump(phase, 0.02, 0.24);
    const dub = bump(phase, 0.25, 0.24);
    const beat = lub * 0.085 + dub * 0.045 + kick * 0.11;
    const bob = Math.sin(time * 0.022) * body * 0.012;

    const upright = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    upright();
    ctx.globalAlpha = 1;
    ctx.drawImage(scene.backdrop, 0, 0, w, h);

    ctx.strokeStyle = scene.ring;
    for (const age of rings) {
      const t = age / RING_LIFE;
      const spread = body * (0.95 + (1 - (1 - t) ** 2) * Math.max(1.5, (w / body) * 0.72));
      ctx.setTransform(spread * dpr, 0, 0, spread * dpr, heartX * dpr, heartY * dpr);
      ctx.globalAlpha = (1 - t) ** 1.6 * 0.85;
      ctx.lineWidth = (body * 0.022 * (1 - t * 0.6)) / spread;
      ctx.stroke(shape);
    }

    upright();
    shade(scene.shadow, heartX, floorOf(0.3), body * (0.46 + beat), 0.42 + beat * 1.2);
    for (const heart of hearts) {
      const floor = floorOf(heart.near);
      const height = clamp((floor - heart.y) / (h * 0.5), 0, 1);
      if (height < 1) {
        shade(
          scene.shadow,
          heart.x,
          floor,
          heart.size * (0.5 + height * 0.5),
          0.42 * (1 - height) ** 2,
        );
      }
    }
    ctx.globalAlpha = 1;

    for (const heart of hearts) if (!heart.free || heart.near < 0.42) drawHeart(heart, scene);
    upright();
    stamp(
      scene.big,
      heartX,
      heartY + bob,
      body * (1.06 + beat),
      Math.sin(time * 0.013) * 0.035,
      1 - beat * 0.28,
    );
    for (const heart of hearts) if (heart.free && heart.near >= 0.42) drawHeart(heart, scene);

    upright();
    ctx.strokeStyle = scene.ring;
    for (const ripple of ripples) {
      const t = ripple.age / CRUMB_LIFE;
      const radius = ripple.size * (0.3 + 1.1 * (1 - (1 - t) ** 2));
      ctx.globalAlpha = (1 - t) * 0.9;
      ctx.lineWidth = ripple.size * 0.07 * (1 - t) + 0.4;
      ctx.beginPath();
      ctx.ellipse(ripple.x, ripple.y, radius, radius * 0.24, 0, 0, TAU);
      ctx.stroke();
    }
    for (const crumb of crumbs) {
      const t = crumb.age / CRUMB_LIFE;
      ctx.globalAlpha = Math.min(1, (1 - t) * 2.2);
      const sheet = crumb.near < 0.42 ? scene.far : scene.near;
      const view = crumb.spin > 0 ? 3 : 7;
      stamp(sheet[view]!, crumb.x, crumb.y, crumb.size * (1 - t * 0.45), crumb.age * crumb.spin);
    }
    ctx.globalAlpha = 1;
  };

  const burst = () => {
    const { motion } = options();
    if (motion === "paused") return;
    kick = 1;
    rings.push(0);
    extra = Math.min(48, extra + 18);
    if (motion === "moving") return;
    // Reduced motion: show the new hearts already spread out, as a still picture.
    for (let i = 0; i < 60; i += 1) step();
    render();
  };

  const { controls } = options();
  controls.current = { repaint: render, burst };

  const stop = loop(step, { render, warmup: 220 });

  return () => {
    stop();
    controls.current = null;
  };
};
