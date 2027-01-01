import { clamp, seededRandom, TAU } from "../core/utils";
import {
  BODY_SPAN,
  type Coat,
  drawBody,
  INK,
  mix,
  type Rgb,
  rgba,
  type Topping,
} from "./FollowingEyesBody";

const TOPPINGS: readonly Topping[] = [
  "ears",
  "sprout",
  "horns",
  "antennae",
  "tuft",
  "cat",
  "spikes",
  "none",
];
const COATS: readonly Coat[] = ["belly", "fluffy", "spots", "plain", "stripes", "fluffy"];
/** Mostly two eyes, now and then one or three. */
const EYES = [2, 2, 1, 2, 3, 2, 2, 1, 2, 2, 3] as const;

export interface Creature {
  x: number;
  y: number;
  /** Radius of the body. */
  r: number;
  color: Rgb;
  /** The still part: body, coat and topping. */
  body: HTMLCanvasElement;
  eyes: ReadonlyArray<{ x: number; y: number; r: number }>;
  mouthY: number;
  /** How quickly this one reacts, so the crowd never moves as one. */
  pace: number;
  sleepDelay: number;
  lookX: number;
  lookY: number;
  blink: number;
  nextBlink: number;
  sleepy: number;
  surprise: number;
  happy: number;
  /** Squash and stretch: a spring around 0. */
  squash: number;
  squashSpeed: number;
  phase: number;
}

const FACES: Record<1 | 2 | 3, ReadonlyArray<{ x: number; y: number; r: number }>> = {
  1: [{ x: 0, y: -0.2, r: 0.42 }],
  2: [
    { x: -0.34, y: -0.2, r: 0.29 },
    { x: 0.34, y: -0.2, r: 0.29 },
  ],
  3: [
    { x: -0.46, y: -0.12, r: 0.22 },
    { x: 0, y: -0.34, r: 0.25 },
    { x: 0.46, y: -0.12, r: 0.22 },
  ],
};

export function createCreature(
  index: number,
  x: number,
  y: number,
  r: number,
  color: Rgb,
  dpr: number,
): Creature {
  const random = seededRandom(index * 7919 + 13);
  const count = EYES[index % EYES.length]!;
  const grow = 0.92 + random() * 0.2;
  return {
    x,
    y,
    r,
    color,
    body: drawBody(
      r,
      dpr,
      color,
      COATS[(index * 5 + 1) % COATS.length]!,
      TOPPINGS[(index * 3) % TOPPINGS.length]!,
      index + 1,
    ),
    eyes: FACES[count].map((eye) => ({ ...eye, r: eye.r * grow })),
    mouthY: count === 1 ? 0.46 : 0.34,
    pace: 0.09 + random() * 0.1,
    sleepDelay: random() * 150,
    lookX: 0,
    lookY: 0,
    blink: 0,
    nextBlink: 50 + Math.floor(random() * 240),
    sleepy: 0,
    surprise: 0,
    happy: 0,
    squash: 0,
    squashSpeed: 0,
    phase: random() * TAU,
  };
}

/** Draws the whole creature. Body radius is the unit, so every size has the same proportions. */
export function drawCreature(ctx: CanvasRenderingContext2D, creature: Creature, time: number) {
  const { r, color, lookX, lookY, sleepy, surprise, happy, phase } = creature;
  const breath = Math.sin(time * (0.034 - sleepy * 0.014) + phase) * (0.012 + sleepy * 0.022);
  const stretch = creature.squash + breath + surprise * 0.05 - sleepy * 0.05;

  ctx.save();
  // Scaled from the seat, so a stretched body grows upwards.
  ctx.translate(creature.x + lookX * r * 0.05, creature.y + r);
  ctx.rotate(lookX * 0.045 + sleepy * Math.sin(phase) * 0.07);
  ctx.scale(r * (1 - stretch * 0.7), r * (1 + stretch));
  ctx.translate(0, -1);
  ctx.drawImage(creature.body, -BODY_SPAN / 2, -BODY_SPAN / 2, BODY_SPAN, BODY_SPAN);

  // The face slides over the round body towards whatever it looks at.
  ctx.translate(lookX * 0.13, lookY * 0.1 + sleepy * 0.05);

  const blush = 0.2 + happy * 0.3;
  ctx.fillStyle = `rgba(255,92,120,${blush})`;
  const cheek = creature.eyes.length === 1 ? 0.5 : 0.62;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * cheek, 0.24, 0.13, 0.085, 0, 0, TAU);
    ctx.fill();
  }

  const shut = Math.max(creature.blink, sleepy * 0.97);
  const lid = rgba(mix(color, INK, 0.13));
  const line = rgba(mix(color, INK, 0.62));
  for (const eye of creature.eyes) {
    const size = eye.r * (1 + surprise * 0.2);
    ctx.save();
    ctx.translate(eye.x, eye.y);
    ctx.fillStyle = rgba(mix(color, INK, 0.34), 0.5);
    ctx.beginPath();
    ctx.arc(0, size * 0.06, size * 1.07, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, TAU);
    ctx.fillStyle = "#fffdf8";
    ctx.fill();
    ctx.clip();

    const pupil = size * (0.56 - surprise * 0.17 + happy * 0.08);
    const room = size - pupil * 0.86;
    const px = lookX * room;
    const py = lookY * room;
    ctx.fillStyle = "#2a1838";
    ctx.beginPath();
    ctx.arc(px, py, pupil, 0, TAU);
    ctx.fill();
    ctx.fillStyle = rgba(mix(color, INK, 0.45), 0.75);
    ctx.beginPath();
    ctx.arc(px, py + pupil * 0.28, pupil * 0.56, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(px - pupil * 0.34, py - pupil * 0.38, pupil * 0.3, 0, TAU);
    ctx.arc(px + pupil * 0.34, py + pupil * 0.34, pupil * 0.13, 0, TAU);
    ctx.fill();
    // The shade that the upper lid throws.
    ctx.strokeStyle = "rgba(60,30,80,.18)";
    ctx.lineWidth = size * 0.16;
    ctx.beginPath();
    ctx.arc(0, size * 0.12, size * 1.1, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();

    if (shut > 0.02) {
      const edge = -size * 1.1 + shut * size * 1.75;
      ctx.beginPath();
      ctx.moveTo(-size * 1.3, -size * 1.4);
      ctx.lineTo(size * 1.3, -size * 1.4);
      ctx.lineTo(size * 1.3, edge - size * 0.25);
      ctx.quadraticCurveTo(0, edge + size * 0.45, -size * 1.3, edge - size * 0.25);
      ctx.closePath();
      ctx.fillStyle = lid;
      ctx.fill();
      ctx.strokeStyle = line;
      ctx.lineWidth = size * 0.13;
      ctx.stroke();
      if (shut > 0.85) {
        ctx.globalAlpha = clamp((shut - 0.85) / 0.1, 0, 1);
        ctx.beginPath();
        ctx.moveTo(-size * 1.3, edge - size * 0.25);
        ctx.quadraticCurveTo(0, edge + size * 0.45, size * 1.3, edge - size * 0.25);
        ctx.lineTo(size * 1.3, size * 1.4);
        ctx.lineTo(-size * 1.3, size * 1.4);
        ctx.fillStyle = lid;
        ctx.fill();
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    if (happy > 0.03) {
      // Cheeks push the lower lid up: eyes that laugh.
      const edge = size * 1.15 - happy * size * 1.3;
      ctx.beginPath();
      ctx.moveTo(-size * 1.3, size * 1.4);
      ctx.lineTo(-size * 1.3, edge + size * 0.55);
      ctx.quadraticCurveTo(0, edge - size * 0.75, size * 1.3, edge + size * 0.55);
      ctx.lineTo(size * 1.3, size * 1.4);
      ctx.closePath();
      ctx.fillStyle = lid;
      ctx.fill();
      ctx.strokeStyle = line;
      ctx.lineWidth = size * 0.13;
      ctx.stroke();
    }
    ctx.restore();

    if (surprise > 0.05) {
      ctx.globalAlpha = surprise;
      ctx.strokeStyle = line;
      ctx.lineWidth = 0.055;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(eye.x, eye.y - 0.1 * surprise, size * 1.22, Math.PI * 1.3, Math.PI * 1.7);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  const open = Math.max(surprise * 0.85, happy, sleepy > 0.8 ? 0.16 + breath * 2.4 : 0);
  ctx.translate(0, creature.mouthY + surprise * 0.05);
  ctx.lineCap = "round";
  if (open < 0.1) {
    ctx.strokeStyle = line;
    ctx.lineWidth = 0.06;
    ctx.beginPath();
    ctx.moveTo(-0.15, 0);
    ctx.quadraticCurveTo(0, 0.14, 0.15, 0);
    ctx.stroke();
  } else {
    // Wide for a laugh, a small o for a fright.
    const wide = 0.07 + happy * 0.2 + surprise * 0.04;
    const tall = 0.05 + open * 0.15;
    ctx.beginPath();
    ctx.moveTo(-wide, -happy * 0.03);
    ctx.bezierCurveTo(
      -wide,
      -tall * (1 - happy) * 1.3,
      wide,
      -tall * (1 - happy) * 1.3,
      wide,
      -happy * 0.03,
    );
    ctx.bezierCurveTo(wide, tall * 1.5, -wide, tall * 1.5, -wide, -happy * 0.03);
    ctx.fillStyle = "#5a1f3d";
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "#ff7d8c";
    ctx.beginPath();
    ctx.ellipse(0, tall * 1.25, wide * 0.8, tall * 0.55, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
