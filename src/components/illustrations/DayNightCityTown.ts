import { clamp, seededRandom, TAU } from "../core/utils";
import { HOUSES, housePainter, houseWidth, INK, TRIM } from "./DayNightCityHouses";
import { mix, type Rgb, rgba, surface } from "./DayNightCitySky";

/** A pane that can be lit. Measured in pixels of the scene. */
export interface Pane {
  x: number;
  y: number;
  width: number;
  height: number;
  /** When its light goes on and off, counted from noon: 0.5 is midnight. */
  from: number;
  to: number;
  shop: boolean;
}

export interface Town {
  /** Top edge of the pictures below. */
  top: number;
  day: HTMLCanvasElement;
  gold: HTMLCanvasElement;
  night: HTMLCanvasElement;
  /** All panes with the lights on. */
  lit: HTMLCanvasElement;
  panes: Pane[];
  lamps: Array<{ x: number; y: number }>;
  chimneys: Array<{ x: number; y: number }>;
}

/** Tallest thing above the pavement, in units. */
const TALLEST = 62;
/** Pavement and road together, in units. */
export const STREET = 14;

/**
 * Paints the street once by day and derives the evening and the night from it. Everything is
 * drawn in units of `u` pixels, with 0 at pavement height and up being negative.
 */
export function buildTown(w: number, h: number, u: number, dpr: number, walls: Rgb[]): Town {
  const base = h - STREET * u;
  const top = Math.max(0, Math.floor(base - TALLEST * u));
  const size = [w * dpr, (h - top) * dpr] as const;
  const day = surface(...size);
  const lit = surface(...size);
  /** Trees, lamps and flowers: whatever stands in front of a lit window. */
  const front = surface(...size);
  const panes: Pane[] = [];
  const lamps: Town["lamps"] = [];
  const chimneys: Town["chimneys"] = [];
  const random = seededRandom(41);

  const walling = day.ctx;
  const planting = front.ctx;
  const glow = lit.ctx;
  if (!walling || !planting || !glow) {
    const blank = day.canvas;
    return { top, day: blank, gold: blank, night: blank, lit: blank, panes, lamps, chimneys };
  }
  for (const layer of [walling, planting, glow])
    layer.setTransform(u * dpr, 0, 0, u * dpr, 0, (base - top) * dpr);

  /** Where `box` and `shape` paint at the moment. */
  let ctx = walling;
  const inFront = (draw: (target: CanvasRenderingContext2D) => void) => {
    ctx = planting;
    draw(planting);
    ctx = walling;
  };

  const box = (color: string, x: number, y: number, width: number, height: number, r = 0) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, r);
    ctx.fill();
  };
  const shape = (color: string, draw: () => void) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    draw();
    ctx.fill();
  };

  /** A window, or the big pane of a shop. Arched ones get a round head. */
  const pane = (
    x: number,
    y: number,
    width: number,
    height: number,
    arched: boolean,
    shop = false,
  ) => {
    const outline = (target: CanvasRenderingContext2D, grow: number) => {
      target.beginPath();
      const radius = arched ? width / 2 + grow : 0.15;
      target.roundRect(x - grow, y - grow, width + grow * 2, height + grow * 2, [
        radius,
        radius,
        0.1,
        0.1,
      ]);
    };
    const wood = rgba(mix(TRIM, INK, 0.06));
    const bars = (target: CanvasRenderingContext2D, color: string) => {
      target.fillStyle = color;
      const upright = shop ? [0.33, 0.66] : [0.5];
      for (const at of upright) target.fillRect(x + width * at - 0.13, y, 0.26, height);
      target.fillRect(x, y + height * (shop ? 0.24 : 0.4) - 0.11, width, 0.22);
    };
    ctx.fillStyle = wood;
    outline(ctx, 0.38);
    ctx.fill();
    const glass = ctx.createLinearGradient(x, y, x + width, y + height);
    glass.addColorStop(0, "#a9d2e2");
    glass.addColorStop(0.45, "#6b9db8");
    glass.addColorStop(0.46, "#8fbccf");
    glass.addColorStop(0.62, "#7fafc6");
    glass.addColorStop(0.63, "#55879f");
    glass.addColorStop(1, "#46748e");
    ctx.fillStyle = glass;
    outline(ctx, 0);
    ctx.fill();
    bars(ctx, wood);

    glow.save();
    outline(glow, 0);
    glow.clip();
    const warmth = random();
    const lamp = glow.createRadialGradient(
      x + width / 2,
      y + height * 0.3,
      0,
      x + width / 2,
      y + height * 0.4,
      Math.max(width, height) * 0.85,
    );
    lamp.addColorStop(0, "#fff6cf");
    lamp.addColorStop(0.5, rgba(mix([255, 214, 120], [255, 190, 96], warmth)));
    lamp.addColorStop(1, rgba(mix([246, 160, 74], [232, 122, 70], warmth)));
    glow.fillStyle = lamp;
    glow.fillRect(x - 1, y - 1, width + 2, height + 2);
    const guest = random();
    glow.fillStyle = "rgba(92,38,48,.82)";
    if (shop) {
      // Shelves with goods.
      for (let i = 0; i < 9; i += 1) {
        const tall = 0.5 + random() * 1.1;
        glow.fillRect(
          x + 0.4 + (i * (width - 0.8)) / 9,
          y + height - tall,
          (width / 9) * 0.6,
          tall,
        );
      }
    } else if (guest < 0.34) {
      // Curtains drawn to the sides.
      glow.fillStyle = "rgba(214,92,62,.5)";
      for (const side of [-1, 1]) {
        const edge = side < 0 ? x : x + width;
        glow.beginPath();
        glow.moveTo(edge, y);
        glow.lineTo(edge - side * width * 0.46, y);
        glow.quadraticCurveTo(
          edge - side * width * 0.36,
          y + height * 0.5,
          edge - side * width * 0.14,
          y + height,
        );
        glow.lineTo(edge, y + height);
        glow.fill();
      }
    } else if (guest < 0.5) {
      // Somebody at the window.
      const px = x + width * (0.35 + random() * 0.3);
      glow.beginPath();
      glow.arc(px, y + height * 0.52, width * 0.15, 0, TAU);
      glow.ellipse(px, y + height * 1.02, width * 0.27, height * 0.34, 0, 0, TAU);
      glow.fill();
    } else if (guest < 0.64) {
      // A cat on the sill.
      const px = x + width * 0.62;
      const floor = y + height;
      glow.beginPath();
      glow.ellipse(px, floor - 0.5, 0.52, 0.72, 0, 0, TAU);
      glow.arc(px - 0.24, floor - 1.38, 0.4, 0, TAU);
      glow.fill();
      glow.beginPath();
      glow.moveTo(px - 0.62, floor - 1.5);
      glow.lineTo(px - 0.56, floor - 2.1);
      glow.lineTo(px - 0.26, floor - 1.72);
      glow.lineTo(px + 0.06, floor - 2.1);
      glow.lineTo(px + 0.14, floor - 1.5);
      glow.fill();
    } else if (guest < 0.78) {
      // A plant.
      const px = x + width * 0.3;
      glow.fillRect(px - 0.4, y + height - 0.8, 0.8, 0.8);
      for (const lean of [-0.6, 0, 0.6]) {
        glow.beginPath();
        glow.ellipse(px + lean * 0.7, y + height - 1.5, 0.26, 0.85, lean, 0, TAU);
        glow.fill();
      }
    }
    bars(glow, "rgba(122,62,42,.9)");
    glow.restore();

    // Most go on at dusk; a few never do, some burn all night, some return before sunrise.
    const habit = random();
    const from = 0.19 + random() * 0.115;
    let to = 0.36 + random() * 0.22;
    if (shop) to = 0.42 + random() * 0.06;
    else if (habit > 0.84) to = 0.72 + random() * 0.05;
    const late = !shop && habit < 0.2;
    panes.push({
      x: x * u,
      y: base + y * u,
      width: width * u,
      height: height * u,
      from: late ? 0.68 + random() * 0.05 : shop ? 0.17 + random() * 0.03 : from,
      to: late ? 0.765 + random() * 0.02 : to,
      shop,
    });
  };

  const drawTree = (x: number, tall: number) => {
    box("#7a5140", x - 0.45, -tall * 0.55, 0.9, tall * 0.55 + 0.6, 0.2);
    const greens = ["#4f8f5a", "#66a763", "#86c071"];
    greens.forEach((color, layer) => {
      shape(color, () => {
        for (let i = 0; i < 7; i += 1) {
          const angle = (i / 7) * TAU + layer;
          const away = tall * (0.2 - layer * 0.045);
          const cx = x - layer * tall * 0.05 + Math.cos(angle) * away;
          const cy = -tall * 0.78 - layer * tall * 0.06 + Math.sin(angle) * away * 1.15;
          const r = tall * (0.17 - layer * 0.035);
          ctx.moveTo(cx + r, cy);
          ctx.arc(cx, cy, r, 0, TAU);
        }
        ctx.arc(x - layer * 0.3, -tall * 0.8, tall * (0.2 - layer * 0.05), 0, TAU);
      });
    });
    box("#5d4a52", x - 1.5, 0.4, 3, 0.6, 0.2);
  };

  const drawLamp = (x: number) => {
    box("#3b3a55", x - 0.25, -15, 0.5, 16, 0.2);
    box("#3b3a55", x - 0.7, -0.6, 1.4, 1.8, 0.2);
    box("#3b3a55", x - 0.9, -15.4, 1.8, 0.5, 0.2);
    shape("#e9e4d2", () => ctx.roundRect(x - 0.85, -18.1, 1.7, 2.7, 0.3));
    shape("#3b3a55", () => {
      ctx.moveTo(x - 1.4, -17.9);
      ctx.lineTo(x, -19.5);
      ctx.lineTo(x + 1.4, -17.9);
    });
    lamps.push({ x: x * u, y: base - 16.7 * u });
  };

  const width = w / u;
  let pitch = 0;
  for (let i = 0; i < HOUSES; i += 1) pitch += houseWidth(i);
  let index = 0;
  let x = width / 2 - pitch / 2;
  while (x > 0) {
    index -= 1;
    x -= houseWidth(index);
  }
  const drawHouse = housePainter(
    {
      ctx: walling,
      random,
      box,
      shape,
      inFront,
      pane,
      chimney: (cx, cy) => chimneys.push({ x: cx * u, y: base + cy * u }),
    },
    walls,
  );
  const joints: number[] = [];
  while (x < width) {
    drawHouse(index, x);
    x += houseWidth(index);
    joints.push(x - 0.15);
    index += 1;
  }

  // Pavement, kerb and road.
  box("#d8cdc2", -1, 0, width + 2, 3.4);
  ctx.fillStyle = rgba(INK, 0.12);
  for (let slab = 2; slab < width; slab += 4.5) ctx.fillRect(slab, 0.2, 0.16, 2.8);
  ctx.fillRect(-1, 0, width + 2, 0.45);
  box("#a89c98", -1, 3, width + 2, 0.9);
  const road = ctx.createLinearGradient(0, 3.9, 0, STREET);
  road.addColorStop(0, "#565a72");
  road.addColorStop(1, "#6b6f88");
  ctx.fillStyle = road;
  ctx.fillRect(-1, 3.9, width + 2, STREET);
  ctx.fillStyle = "#f3e6c8";
  for (let dash = 1; dash < width; dash += 9) ctx.fillRect(dash, 8.6, 4.6, 0.42);

  inFront(() => {
    joints.forEach((joint, i) => {
      if (i % 2 === 0) drawTree(joint, 12 + random() * 3.5);
      else drawLamp(joint);
    });
  });
  walling.setTransform(1, 0, 0, 1, 0, 0);
  walling.drawImage(front.canvas, 0, 0);
  glow.setTransform(1, 0, 0, 1, 0, 0);
  glow.globalCompositeOperation = "destination-out";
  glow.drawImage(front.canvas, 0, 0);

  const tinted = (paint: (target: CanvasRenderingContext2D) => void) => {
    const copy = surface(...size);
    const target = copy.ctx;
    if (!target) return copy.canvas;
    target.drawImage(day.canvas, 0, 0);
    target.globalCompositeOperation = "multiply";
    paint(target);
    // Multiplying also filled the sky, so cut the town out again.
    target.globalCompositeOperation = "destination-in";
    target.drawImage(day.canvas, 0, 0);
    return copy.canvas;
  };
  const [full, deep] = size;
  const gold = tinted((target) => {
    const evening = target.createLinearGradient(0, 0, 0, deep);
    evening.addColorStop(0, "#ffb98c");
    evening.addColorStop(1, "#d98a95");
    target.fillStyle = evening;
    target.fillRect(0, 0, full, deep);
  });
  const night = tinted((target) => {
    const moonlight = target.createLinearGradient(0, 0, 0, deep);
    moonlight.addColorStop(0, "#5a62a8");
    moonlight.addColorStop(1, "#33386f");
    target.fillStyle = moonlight;
    target.fillRect(0, 0, full, deep);
  });

  return { top, day: day.canvas, gold, night, lit: lit.canvas, panes, lamps, chimneys };
}

/** Roof lines of the parts of town further away, as one path across the whole width. */
export function drawSkyline(
  w: number,
  base: number,
  u: number,
  seed: number,
  tall: number,
): Path2D {
  const random = seededRandom(seed);
  const path = new Path2D();
  path.moveTo(-u, base + u * 2);
  let x = -u * 2;
  while (x < w + u * 2) {
    const width = u * (6 + random() * 9);
    const y = base - u * tall * (0.55 + random() * 0.45);
    const roof = random();
    path.lineTo(x, y);
    if (roof < 0.3) path.lineTo(x + width / 2, y - u * (2 + random() * 3));
    else if (roof < 0.5) {
      const mast = x + width * 0.6;
      path.lineTo(mast, y);
      path.lineTo(mast, y - u * 5);
      path.lineTo(mast + u * 0.35, y - u * 5);
      path.lineTo(mast + u * 0.35, y);
    }
    path.lineTo(x + width, y);
    x += width;
  }
  path.lineTo(w + u * 2, base + u * 2);
  path.closePath();
  return path;
}

/** How brightly a pane burns, 0–1, at a time counted from noon. */
export const paneLight = (pane: Pane, sinceNoon: number): number =>
  clamp((sinceNoon - pane.from) / 0.004, 0, 1) * clamp((pane.to - sinceNoon) / 0.004, 0, 1);
