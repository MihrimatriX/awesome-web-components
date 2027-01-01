import type { CanvasSetup } from "../core/CanvasHost";
import { clamp, rand, seededRandom, TAU } from "../core/utils";

/** Written by the button's event handlers, read by the scene every step. */
export interface SmokeInput {
  /** Under the pointer, or just tapped. */
  hovered: boolean;
  /** Focused with the keyboard. */
  focused: boolean;
  /** Pointer position in the box, or null while there is none. */
  x: number | null;
  y: number;
  /** Puffs owed after a press. */
  burst: number;
  /** Set by the scene: brings a canvas that is standing still up to date with the options. */
  refresh?: () => void;
}

export interface SmokeOptions {
  input: SmokeInput;
  button: () => HTMLElement | null;
  label: string;
  smokeColor: string;
  glowColor: string;
  density: number;
  /** Gentle self-running smoke. */
  demo: boolean;
  /** Paused or reduced motion, as opposed to asleep because the air is clear. */
  stopped: boolean;
  /** The air is clear and nothing feeds it. */
  onClear: () => void;
}

interface Puff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  angle: number;
  spin: number;
  phase: number;
  alpha: number;
  sprite: number;
}

const SPRITE_SIZE = 128;
const SPRITE_COUNT = 4;
/** Smoke has no sharp edges, so it is drawn small and scaled up by CSS. */
const SMOKE_DPR = 0.8;
/** Steps until the cloud has its full size. */
const STILL_STEPS = 210;

function createNoise(random: () => number) {
  const size = 64;
  const lattice = Float32Array.from({ length: size * size }, random);
  const at = (x: number, y: number) => lattice[(y & (size - 1)) * size + (x & (size - 1))]!;
  return (x: number, y: number) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const top = at(x0, y0) * (1 - u) + at(x0 + 1, y0) * u;
    const bottom = at(x0, y0 + 1) * (1 - u) + at(x0 + 1, y0 + 1) * u;
    return top * (1 - v) + bottom * v;
  };
}

/** Grey puffs with billows lit from the top left; the colour is multiplied in later. */
function drawGreySprites(): HTMLCanvasElement[] {
  const random = seededRandom(41);
  const size = SPRITE_SIZE;
  return Array.from({ length: SPRITE_COUNT }, () => {
    const noise = createNoise(random);
    const field = new Float32Array(size * size);
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const radius = Math.hypot(x - size / 2, y - size / 2) / (size / 2);
        if (radius >= 1) continue;
        let sum = 0;
        let weight = 0.5;
        let scale = 4 / size;
        for (let octave = 0; octave < 4; octave += 1) {
          sum += noise(x * scale + octave * 13, y * scale + octave * 7) * weight;
          weight *= 0.5;
          scale *= 2.05;
        }
        const falloff = (1 - radius * radius) ** 1.4;
        field[y * size + x] = clamp(falloff * (sum * 3.3 - 0.85), 0, 1);
      }
    }

    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return canvas;
    const image = ctx.createImageData(size, size);
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const index = y * size + x;
        const density = field[index]!;
        const towardsLight = field[Math.max(0, y - 5) * size + Math.max(0, x - 3)]!;
        const shade = clamp(0.76 + (density - towardsLight) * 1.25, 0.36, 1) * 255;
        image.data[index * 4] = shade;
        image.data[index * 4 + 1] = shade;
        image.data[index * 4 + 2] = shade;
        image.data[index * 4 + 3] = density * 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    return canvas;
  });
}

let greySprites: HTMLCanvasElement[] | undefined;

function tintSprites(color: string): HTMLCanvasElement[] {
  greySprites ??= drawGreySprites();
  return greySprites.map((grey) => {
    const canvas = document.createElement("canvas");
    canvas.width = SPRITE_SIZE;
    canvas.height = SPRITE_SIZE;
    const ctx = canvas.getContext("2d");
    if (!ctx) return grey;
    ctx.drawImage(grey, 0, 0);
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = "#fff";
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
    // Multiply also painted the empty corners; cut the puff's shape out again.
    ctx.globalCompositeOperation = "destination-in";
    ctx.drawImage(grey, 0, 0);
    return canvas;
  });
}

export const setupSmoke: CanvasSetup<SmokeOptions> = ({
  canvas,
  ctx,
  width,
  height,
  dpr: hostDpr,
  density: budget,
  options,
  loop,
}) => {
  const dpr = Math.min(hostDpr, SMOKE_DPR);
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));

  const puffs: Puff[] = [];
  let color = "";
  let sprites: HTMLCanvasElement[] = [];
  let measured = "";
  const source = { x: width / 2, y: height / 2, w: width * 0.3, h: 60 };
  let tick = Math.random() * 1000;
  let heat = 0;
  let owed = 0;
  /** What the puffs in the air were made with. */
  let airDensity = 0;
  let lastX: number | null = null;
  let lastY = 0;

  const measure = () => {
    const button = options().button();
    if (!button) return;
    source.w = button.offsetWidth;
    source.h = button.offsetHeight;
    source.x = button.offsetLeft + source.w / 2;
    source.y = button.offsetTop + source.h / 2;
  };

  // Tall boxes let the smoke climb; in short ones it spreads and thins out sooner.
  const unit = clamp(Math.min(height * 0.2, width * (width < height ? 0.18 : 0.13)), 22, 78);
  const spread = clamp(width / height / 1.7, 0.8, 1.9);

  /** Wide buttons need more puffs to look equally thick. */
  const widthShare = () => clamp(source.w / (unit * 3.4), 0.85, 2);

  const emit = (lean: number, force: number) => {
    const side = rand(-1, 1);
    // The pointer pulls the smoke out on its side of the button.
    const offset = side + (lean - side) * rand(0, 0.5);
    const life = rand(110, 215);
    puffs.push({
      x: source.x + offset * source.w * 0.46,
      y: source.y + rand(-0.3, 0.25) * source.h,
      vx: offset * unit * 0.019 * force * spread + rand(-0.2, 0.2),
      vy: -unit * rand(0.004, 0.014) * force,
      age: 0,
      life,
      size: unit * rand(0.8, 1.6),
      angle: rand(0, TAU),
      spin: rand(-0.006, 0.006),
      phase: rand(0, TAU),
      alpha: rand(0.3, 0.72),
      sprite: Math.floor(rand(0, SPRITE_COUNT)),
    });
  };

  const step = () => {
    const { input, demo, stopped, density, label, onClear } = options();
    if (measured !== label) {
      measured = label;
      measure();
    }
    airDensity = density;
    tick += 1;

    const active = input.hovered || input.focused;
    const breathing = 0.72 + Math.sin(tick * 0.018) * 0.16;
    const target = active ? 1.2 : stopped ? 0.95 : demo ? breathing : 0;
    heat += (target - heat) * (target > heat ? 0.07 : 0.05);

    const pointerX = input.x ?? source.x + Math.sin(tick * 0.009) * source.w * (demo ? 0.5 : 0);
    const pointerY = input.x === null ? source.y - source.h : input.y;
    const pushX = lastX === null || input.x === null ? 0 : clamp(input.x - lastX, -24, 24);
    const pushY = lastX === null || input.x === null ? 0 : clamp(input.y - lastY, -24, 24);
    lastX = input.x;
    lastY = input.y;
    const lean = clamp((pointerX - source.x) / (source.w / 2), -1, 1);

    if (target > 0) owed += heat * 0.5 * density * widthShare() * (0.55 + budget * 0.45);
    for (; owed >= 1; owed -= 1) emit(lean, 1);
    for (; input.burst > 0; input.burst -= 1) emit(lean * 0.3, rand(1.6, 3.2));

    const reach = unit * 2.4;
    const ageing = target > 0 ? 1 : 1.45;
    for (let i = puffs.length - 1; i >= 0; i -= 1) {
      const puff = puffs[i]!;
      puff.age += ageing;
      if (puff.age >= puff.life) {
        puffs.splice(i, 1);
        continue;
      }
      // Two slow waves stand in for a swirl field: cheap, and they never line up.
      puff.vx +=
        (Math.sin(puff.y * 0.017 + tick * 0.014 + puff.phase) +
          Math.sin(puff.x * 0.011 - tick * 0.009)) *
        unit *
        0.00022;
      puff.vy -= unit * 0.00031 + Math.cos(puff.x * 0.015 + tick * 0.011) * unit * 0.00009;
      if (active || demo) puff.vx += clamp(pointerX - puff.x, -reach, reach) * 0.00016;
      if (pushX !== 0 || pushY !== 0) {
        const near = 1 - Math.hypot(pointerX - puff.x, pointerY - puff.y) / reach;
        if (near > 0) {
          puff.vx += pushX * near * 0.035;
          puff.vy += pushY * near * 0.028;
        }
      }
      puff.vx *= 0.982;
      puff.vy *= 0.982;
      puff.x += puff.vx;
      puff.y += puff.vy;
      puff.angle += puff.spin;
    }

    if (target === 0 && puffs.length === 0) onClear();
  };

  const render = () => {
    const { smokeColor, glowColor } = options();
    if (color !== smokeColor) {
      color = smokeColor;
      sprites = tintSprites(color);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, width, height);
    if (puffs.length === 0) return;

    for (const puff of puffs) {
      const t = puff.age / puff.life;
      const size = puff.size * (1 + 2.1 * (1 - (1 - t) ** 2));
      const fade = Math.min(1, t * 6) * (1 - t) ** 1.5;
      const cos = Math.cos(puff.angle) * dpr;
      const sin = Math.sin(puff.angle) * dpr;
      ctx.globalAlpha = puff.alpha * fade;
      ctx.setTransform(cos, sin, -sin, cos, puff.x * dpr, puff.y * dpr);
      ctx.drawImage(sprites[puff.sprite]!, -size / 2, -size / 2, size, size);
    }

    // Light from behind the button catches only the smoke that is already there.
    const radius = source.w * 0.95;
    ctx.globalCompositeOperation = "source-atop";
    ctx.globalAlpha = 0.75;
    ctx.setTransform(dpr, 0, 0, dpr * 0.62, source.x * dpr, source.y * dpr);
    ctx.fillStyle = "#fff";
    ctx.fillStyle = glowColor;
    const base = ctx.fillStyle;
    const light = ctx.createRadialGradient(0, 0, source.w * 0.18, 0, 0, radius);
    light.addColorStop(0, base);
    light.addColorStop(1, `color-mix(in srgb, ${base} 0%, transparent)`);
    ctx.fillStyle = light;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  };

  const { input, stopped, demo } = options();
  input.refresh = () => {
    const { stopped: held, density, label } = options();
    if (!held) return;
    // A different amount of smoke, or smoke around a button of another size.
    if (puffs.length > 0 && (airDensity !== density || measured !== label)) {
      puffs.length = 0;
      for (let i = 0; i < STILL_STEPS; i += 1) step();
    }
    render();
  };
  // The smoke is there from the first frame, and after the box changed size.
  const smoking = demo || input.hovered || input.focused;
  const stop = loop(step, { render, warmup: stopped ? STILL_STEPS : smoking ? 150 : 0 });
  return () => {
    stop();
    input.refresh = undefined;
  };
};
