import { TAU } from "../core/utils";
import { type Mood, mix, type Rgb, ramp, rgba } from "./DayNightCitySky";

/** A soft pool of light. */
export function shine(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: Rgb,
  alpha: number,
) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  light.addColorStop(0, rgba(color, alpha));
  light.addColorStop(0.4, rgba(color, alpha * 0.36));
  light.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = light;
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

interface Vehicle {
  color: Rgb;
  van: boolean;
}

interface Lane {
  direction: 1 | -1;
  /** Distance below the pavement's edge, in units. */
  depth: number;
  /** Units per second, the same for the whole lane: nobody drives through the car in front. */
  pace: number;
  /** How far along the first car already is, so one is in sight from the start. */
  start: number;
  cars: readonly Vehicle[];
}

const LANES: readonly Lane[] = [
  {
    direction: -1,
    depth: 7.4,
    pace: 33,
    start: 6,
    cars: [
      { color: [242, 196, 92], van: true },
      { color: [236, 232, 222], van: false },
      { color: [126, 170, 110], van: false },
    ],
  },
  {
    direction: 1,
    depth: 12.4,
    pace: 37,
    start: 16,
    cars: [
      { color: [214, 76, 74], van: false },
      { color: [84, 160, 176], van: true },
      { color: [226, 142, 82], van: false },
    ],
  },
];

/** Road for every car, in units; wider streets get more of them. */
const SPACING = 190;
/** A car enters this far before the left edge, and the beam has left this far after the right. */
const RUN_IN = 24;

/** All the cars on a street `width` units wide whose pavement starts at `base`. */
export function drawTraffic(
  ctx: CanvasRenderingContext2D,
  mood: Mood,
  steps: number,
  width: number,
  base: number,
  u: number,
) {
  // At least three per lane, so a small street does not see the same one all the time.
  const count = Math.max(3, Math.ceil((width + RUN_IN * 2) / SPACING));
  const lap = count * SPACING;
  for (const { direction, depth, pace, start, cars } of LANES) {
    for (let i = 0; i < count; i += 1) {
      // Uneven gaps; the shift stays far below the spacing.
      const gap = i === 0 ? 0 : Math.sin(i * 2.4 + depth) * 45;
      const driven = (start + RUN_IN + i * SPACING + gap + (steps / 60) * pace) % lap;
      const at = driven - RUN_IN;
      if (at > width + RUN_IN) continue;
      const x = direction > 0 ? at : width - at;
      const y = depth + Math.sin(steps * 0.4 + i) * 0.05;
      drawVehicle(ctx, cars[i % cars.length]!, direction, mood, at, x * u, base + y * u, u);
    }
  }
}

function drawVehicle(
  ctx: CanvasRenderingContext2D,
  { color: paint, van }: Vehicle,
  direction: 1 | -1,
  mood: Mood,
  travelled: number,
  x: number,
  y: number,
  u: number,
) {
  const length = van ? 15 : 13;
  const lamps = ramp(mood.night, 0.15, 0.6);
  const tone = (color: Rgb) =>
    rgba(
      mix(
        mix(color, [color[0], color[1] * 0.72, color[2] * 0.62], mood.gold * 0.6),
        [color[0] * 0.3, color[1] * 0.32, color[2] * 0.56],
        mood.night * 0.92,
      ),
    );

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(direction * u, u);
  ctx.fillStyle = "rgba(20,16,44,.3)";
  ctx.beginPath();
  ctx.ellipse(length / 2, 0.15, length * 0.53, 0.7, 0, 0, TAU);
  ctx.fill();

  ctx.fillStyle = tone(paint);
  ctx.beginPath();
  if (van) {
    ctx.roundRect(0, -7.2, length, 6.2, [1, 2.6, 0.8, 0.6]);
  } else {
    ctx.moveTo(0.1, -1);
    ctx.lineTo(0.1, -3.2);
    ctx.quadraticCurveTo(0.3, -4, 1.4, -4.1);
    ctx.quadraticCurveTo(2.6, -6.6, 4.4, -6.6);
    ctx.lineTo(7, -6.6);
    ctx.quadraticCurveTo(8.6, -6.5, 10, -4.1);
    ctx.quadraticCurveTo(12.8, -3.8, 12.9, -2.2);
    ctx.lineTo(12.9, -1);
  }
  ctx.fill();
  ctx.fillStyle = tone(mix(paint, [30, 22, 60], 0.3));
  ctx.fillRect(0.2, -2, length - 0.4, 1);
  if (van) {
    ctx.fillStyle = tone([255, 250, 240]);
    ctx.fillRect(0.2, -3.5, length - 0.4, 0.5);
  }

  // Lit from inside once it is dark.
  ctx.fillStyle = rgba(mix([96, 148, 172], [255, 206, 128], lamps * 0.75));
  ctx.beginPath();
  if (van) {
    ctx.roundRect(11.2, -6.2, 2.9, 2.5, [0.3, 1.4, 0.3, 0.3]);
    for (const left of [1.1, 4.4, 7.7]) ctx.roundRect(left, -6.2, 2.7, 2.2, 0.35);
  } else {
    ctx.moveTo(2.3, -4.1);
    ctx.quadraticCurveTo(3.2, -5.9, 4.5, -5.9);
    ctx.lineTo(5.4, -5.9);
    ctx.lineTo(5.4, -4.1);
    ctx.closePath();
    ctx.moveTo(6, -4.1);
    ctx.lineTo(6, -5.9);
    ctx.lineTo(6.9, -5.9);
    ctx.quadraticCurveTo(8, -5.8, 9.1, -4.1);
    ctx.closePath();
  }
  ctx.fill();

  for (const hub of [length * 0.23, length * 0.79]) {
    ctx.fillStyle = "#1d1a2e";
    ctx.beginPath();
    ctx.arc(hub, -1, 1.45, 0, TAU);
    ctx.fill();
    ctx.fillStyle = tone([206, 204, 214]);
    ctx.beginPath();
    ctx.arc(hub, -1, 0.72, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#1d1a2e";
    ctx.lineWidth = 0.22;
    const turn = (travelled / 1.45) % TAU;
    ctx.beginPath();
    ctx.moveTo(hub - Math.cos(turn) * 0.7, -1 - Math.sin(turn) * 0.7);
    ctx.lineTo(hub + Math.cos(turn) * 0.7, -1 + Math.sin(turn) * 0.7);
    ctx.stroke();
  }

  ctx.fillStyle = rgba(mix([240, 226, 196], [255, 248, 214], lamps));
  ctx.fillRect(length - 0.7, -3.3, 0.7, 0.9);
  ctx.fillStyle = rgba(mix([168, 48, 52], [255, 70, 62], lamps));
  ctx.fillRect(0, -3.3, 0.5, 0.9);
  if (lamps > 0) {
    const beam = ctx.createLinearGradient(length, 0, length + 22, 0);
    beam.addColorStop(0, rgba([255, 240, 190], 0.62 * lamps));
    beam.addColorStop(1, rgba([255, 240, 190], 0));
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(length - 0.2, -3.2);
    ctx.lineTo(length + 22, -4.4);
    ctx.lineTo(length + 22, 1);
    ctx.lineTo(length - 0.2, -2.5);
    ctx.fill();
    shine(ctx, length, -2.9, 2.6, 2.6, [255, 246, 210], 0.9 * lamps);
    shine(ctx, 0, -2.9, 2.4, 2.4, [255, 70, 60], 0.7 * lamps);
  }
  ctx.restore();
}
