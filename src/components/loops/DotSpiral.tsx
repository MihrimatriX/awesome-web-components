"use client";

import { type RefObject, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps } from "../core/types";
import { clamp, seededRandom, TAU, toInt, toNumber } from "../core/utils";

export type DotSpiralVariant = "galaxy" | "bloom" | "comet";

export interface DotSpiralProps extends CanvasEffectProps {
  /**
   * `"galaxy"`: curved arms turning round a bright core, `"bloom"`: a flower that opens and
   * closes, `"comet"`: tapering tails on separate orbits. @default "galaxy"
   */
  variant?: DotSpiralVariant;
  /** Colour of the dots near the centre. @default "#35ffe2" */
  color?: string;
  /** Colour the dots shift to further out. @default "#1aa7ff" */
  accentColor?: string;
  /** Background colour. @default "#020d12" */
  background?: string;
  /** Spiral arms, petals or comets (3–10). Defaults to 8, 6 or 5, whichever suits the variant. */
  arms?: number;
  /** How far the dots travel in and out with each breath (0–1). @default 0.5 */
  breath?: number;
}

interface Dot {
  /** Radians. */
  angle: number;
  /** Distance from the centre at full breath; 1 is the edge of the figure. */
  radius: number;
  /** Radius of the dot at full breath, on the same scale. */
  size: number;
  /** Head start as a share of one breath. */
  phase: number;
  /** Turns of the whole figure per breath; negative runs backwards. */
  spin: number;
}

function galaxy(arms: number): Dot[] {
  const perArm = 17;
  // Two waves per turn: two opposite sides swell while the others draw in. With only a few
  // arms that looks lopsided, so those breathe together.
  const waves = arms < 6 ? 0 : 2;
  return Array.from({ length: arms * perArm }, (_, index) => {
    const arm = Math.floor(index / perArm) / arms;
    const t = (index % perArm) / (perArm - 1);
    return {
      angle: TAU * (arm + 0.43 * t ** 0.8),
      radius: 0.1 + 0.88 * t ** 1.12,
      size: 0.01 + 0.026 * Math.sin(Math.PI * (0.1 + 0.84 * t)) ** 1.2,
      phase: arm * waves - t * 0.9,
      spin: 0.1,
    };
  });
}

/** Flower outlines inside each other; every other one is turned by half a petal. */
function bloom(petals: number): Dot[] {
  const rings = 6;
  const across = Math.max(5, Math.round(52 / petals));
  return Array.from({ length: petals * across * rings }, (_, index) => {
    const ring = index % rings;
    const t = ring / (rings - 1);
    const place = Math.floor(index / rings) / across;
    const tip = Math.abs(Math.cos(place * Math.PI));
    return {
      angle: (TAU * (place + (ring % 2) / 2)) / petals,
      radius: (0.14 + 0.84 * t) * (0.62 + 0.38 * tip ** 0.8),
      size: (0.007 + 0.021 * t) * (0.5 + 0.5 * tip),
      phase: -t * 0.3,
      spin: 0.05,
    };
  });
}

function comet(count: number): Dot[] {
  const perComet = Math.round(Math.min(32, 190 / count));
  return Array.from({ length: count * perComet }, (_, index) => {
    const comet = Math.floor(index / perComet);
    const t = comet / (count - 1);
    const s = (index % perComet) / (perComet - 1);
    const spin = (comet % 2 ? -1 : 1) * (0.42 - 0.22 * t);
    return {
      // The tail always trails behind the direction of travel.
      angle: comet * 2.4 - Math.sign(spin) * s * (4.4 - 1.6 * t),
      radius: 0.2 + 0.76 * t,
      size: (0.026 + 0.02 * t) * (1 - s) ** 1.15 + 0.005,
      phase: -s * 1.2 + comet * 0.21,
      spin,
    };
  });
}

interface Look {
  arms: number;
  build: (arms: number) => Dot[];
  /** Share of the radius a dot can travel at breath 1. */
  depth: number;
  /** Size of a dot that is fully breathed in. */
  low: number;
  /** Opacity of a dot that is fully breathed in. */
  dim: number;
  /** How far a breathed-in dot is wound round the centre, in radians at the edge. */
  curl: number;
  /** Half width of the sideways sway that turns "in and out" into a small loop, in radians. */
  sway: number;
  /** How much the figure follows a box that is not square: 0 stays round. */
  stretch: number;
}

const LOOKS: Record<DotSpiralVariant, Look> = {
  galaxy: {
    arms: 8,
    build: galaxy,
    depth: 0.62,
    low: 0.32,
    dim: 0.34,
    curl: 0,
    sway: 0.12,
    stretch: 1,
  },
  bloom: {
    arms: 6,
    build: bloom,
    depth: 0.66,
    low: 0.58,
    dim: 0.62,
    curl: 2.4,
    sway: 0,
    stretch: 0,
  },
  comet: {
    arms: 5,
    build: comet,
    depth: 0.13,
    low: 0.85,
    dim: 0.8,
    curl: 0,
    sway: 0,
    stretch: 0.8,
  },
};

interface SpiralOptions {
  color: string;
  accentColor: string;
  background: string;
  variant: DotSpiralVariant;
  arms: number;
  breath: number;
  /** Lives outside the scene, so a rebuilt scene carries on where the last one stopped. */
  clock: RefObject<number>;
}

const STEPS_PER_BREATH = 60 * 4.2;
const TINTS = 7;

/** One glowing dot per tint. Stamping it is far cheaper than a blur on every dot. */
function dotSprites(radius: number, { color, accentColor }: SpiralOptions): HTMLCanvasElement[] {
  const size = Math.max(4, Math.ceil(radius * 2));
  return Array.from({ length: TINTS }, (_, index) => {
    const sprite = document.createElement("canvas");
    sprite.width = size;
    sprite.height = size;
    const ctx = sprite.getContext("2d");
    if (!ctx) return sprite;
    const shade = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    for (const [stop, alpha] of [
      [0, 1],
      [0.34, 1],
      [0.4, 0.5],
      [0.55, 0.2],
      [0.76, 0.06],
      [1, 0],
    ] as const) {
      shade.addColorStop(stop, `rgba(0,0,0,${alpha})`);
    }
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, size, size);
    // Keep the shape, replace its colour: this takes any CSS colour without parsing it.
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, size, size);
    ctx.globalAlpha = index / (TINTS - 1);
    ctx.fillStyle = accentColor;
    ctx.fillRect(0, 0, size, size);
    ctx.globalAlpha = 1;
    const shine = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size * 0.2);
    shine.addColorStop(0, "rgba(255,255,255,0.75)");
    shine.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = shine;
    ctx.fillRect(0, 0, size, size);
    return sprite;
  });
}

const setupSpiral: CanvasSetup<SpiralOptions> = ({
  ctx,
  width,
  height,
  dpr,
  density,
  options,
  loop,
}) => {
  const { variant, arms, background, clock } = options();
  const look = LOOKS[variant];
  const dots = look.build(arms);

  // In a wide or tall box the figure leans into the free space, like a disc seen at an angle.
  const aspect = width / height;
  const lean = clamp(Math.max(aspect, 1 / aspect) - 1, 0, 1) * look.stretch;
  const unit = (Math.min(width, height) / 2) * 0.9;
  const long = unit * (1 + 0.5 * lean);
  const short = unit * (1 - 0.1 * lean);
  const tilt = (aspect >= 1 ? 0 : Math.PI / 2) - 0.16 * lean;
  const cosTilt = Math.cos(tilt);
  const sinTilt = Math.sin(tilt);

  const largest = Math.max(...dots.map((dot) => dot.size)) * unit * dpr * 3;
  const sprites = dotSprites(largest, options());

  const random = seededRandom(11);
  const dust = Array.from(
    { length: Math.round(clamp((width * height) / 4000, 14, 150) * density) },
    () => ({
      x: (random() - 0.5) * width,
      y: (random() - 0.5) * height,
      size: (0.5 + random() * 1.1) * Math.max(1, unit / 190),
      phase: random(),
      tint: random() * (TINTS - 1),
    }),
  );

  const stamp = (tint: number, x: number, y: number, radius: number, alpha: number) => {
    const sprite = sprites[Math.round(tint)];
    if (!sprite) return;
    ctx.globalAlpha = alpha;
    ctx.drawImage(sprite, x - radius * 3, y - radius * 3, radius * 6, radius * 6);
  };

  const render = () => {
    const now = clock.current;
    const depth = options().breath * look.depth;

    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.globalCompositeOperation = "lighter";

    const heart = 0.5 - 0.5 * Math.cos(TAU * now);
    ctx.save();
    ctx.rotate(tilt);
    ctx.scale(long / unit, short / unit);
    for (const glow of [1.5, 0.95, 0.45]) {
      ctx.globalAlpha = 0.1 + 0.08 * heart;
      const radius = unit * glow * (0.92 + 0.14 * heart);
      ctx.drawImage(halo, -radius, -radius, radius * 2, radius * 2);
    }
    ctx.restore();

    for (const speck of dust) {
      const twinkle = 0.5 + 0.5 * Math.sin(TAU * (now * 0.5 + speck.phase));
      stamp(speck.tint, speck.x, speck.y, speck.size * 0.7, 0.14 + 0.3 * twinkle);
    }

    for (const dot of dots) {
      const wave = TAU * (now + dot.phase);
      const open = 0.5 - 0.5 * Math.cos(wave);
      const radius = dot.radius * (1 - depth * (1 - open));
      const angle =
        dot.angle +
        TAU * now * dot.spin +
        Math.sin(wave) * look.sway * depth -
        look.curl * depth * (1 - open) * dot.radius;
      const x = Math.cos(angle) * radius * long;
      const y = Math.sin(angle) * radius * short;
      stamp(
        clamp(dot.radius * 1.05 - 0.08, 0, 1) * (TINTS - 1),
        x * cosTilt - y * sinTilt,
        x * sinTilt + y * cosTilt,
        dot.size * unit * (look.low + (1 - look.low) * open),
        look.dim + (1 - look.dim) * open,
      );
    }
    ctx.restore();
  };

  const halo = document.createElement("canvas");
  halo.width = 128;
  halo.height = 128;
  const haloCtx = halo.getContext("2d");
  if (haloCtx) {
    const fade = haloCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [stop, alpha] of [
      [0, 1],
      [0.3, 0.5],
      [0.6, 0.14],
      [1, 0],
    ] as const) {
      fade.addColorStop(stop, `rgba(0,0,0,${alpha})`);
    }
    haloCtx.fillStyle = fade;
    haloCtx.fillRect(0, 0, 128, 128);
    haloCtx.globalCompositeOperation = "source-in";
    haloCtx.fillStyle = options().color;
    haloCtx.fillRect(0, 0, 128, 128);
  }

  return loop(
    () => {
      clock.current += 1 / STEPS_PER_BREATH;
    },
    { render },
  );
};

/** Glowing dots on turned arms that breathe in and out one after the other, like a swirling galaxy. */
export function DotSpiral({
  variant = "galaxy",
  color = "#35ffe2",
  accentColor = "#1aa7ff",
  background = "#020d12",
  arms,
  breath = 0.5,
  ...rest
}: DotSpiralProps) {
  const clock = useRef(0.6);
  const look: DotSpiralVariant = Object.hasOwn(LOOKS, variant) ? variant : "galaxy";
  const armCount = toInt(arms, LOOKS[look].arms, 3, 10);
  const breathValue = toNumber(breath, 0.5, 0, 1);

  return (
    <CanvasHost
      {...rest}
      setup={setupSpiral}
      options={{
        color,
        accentColor,
        background,
        variant: look,
        arms: armCount,
        breath: breathValue,
        clock,
      }}
      // Everything that changes the picture: a paused component has to repaint as well.
      resetKey={[look, armCount, breathValue, color, accentColor, background].join("|")}
      defaultHeight={380}
      label="Glowing dots swirling like a galaxy"
    />
  );
}
