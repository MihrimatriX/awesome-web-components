import { TAU } from "../core/utils";
import { mix, type Rgb, rgba } from "./DayNightCitySky";

/** What the town lends to the painter of its houses. Units: 0 is the pavement, up is negative. */
export interface HouseKit {
  ctx: CanvasRenderingContext2D;
  random: () => number;
  box: (color: string, x: number, y: number, width: number, height: number, r?: number) => void;
  shape: (color: string, draw: () => void) => void;
  /** Paints on the layer that stays in front of lit windows. */
  inFront: (draw: (front: CanvasRenderingContext2D) => void) => void;
  pane: (
    x: number,
    y: number,
    width: number,
    height: number,
    arched: boolean,
    shop?: boolean,
  ) => void;
  chimney: (x: number, y: number) => void;
}

type Roof = "step" | "flat" | "mansard" | "gable" | "bell" | "hip";

interface Plan {
  width: number;
  /** Floors above the ground floor. */
  floors: number;
  columns: number;
  roof: Roof;
  roofColor: Rgb;
  ground: "door" | "shop";
  awning?: string;
  arched?: boolean;
  shutters?: string;
  flowers?: boolean;
  chimney?: boolean;
  /** Extra on a flat roof. */
  top?: "tank" | "antenna";
  texture: "brick" | "boards" | "plain";
}

export const WALLS = [
  "#dd6b4d",
  "#f2bc62",
  "#57a7a0",
  "#efe3cf",
  "#7f8cc4",
  "#ea8f8c",
  "#93b56f",
  "#cf8453",
  "#6d9bd1",
];

const PLANS: readonly Plan[] = [
  {
    width: 17,
    floors: 3,
    columns: 2,
    roof: "step",
    roofColor: [150, 70, 58],
    ground: "door",
    texture: "brick",
  },
  {
    width: 21,
    floors: 5,
    columns: 3,
    roof: "flat",
    roofColor: [120, 84, 58],
    ground: "shop",
    awning: "#c9473f",
    top: "tank",
    texture: "plain",
  },
  {
    width: 19,
    floors: 3,
    columns: 2,
    roof: "mansard",
    roofColor: [62, 74, 110],
    ground: "door",
    shutters: "#2f6f73",
    chimney: true,
    texture: "boards",
  },
  {
    width: 16,
    floors: 4,
    columns: 2,
    roof: "gable",
    roofColor: [184, 86, 62],
    ground: "door",
    flowers: true,
    texture: "plain",
  },
  {
    width: 23,
    floors: 5,
    columns: 4,
    roof: "flat",
    roofColor: [72, 78, 120],
    ground: "shop",
    awning: "#eaa23b",
    top: "antenna",
    texture: "brick",
  },
  {
    width: 19,
    floors: 2,
    columns: 2,
    roof: "hip",
    roofColor: [122, 62, 84],
    ground: "shop",
    awning: "#4b8f7c",
    chimney: true,
    arched: true,
    texture: "plain",
  },
  {
    width: 16,
    floors: 4,
    columns: 2,
    roof: "bell",
    roofColor: [92, 104, 72],
    ground: "door",
    arched: true,
    texture: "brick",
  },
  {
    width: 21,
    floors: 4,
    columns: 3,
    roof: "mansard",
    roofColor: [88, 58, 66],
    ground: "door",
    flowers: true,
    chimney: true,
    texture: "brick",
  },
  {
    width: 17,
    floors: 2,
    columns: 2,
    roof: "gable",
    roofColor: [68, 82, 128],
    ground: "door",
    shutters: "#f4f0e6",
    texture: "boards",
  },
];

const FLOOR = 7.3;
const GROUND = 9.6;
export const INK: Rgb = [44, 34, 66];
const WHITE: Rgb = [255, 255, 255];
export const TRIM: Rgb = [255, 243, 224];

/** Width of house number `index` (any whole number) with the gap to the next one. */
export const houseWidth = (index: number): number => planAt(index).width + 0.3;
export const HOUSES = PLANS.length;

const planAt = (index: number) => PLANS[((index % PLANS.length) + PLANS.length) % PLANS.length]!;

/** Returns the function that paints house number `index` with its left edge at `x`. */
export function housePainter(kit: HouseKit, walls: Rgb[]) {
  const { ctx, random, box, shape, inFront, pane } = kit;

  const drawWall = (plan: Plan, x: number, height: number, wall: Rgb) => {
    const { width, texture } = plan;
    box(rgba(wall), x, -height, width, height);
    if (texture === "brick") {
      for (let i = 0; i < width * height * 0.16; i += 1) {
        const tone = random() > 0.5 ? mix(wall, INK, 0.16) : mix(wall, WHITE, 0.18);
        ctx.fillStyle = rgba(tone, 0.8);
        const row = Math.floor(random() * (height / 0.9));
        ctx.fillRect(x + 0.3 + random() * (width - 2), -row * 0.9 - 0.7, 1.3, 0.45);
      }
    } else if (texture === "boards") {
      ctx.fillStyle = rgba(mix(wall, INK, 0.3), 0.3);
      for (let y = 1.2; y < height; y += 1.2) ctx.fillRect(x, -y, width, 0.16);
    }
    // Light from the left.
    const side = ctx.createLinearGradient(x, 0, x + width, 0);
    side.addColorStop(0, "rgba(255,255,255,.2)");
    side.addColorStop(0.16, "rgba(255,255,255,.04)");
    side.addColorStop(0.72, rgba(INK, 0.03));
    side.addColorStop(1, rgba(INK, 0.24));
    ctx.fillStyle = side;
    ctx.fillRect(x, -height, width, height);
  };

  const drawChimney = (x: number, foot: number, tall: number) => {
    box("#a4604e", x, foot - tall, 2.1, tall + 2);
    box(rgba(INK, 0.2), x + 1.3, foot - tall, 0.8, tall + 2);
    box("#7d4438", x - 0.3, foot - tall - 0.6, 2.7, 0.9, 0.15);
    kit.chimney(x + 1, foot - tall - 0.8);
  };

  const drawRoof = (plan: Plan, x: number, height: number, wall: Rgb) => {
    const { width, roof, roofColor } = plan;
    const middle = x + width / 2;
    const dark = rgba(mix(roofColor, INK, 0.35));
    const trim = rgba(TRIM);
    const tiles = (from: number, to: number) => {
      ctx.fillStyle = rgba(INK, 0.14);
      for (let y = from; y < to; y += 1.25) ctx.fillRect(x - 2, -height - y, width + 4, 0.2);
    };
    if (roof === "flat") {
      box(rgba(mix(wall, INK, 0.16)), x - 0.5, -height - 2, width + 1, 2);
      box(trim, x - 0.9, -height - 2.6, width + 1.8, 0.9, 0.2);
      box(trim, x - 0.5, -height - 0.2, width + 1, 0.5);
      if (plan.top === "tank") {
        const left = x + width * 0.56;
        ctx.strokeStyle = "#5c4034";
        ctx.lineWidth = 0.42;
        ctx.beginPath();
        for (const leg of [0.5, 2.9, 5.3]) {
          ctx.moveTo(left + leg, -height - 2.5);
          ctx.lineTo(left + leg, -height - 5.6);
        }
        ctx.moveTo(left + 0.5, -height - 2.7);
        ctx.lineTo(left + 5.3, -height - 5.4);
        ctx.stroke();
        box("#b07a52", left, -height - 10.4, 5.8, 5, 0.3);
        box(rgba(INK, 0.18), left + 3.9, -height - 10.4, 1.9, 5, 0.3);
        box("#6c4838", left, -height - 9.2, 5.8, 0.35);
        box("#6c4838", left, -height - 6.9, 5.8, 0.35);
        shape("#7c5240", () => {
          ctx.moveTo(left - 0.5, -height - 10.3);
          ctx.lineTo(left + 2.9, -height - 13);
          ctx.lineTo(left + 6.3, -height - 10.3);
        });
      } else {
        box(rgba(mix(wall, INK, 0.28)), x + 3, -height - 5.6, 7, 3.1, 0.2);
        box(rgba(mix(wall, WHITE, 0.1)), x + 2.6, -height - 6, 7.8, 0.7, 0.2);
        ctx.strokeStyle = "#564f70";
        ctx.lineWidth = 0.3;
        ctx.beginPath();
        ctx.moveTo(x + width - 5, -height - 2.5);
        ctx.lineTo(x + width - 5, -height - 11);
        for (const [dy, half] of [
          [10.4, 1.5],
          [9, 2.1],
          [7.6, 1.5],
        ] as const) {
          ctx.moveTo(x + width - 5 - half, -height - dy);
          ctx.lineTo(x + width - 5 + half, -height - dy);
        }
        ctx.stroke();
      }
      return;
    }
    if (plan.chimney) drawChimney(x + width * 0.74, -height - 3, roof === "hip" ? 5.4 : 6.6);
    ctx.save();
    if (roof === "step") {
      const steps = 4;
      for (let i = 0; i < steps; i += 1) {
        const half = (width / 2) * (1 - i / (steps + 0.3));
        box(rgba(mix(wall, WHITE, 0.03)), middle - half, -height - (i + 1) * 2.2, half * 2, 2.4);
        box(rgba(INK, 0.1), middle + half * 0.4, -height - (i + 1) * 2.2, half * 0.6, 2.4);
        box(trim, middle - half - 0.3, -height - (i + 1) * 2.2 - 0.5, half * 2 + 0.6, 0.65, 0.15);
      }
      pane(middle - 1.2, -height - 5.6, 2.4, 3.4, true);
    } else if (roof === "bell") {
      shape(trim, () => {
        ctx.moveTo(x - 0.5, -height);
        ctx.bezierCurveTo(x + 3, -height - 1, x + 2, -height - 8, middle - 2, -height - 9.4);
        ctx.quadraticCurveTo(middle, -height - 13, middle + 2, -height - 9.4);
        ctx.bezierCurveTo(
          x + width - 2,
          -height - 8,
          x + width - 3,
          -height - 1,
          x + width + 0.5,
          -height,
        );
      });
      shape(rgba(wall), () => {
        ctx.moveTo(x + 0.6, -height + 0.3);
        ctx.bezierCurveTo(
          x + 3.8,
          -height - 1,
          x + 2.9,
          -height - 7.4,
          middle - 1.7,
          -height - 8.7,
        );
        ctx.quadraticCurveTo(middle, -height - 11.6, middle + 1.7, -height - 8.7);
        ctx.bezierCurveTo(
          x + width - 2.9,
          -height - 7.4,
          x + width - 3.8,
          -height - 1,
          x + width - 0.6,
          -height + 0.3,
        );
      });
      pane(middle - 1.3, -height - 6.2, 2.6, 3.8, true);
    } else if (roof === "mansard") {
      ctx.beginPath();
      ctx.moveTo(x - 0.8, -height);
      ctx.quadraticCurveTo(x + 1.2, -height - 3, x + 1.9, -height - 8);
      ctx.lineTo(x + width - 1.9, -height - 8);
      ctx.quadraticCurveTo(x + width - 1.2, -height - 3, x + width + 0.8, -height);
      ctx.closePath();
      ctx.fillStyle = rgba(roofColor);
      ctx.fill();
      ctx.clip();
      tiles(0.9, 8);
      box(rgba(INK, 0.16), x + width * 0.76, -height - 9, width, 9);
      ctx.restore();
      ctx.save();
      box(dark, x + 1.3, -height - 8.6, width - 2.6, 0.9, 0.2);
      const dormers = plan.columns;
      for (let i = 0; i < dormers; i += 1) {
        const at = x + (width * (i + 0.5)) / dormers;
        box(rgba(mix(TRIM, INK, 0.1)), at - 1.9, -height - 5.6, 3.8, 5.1, 0.2);
        shape(dark, () => {
          ctx.moveTo(at - 2.5, -height - 5.4);
          ctx.quadraticCurveTo(at, -height - 8.6, at + 2.5, -height - 5.4);
        });
        pane(at - 1.1, -height - 4.9, 2.2, 3.6, false);
      }
      box(trim, x - 1, -height - 0.3, width + 2, 0.8, 0.2);
    } else {
      // Gable and hip: a tiled triangle, seen from the front or from the long side.
      const peak = roof === "gable" ? 9.4 : 6.4;
      const flat = roof === "gable" ? 0 : width * 0.27;
      ctx.beginPath();
      ctx.moveTo(x - 1.2, -height + 0.3);
      ctx.lineTo(middle - flat, -height - peak);
      ctx.lineTo(middle + flat, -height - peak);
      ctx.lineTo(x + width + 1.2, -height + 0.3);
      ctx.closePath();
      ctx.fillStyle = rgba(roofColor);
      ctx.fill();
      ctx.save();
      ctx.clip();
      tiles(0.6, peak);
      shape(rgba(INK, 0.15), () => {
        ctx.moveTo(middle + flat, -height - peak);
        ctx.lineTo(x + width + 2, -height + 1);
        ctx.lineTo(middle + flat + width * 0.1, -height + 1);
      });
      ctx.restore();
      if (roof === "gable") {
        shape(rgba(mix(wall, WHITE, 0.08)), () => {
          ctx.moveTo(x + 2.1, -height + 0.3);
          ctx.lineTo(middle, -height - peak + 2.5);
          ctx.lineTo(x + width - 2.1, -height + 0.3);
        });
        pane(middle - 1.15, -height - 4.1, 2.3, 2.9, true);
      }
      box(dark, x - 1.4, -height - 0.1, width + 2.8, 0.7, 0.3);
    }
    ctx.restore();
  };

  const drawShop = (plan: Plan, x: number) => {
    const { width, awning = "#c9473f" } = plan;
    box("#4a3c4f", x + 0.8, -GROUND + 0.6, width - 1.6, GROUND - 0.6, 0.2);
    pane(x + 1.7, -6.3, width - 8.2, 4.6, false, true);
    box("#6d5664", x + 1.5, -1.3, width - 7.8, 1.3);
    drawDoor(x + width - 5, "#8d4a3d");
    const stripes = Math.round((width - 0.6) / 1.9);
    const step = (width - 0.6) / stripes;
    for (let i = 0; i < stripes; i += 1) {
      const left = x + 0.3 + i * step;
      shape(i % 2 === 0 ? awning : "#fff6e8", () => {
        ctx.moveTo(left + 0.25, -GROUND);
        ctx.lineTo(left + step + 0.05 + 0.25 * (i === stripes - 1 ? -1 : 1), -GROUND);
        ctx.lineTo(left + step + 0.05, -6.9);
        ctx.arc(left + step / 2, -6.9, step / 2, 0, Math.PI);
      });
    }
    box(rgba(INK, 0.13), x + 0.3, -7.5, width - 0.6, 0.7);
    box(rgba(TRIM), x - 0.2, -GROUND - 0.5, width + 0.4, 0.8, 0.2);
  };

  const drawDoor = (x: number, color: string) => {
    box(rgba(mix(TRIM, INK, 0.08)), x - 0.5, -6.9, 4, 6.9, 0.2);
    box(color, x, -5.5, 3, 5.5, 0.1);
    box("rgba(0,0,0,.16)", x + 0.45, -4.9, 2.1, 1.8, 0.1);
    box("rgba(0,0,0,.16)", x + 0.45, -2.5, 2.1, 1.8, 0.1);
    box("#ffd989", x + 2.3, -2.95, 0.4, 0.4, 0.2);
    pane(x, -6.5, 3, 0.9, false);
    box("#b9aea6", x - 0.9, -0.5, 4.8, 0.5, 0.1);
  };

  return (index: number, x: number) => {
    const plan = planAt(index);
    // The second time around the same house comes in another colour.
    const lap = Math.floor(index / PLANS.length);
    const wall = walls[(((index + lap * 4) % walls.length) + walls.length) % walls.length]!;
    const { width, floors, columns } = plan;
    const height = GROUND + floors * FLOOR;
    drawWall(plan, x, height, wall);

    const gap = (width - 1.6) / columns;
    const wide = Math.min(3.5, gap * 0.56);
    for (let floor = 0; floor < floors; floor += 1) {
      const y = -GROUND - floor * FLOOR - 5.7;
      for (let column = 0; column < columns; column += 1) {
        const left = x + 0.8 + gap * (column + 0.5) - wide / 2;
        if (plan.shutters) {
          for (const side of [left - 1.75, left + wide + 0.45]) {
            box(plan.shutters, side, y - 0.1, 1.3, 4.5, 0.1);
            ctx.fillStyle = rgba(INK, 0.18);
            for (let i = 0; i < 5; i += 1) ctx.fillRect(side + 0.2, y + 0.4 + i * 0.8, 0.9, 0.25);
          }
        }
        box(rgba(INK, 0.14), left - 0.4, y + 4.7, wide + 1.3, 0.55);
        pane(left, y, wide, 4.3, Boolean(plan.arched));
        box(rgba(TRIM), left - 0.8, y + 4.4, wide + 1.6, 0.55, 0.1);
        if (plan.flowers && floor % 2 === 0) {
          inFront((front) => {
            box("#8a5340", left - 0.5, y + 3.75, wide + 1, 0.9, 0.1);
            for (let i = 0; i < 6; i += 1) {
              const fx = left - 0.3 + (i * (wide + 0.6)) / 5;
              shape(i % 2 === 0 ? "#5f9a58" : "#e8577a", () =>
                front.arc(fx, y + 3.55 - (i % 2) * 0.25, 0.5, 0, TAU),
              );
            }
          });
        } else if (!plan.arched && !plan.shutters) {
          box(rgba(TRIM), left - 0.6, y - 1, wide + 1.2, 0.5, 0.1);
        }
      }
    }
    box(rgba(mix(wall, INK, 0.3), 0.5), x, -GROUND - 0.2, width, 0.5);
    if (plan.ground === "shop") drawShop(plan, x);
    else {
      box(rgba(mix(wall, INK, 0.2), 0.55), x, -2, width, 2);
      drawDoor(x + width * 0.2, rgba(mix(mix(wall, INK, 0.45), [40, 90, 110], 0.3)));
      pane(x + width * 0.58, -7, 4.2, 4.2, Boolean(plan.arched));
      box(rgba(TRIM), x + width * 0.58 - 0.7, -2.7, 5.6, 0.55, 0.1);
    }
    drawRoof(plan, x, height, wall);
  };
}
