import { clamp, TAU } from "../core/utils";
import type { Paint } from "./LiquidBowlPaint";

export interface Spot {
  x: number;
  base: number;
  /** Nearer vessels are drawn a little larger. */
  size: number;
}

export interface Layout {
  radius: number;
  rows: number;
  /** Height of a tube in radii. */
  tube: number;
  spots: Spot[];
}

/** Picks the number of shelves that leaves the vessels largest. */
export function arrange(count: number, w: number, h: number, tubes: boolean): Layout {
  const shortest = tubes ? 4.1 : 2.85;
  let best: Layout = { radius: 0, rows: 1, tube: 0, spots: [] };
  for (let rows = 1; rows <= count; rows += 1) {
    const columns = Math.ceil(count / rows);
    const shelf = h / rows;
    // On one table three or more bowls stand in two staggered lines, which leaves them larger.
    const staggered = !tubes && rows === 1 && columns > 2;
    const pitch = tubes ? 2.7 : staggered ? 2.12 : 2.42;
    const radius = Math.min(
      shelf / (shortest + (staggered ? 0.35 : 0)),
      w / (columns * pitch + (staggered ? 0.24 : 0.3)),
    );
    if (radius <= best.radius * 1.02) continue;
    const tube = clamp((shelf * 0.76) / radius, 3.2, 5);
    const used = tubes ? tube + 0.8 : staggered ? 3.15 : 2.8;
    const under = radius * (tubes ? 0.42 : 0.4) + Math.max(0, shelf - radius * used) * 0.44;
    const spots = Array.from({ length: count }, (_, index) => {
      const row = Math.floor(index / columns);
      const inRow = Math.min(columns, count - row * columns);
      const gap = Math.min(w / (inRow + (staggered ? 0.03 : 0.1)), radius * pitch * 1.25);
      const back = staggered && index % 2 === 0;
      return {
        x: w / 2 + ((index % columns) - (inRow - 1) / 2) * gap,
        base: shelf * (row + 1) - under - (back ? radius * 0.34 : 0),
        size: staggered ? (back ? 0.93 : 1.16) : 1,
      };
    });
    best = { radius, rows, tube, spots };
  }
  return best;
}

interface GlassShape {
  ctx: CanvasRenderingContext2D;
  /** Radius of a vessel. */
  r: number;
  /** Height of a tube in radii. */
  tube: number;
  /** How flat an ellipse looks from this eye height. */
  flat: number;
  /** Starts a path around a tube of the given half width. */
  tubePath: (x: number, base: number, half: number) => void;
}

/** The glass itself, drawn in two halves with the liquid between them. */
export function createGlass({ ctx, r, tube, flat, tubePath }: GlassShape) {
  const drawBowlGlass = (tilt: number, x: number, base: number, paint: Paint, front: boolean) => {
    const y = base - r * 0.96;
    // The opening rolls with the bowl; reflections stay where the light is.
    const turn = tilt * 1.25;
    const mouthX = x + Math.sin(turn) * r * 0.9;
    const mouthY = y - Math.cos(turn) * r * 0.9;
    ctx.lineWidth = Math.max(1, r * 0.022);
    if (!front) {
      const shell = ctx.createRadialGradient(x, y, r * 0.55, x, y, r);
      shell.addColorStop(0, "rgb(255 255 255 / 0.02)");
      shell.addColorStop(0.8, "rgb(215 225 255 / 0.06)");
      shell.addColorStop(1, "rgb(225 232 255 / 0.24)");
      ctx.fillStyle = shell;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
      return;
    }
    // Rim light: brighter above, tinted by the liquid below.
    const edge = ctx.createLinearGradient(x - r * 0.4, y - r, x + r * 0.4, y + r);
    edge.addColorStop(0, "rgb(255 255 255 / 0.75)");
    edge.addColorStop(0.45, "rgb(255 255 255 / 0.2)");
    edge.addColorStop(1, paint.light);
    ctx.strokeStyle = edge;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.985, 0, TAU);
    ctx.stroke();

    ctx.fillStyle = "rgb(8 8 24 / 0.35)";
    ctx.beginPath();
    ctx.ellipse(mouthX, mouthY, r * 0.43, r * 0.115, turn, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "rgb(225 232 255 / 0.28)";
    ctx.lineWidth = Math.max(1.5, r * 0.06);
    ctx.stroke();
    ctx.strokeStyle = "rgb(255 255 255 / 0.9)";
    ctx.lineWidth = Math.max(0.75, r * 0.016);
    ctx.beginPath();
    ctx.ellipse(
      mouthX,
      mouthY + r * 0.012,
      r * 0.445,
      r * 0.125,
      turn,
      Math.PI * 0.12,
      Math.PI * 0.9,
    );
    ctx.stroke();

    // Reflections of a soft lamp on the shoulder, and a faint echo low on the other side.
    const lamp = ctx.createLinearGradient(x - r * 0.8, y + r * 0.1, x - r * 0.1, y - r * 0.8);
    lamp.addColorStop(0, "rgb(255 255 255 / 0.12)");
    lamp.addColorStop(1, "rgb(255 255 255 / 0.72)");
    const arc = (radius: number, from: number, to: number, thickness: number) => {
      ctx.lineWidth = r * thickness;
      ctx.beginPath();
      ctx.arc(x, y, r * radius, Math.PI * from, Math.PI * to);
      ctx.stroke();
    };
    ctx.lineCap = "round";
    ctx.strokeStyle = lamp;
    arc(0.79, 1.04, 1.28, 0.1);
    arc(0.79, 1.355, 1.37, 0.1);
    ctx.strokeStyle = "rgb(255 255 255 / 0.4)";
    arc(0.86, 0.16, 0.3, 0.03);
    ctx.lineCap = "butt";
  };

  const drawTubeGlass = (x: number, base: number, paint: Paint, front: boolean) => {
    const top = base - tube * r;
    if (!front) {
      tubePath(x, base, r);
      const shell = ctx.createLinearGradient(x - r, 0, x + r, 0);
      shell.addColorStop(0, "rgb(225 232 255 / 0.3)");
      shell.addColorStop(0.16, "rgb(215 225 255 / 0.07)");
      shell.addColorStop(0.8, "rgb(215 225 255 / 0.04)");
      shell.addColorStop(1, "rgb(225 232 255 / 0.24)");
      ctx.fillStyle = shell;
      ctx.fill();
      ctx.strokeStyle = "rgb(255 255 255 / 0.3)";
      ctx.lineWidth = Math.max(1, r * 0.03);
      ctx.beginPath();
      ctx.ellipse(x, top, r, r * flat, 0, Math.PI, TAU);
      ctx.stroke();
      return;
    }
    const edge = ctx.createLinearGradient(0, top, 0, base);
    edge.addColorStop(0, "rgb(255 255 255 / 0.75)");
    edge.addColorStop(0.5, "rgb(255 255 255 / 0.28)");
    edge.addColorStop(1, paint.light);
    ctx.strokeStyle = edge;
    ctx.lineWidth = Math.max(1, r * 0.03);
    tubePath(x, base, r * 0.985);
    ctx.stroke();
    ctx.strokeStyle = "rgb(255 255 255 / 0.85)";
    ctx.lineWidth = Math.max(1, r * 0.04);
    ctx.beginPath();
    ctx.ellipse(x, top, r, r * flat, 0, 0, Math.PI);
    ctx.stroke();

    const shine = ctx.createLinearGradient(0, top, 0, base);
    shine.addColorStop(0, "rgb(255 255 255 / 0.5)");
    shine.addColorStop(0.55, "rgb(255 255 255 / 0.26)");
    shine.addColorStop(1, "rgb(255 255 255 / 0.05)");
    ctx.fillStyle = shine;
    const length = tube * r;
    ctx.beginPath();
    ctx.roundRect(x - r * 0.72, top + r * 0.42, r * 0.2, length * 0.78, r * 0.1);
    ctx.roundRect(x - r * 0.42, top + r * 0.5, r * 0.07, length * 0.5, r * 0.035);
    ctx.roundRect(x + r * 0.72, top + r * 0.5, r * 0.06, length * 0.7, r * 0.03);
    ctx.fill();
  };

  return { drawBowlGlass, drawTubeGlass };
}
