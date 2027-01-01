import { seededRandom, TAU } from "../core/utils";

export type Rgb = readonly [number, number, number];
export type Topping = "ears" | "antennae" | "horns" | "sprout" | "tuft" | "cat" | "spikes" | "none";
export type Coat = "plain" | "belly" | "spots" | "stripes" | "fluffy";

const WHITE: Rgb = [255, 255, 255];
export const INK: Rgb = [46, 24, 66];

export const mix = (from: Rgb, to: Rgb, amount: number): Rgb => [
  from[0] + (to[0] - from[0]) * amount,
  from[1] + (to[1] - from[1]) * amount,
  from[2] + (to[2] - from[2]) * amount,
];

export const rgba = ([red, green, blue]: Rgb, alpha = 1): string =>
  `rgba(${Math.round(red)},${Math.round(green)},${Math.round(blue)},${alpha})`;

function surface(size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(size));
  canvas.height = canvas.width;
  return { canvas, ctx: canvas.getContext("2d") };
}

/** Any CSS colour as numbers; one that cannot be read (still being typed) becomes `fallback`. */
export function readColor(color: string, fallback: string): Rgb {
  const { ctx } = surface(1);
  if (!ctx) return WHITE;
  ctx.fillStyle = CSS.supports("color", color) ? color : fallback;
  ctx.fillRect(0, 0, 1, 1);
  const [red, green, blue] = ctx.getImageData(0, 0, 1, 1).data;
  return [red!, green!, blue!];
}

/** The body picture is this many radii wide, which leaves room for ears and the shadow. */
export const BODY_SPAN = 3.4;

/** Everything here is in body radii, with 0,0 in the middle of the body. */
function drawTopping(ctx: CanvasRenderingContext2D, topping: Topping, color: Rgb) {
  const dark = rgba(mix(color, INK, 0.3));
  const deep = rgba(mix(color, INK, 0.5));
  const pale = rgba(mix(color, WHITE, 0.5));
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    if (topping === "ears") {
      ctx.fillStyle = rgba(mix(color, INK, 0.12));
      ctx.beginPath();
      ctx.arc(0.66, -0.82, 0.34, 0, TAU);
      ctx.fill();
      ctx.fillStyle = pale;
      ctx.beginPath();
      ctx.arc(0.67, -0.81, 0.19, 0, TAU);
      ctx.fill();
    } else if (topping === "cat") {
      ctx.fillStyle = rgba(mix(color, INK, 0.1));
      ctx.beginPath();
      ctx.moveTo(0.22, -0.9);
      ctx.quadraticCurveTo(0.5, -1.42, 0.72, -1.4);
      ctx.quadraticCurveTo(0.95, -1.1, 0.9, -0.42);
      ctx.fill();
      ctx.fillStyle = pale;
      ctx.beginPath();
      ctx.moveTo(0.44, -0.92);
      ctx.quadraticCurveTo(0.6, -1.2, 0.7, -1.19);
      ctx.quadraticCurveTo(0.82, -1, 0.78, -0.62);
      ctx.fill();
    } else if (topping === "horns") {
      const horn = ctx.createLinearGradient(0.4, -0.8, 0.7, -1.4);
      horn.addColorStop(0, "#d9b98c");
      horn.addColorStop(1, "#fff6df");
      ctx.fillStyle = horn;
      ctx.beginPath();
      ctx.moveTo(0.3, -0.86);
      ctx.quadraticCurveTo(0.44, -1.2, 0.8, -1.36);
      ctx.quadraticCurveTo(0.86, -1.02, 0.66, -0.66);
      ctx.fill();
    } else if (topping === "antennae") {
      ctx.strokeStyle = dark;
      ctx.lineWidth = 0.07;
      ctx.beginPath();
      ctx.moveTo(0.2, -0.9);
      ctx.quadraticCurveTo(0.24, -1.26, 0.5, -1.38);
      ctx.stroke();
      const ball = ctx.createRadialGradient(0.48, -1.44, 0.02, 0.52, -1.38, 0.17);
      ball.addColorStop(0, "#fff");
      ball.addColorStop(0.35, pale);
      ball.addColorStop(1, dark);
      ctx.fillStyle = ball;
      ctx.beginPath();
      ctx.arc(0.52, -1.38, 0.15, 0, TAU);
      ctx.fill();
    } else if (topping === "sprout") {
      ctx.strokeStyle = "#4c8f4f";
      ctx.lineWidth = 0.07;
      ctx.beginPath();
      ctx.moveTo(0, -0.92);
      ctx.lineTo(0, -1.18);
      ctx.stroke();
      ctx.fillStyle = side > 0 ? "#7cc46a" : "#5fae5c";
      ctx.beginPath();
      ctx.moveTo(0, -1.16);
      ctx.quadraticCurveTo(0.14, -1.52, 0.56, -1.44);
      ctx.quadraticCurveTo(0.44, -1.1, 0, -1.16);
      ctx.fill();
    }
    ctx.restore();
  }
  if (topping === "tuft") {
    ctx.strokeStyle = deep;
    ctx.lineWidth = 0.085;
    for (const [lean, tall] of [
      [-0.34, 1.24],
      [-0.1, 1.42],
      [0.16, 1.4],
      [0.38, 1.2],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(lean * 0.3, -0.92);
      ctx.quadraticCurveTo(lean * 0.35, -tall + 0.06, lean, -tall);
      ctx.stroke();
    }
  } else if (topping === "spikes") {
    ctx.fillStyle = deep;
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.rotate(i * 0.34);
      ctx.beginPath();
      ctx.moveTo(-0.15, -0.94);
      ctx.quadraticCurveTo(0, -1.38 + Math.abs(i) * 0.05, 0.03, -1.36 + Math.abs(i) * 0.05);
      ctx.quadraticCurveTo(0.08, -1.1, 0.15, -0.94);
      ctx.fill();
      ctx.restore();
    }
  }
}

export function drawBody(
  r: number,
  dpr: number,
  color: Rgb,
  coat: Coat,
  topping: Topping,
  seed: number,
) {
  const { canvas, ctx } = surface(r * BODY_SPAN * dpr);
  if (!ctx) return canvas;
  const random = seededRandom(seed);
  ctx.setTransform(r * dpr, 0, 0, r * dpr, canvas.width / 2, canvas.height / 2);

  const outline = new Path2D();
  if (coat === "fluffy") {
    // Short locks all around, each a little different.
    const locks = 34;
    for (let i = 0; i <= locks; i += 1) {
      const angle = (i / locks) * TAU;
      const tip = 1.03 + (i === locks ? 0 : random() * 0.07);
      const x = Math.cos(angle) * 0.95;
      const y = Math.sin(angle) * 0.95;
      if (i === 0) outline.moveTo(x, y);
      else {
        const middle = angle - TAU / locks / 2;
        outline.quadraticCurveTo(
          Math.cos(middle) * tip * 1.05,
          Math.sin(middle) * tip * 1.05,
          x,
          y,
        );
      }
    }
    outline.closePath();
  } else {
    // A touch heavier at the bottom than a circle.
    outline.moveTo(0, -1);
    outline.bezierCurveTo(0.58, -1, 1, -0.54, 1, 0.06);
    outline.bezierCurveTo(1, 0.66, 0.6, 1, 0, 1);
    outline.bezierCurveTo(-0.6, 1, -1, 0.66, -1, 0.06);
    outline.bezierCurveTo(-1, -0.54, -0.58, -1, 0, -1);
  }

  // Soft shadow on whoever sits behind. The offset is in device pixels.
  ctx.save();
  ctx.shadowColor = rgba(INK, 0.3);
  ctx.shadowBlur = r * dpr * 0.3;
  ctx.shadowOffsetY = r * dpr * 0.06;
  ctx.fillStyle = rgba(color);
  ctx.fill(outline);
  ctx.restore();

  drawTopping(ctx, topping, color);

  const shade = ctx.createRadialGradient(-0.34, -0.46, 0.1, 0, 0.02, 1.14);
  shade.addColorStop(0, rgba(mix(color, WHITE, 0.42)));
  shade.addColorStop(0.42, rgba(color));
  shade.addColorStop(0.82, rgba(mix(color, INK, 0.16)));
  shade.addColorStop(1, rgba(mix(color, INK, 0.36)));
  ctx.fillStyle = shade;
  ctx.fill(outline);

  ctx.save();
  ctx.clip(outline);
  if (coat === "belly") {
    const belly = ctx.createRadialGradient(0, 0.95, 0.1, 0, 0.95, 0.75);
    belly.addColorStop(0, rgba(mix(color, WHITE, 0.72)));
    belly.addColorStop(0.8, rgba(mix(color, WHITE, 0.55)));
    belly.addColorStop(1, rgba(mix(color, WHITE, 0.5), 0));
    ctx.fillStyle = belly;
    ctx.fillRect(-1, 0, 2, 1.2);
  } else if (coat === "spots") {
    ctx.fillStyle = rgba(mix(color, INK, 0.32), 0.45);
    for (let i = 0; i < 11; i += 1) {
      const angle = random() * TAU;
      const away = 0.66 + random() * 0.3;
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * away, Math.sin(angle) * away, 0.05 + random() * 0.09, 0, TAU);
      ctx.fill();
    }
  } else if (coat === "stripes") {
    ctx.strokeStyle = rgba(mix(color, INK, 0.34), 0.42);
    ctx.lineCap = "round";
    ctx.lineWidth = 0.1;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i += 1) {
        const y = -0.42 + i * 0.3;
        ctx.beginPath();
        ctx.moveTo(side * 1.05, y);
        ctx.quadraticCurveTo(side * 0.86, y + 0.08, side * (0.72 + (i % 2) * 0.06), y + 0.02);
        ctx.stroke();
      }
    }
  } else if (coat === "fluffy") {
    ctx.strokeStyle = rgba(mix(color, WHITE, 0.5), 0.5);
    ctx.lineCap = "round";
    ctx.lineWidth = 0.03;
    for (let i = 0; i < 46; i += 1) {
      const angle = random() * TAU;
      const away = 0.62 + random() * 0.32;
      const x = Math.cos(angle) * away;
      const y = Math.sin(angle) * away;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x * 1.04 + 0.03, y * 1.04 + 0.04, x * 1.1, y * 1.1 + 0.07);
      ctx.stroke();
    }
  }
  // Light from the upper left, along the edge.
  ctx.strokeStyle = rgba(mix(color, WHITE, 0.75), 0.55);
  ctx.lineWidth = 0.05;
  ctx.beginPath();
  ctx.arc(0.02, 0.03, 0.95, Math.PI * 1.06, Math.PI * 1.44);
  ctx.stroke();
  ctx.restore();
  return canvas;
}
