"use client";

import type { CanvasSetup } from "../core/CanvasHost";
import { clamp, rand, TAU, toNumber } from "../core/utils";
import {
  byBrightness,
  createPixels,
  FIELDS,
  packLit,
  packRaised,
  scatter,
  visibleCells,
} from "./PixelImageParticles";
import { framePicture, loadPicture, type Picture, samplePicture } from "./PixelImageSource";
import {
  type PictureStageOptions,
  type PictureStageProps,
  PixelImageStage,
  stageCss,
} from "./PixelImageStage";

export interface PixelImageProps extends PictureStageProps {
  /** Side of one pixel, for a medium box; small boxes use finer ones. @default 4 */
  pixelSize?: number;
  /** How far around the pointer pixels are pushed away, in pixels. @default 70 */
  pushRadius?: number;
}

interface PixelOptions {
  pixelSize: number;
  pushRadius: number;
}

/** Most pixels that fly at once, before the quality budget. */
const MAX_PIXELS = 22000;
/** An unreadable picture is drawn piece by piece, which costs far more per pixel. */
const MAX_UNREADABLE_PIXELS = 1700;
/** Largest drawing surface. Sharper squares are not worth copying more bytes every frame. */
const MAX_SURFACE = 1600000;
/** Steps the pixels spend as a cloud before the first of them flies home. */
const CLOUD_STEPS = 34;
/** By then every pixel is home, unless the pointer is in the way. */
const ARRIVED_STEPS = 260;

const setupPixelImage: CanvasSetup<PixelOptions & PictureStageOptions> = ({
  canvas,
  ctx,
  width,
  height,
  dpr: hostRatio,
  density,
  scale,
  options,
  pointer,
  loop,
}) => {
  // Everything below is in device pixels: pixels at rest then meet without seams.
  const dpr = Math.min(hostRatio, Math.max(1, Math.sqrt(MAX_SURFACE / (width * height))));
  if (dpr < hostRatio) {
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
  }
  const w = canvas.width;
  const h = canvas.height;
  const frame = ctx.createImageData(w, h);
  const screen = new Uint32Array(frame.data.buffer);

  let pixels = createPixels(0);
  /** Pixels away from home in the current frame; they are drawn over the ones at rest. */
  let lifted = new Uint32Array(0);
  let count = 0;
  let size = 4;
  /** Small copy of a picture that scripts may not read; its cells are drawn one by one. */
  let tiles: HTMLCanvasElement | null = null;
  let cols = 1;
  let rows = 1;
  /** Corner of the finished picture. */
  let gridX = 0;
  let gridY = 0;
  /** Cells of an unreadable picture whose pixel is home in the current frame. */
  let filled = new Uint8Array(0);

  let request = 0;
  let age = 0;
  let rest = 0;
  let asleep = true;
  /** 1 for the first picture, whose pixels start out as a cloud. */
  let lit = 1;
  let dirty = false;

  const origin = { x: w / 2, y: h / 2 };
  const touch = { x: 0, y: 0, vx: 0, vy: 0, inside: false, seen: false, quiet: 0 };

  const arrange = (picture: Picture, still: boolean) => {
    const { pixelSize, fit } = options();
    const first = count === 0;
    const box = framePicture(picture, w, h, Math.round(Math.min(w, h) * 0.07), fit);

    size = Math.max(1, Math.round(pixelSize * clamp(scale, 0.6, 1.4) * dpr));
    const limit = (picture.readable ? MAX_PIXELS : MAX_UNREADABLE_PIXELS) * density;
    while ((box.width / size) * (box.height / size) > limit) size += 1;
    cols = Math.max(1, Math.round(box.width / size));
    rows = Math.max(1, Math.round(box.height / size));
    gridX = Math.round((w - cols * size) / 2);
    gridY = Math.round((h - rows * size) / 2);
    const sample = samplePicture(picture, box, cols, rows);
    const { data } = sample;
    tiles = data ? null : sample.canvas;

    const cells = visibleCells(data, cols * rows);
    const total = cells.length;
    if (tiles) filled = new Uint8Array(total);
    // With fewer cells than pixels the extra ones share a cell and are dropped on arrival.
    const flying = still ? total : Math.max(total, count);
    const before = pixels;
    const beforeCount = count;
    if (flying > pixels.x.length || still) pixels = createPixels(flying);
    if (lifted.length < flying) lifted = new Uint32Array(flying);
    const p = pixels;
    if (!still) {
      for (let i = 0; i < flying; i += 1) {
        if (i < beforeCount) {
          if (before === p) continue;
          for (const field of FIELDS) p[field][i] = before[field][i]!;
          p.color[i] = before.color[i]!;
        } else if (!first) {
          const twin = i % beforeCount;
          for (const field of FIELDS) p[field][i] = before[field][twin]!;
          p.color[i] = before.color[twin]!;
        }
      }
    }

    // Each pixel goes to a place of about its own brightness: the old picture is really
    // rearranged into the new one, its colours only need a slight correction.
    const cellOrder = byBrightness(total, (n) => {
      const i = cells[n]! * 4;
      return data ? data[i]! * 0.3 + data[i + 1]! * 0.59 + data[i + 2]! * 0.11 : 0;
    });
    const pixelOrder =
      first || still
        ? null
        : byBrightness(flying, (i) => p.red[i]! * 0.3 + p.green[i]! * 0.59 + p.blue[i]! * 0.11);

    const reach = Math.hypot(w, h) / 2;
    for (let n = 0; n < flying; n += 1) {
      const i = pixelOrder ? pixelOrder[n]! : n;
      const cell =
        cells[
          pixelOrder
            ? cellOrder[flying === total ? n : Math.floor((n * total) / flying)]!
            : n % total
        ]!;
      const homeX = gridX + (cell % cols) * size;
      const homeY = gridY + Math.floor(cell / cols) * size;
      p.cell[i] = cell;
      p.homeX[i] = homeX;
      p.homeY[i] = homeY;
      // A little grain keeps single pixels visible in flat areas.
      const grain = rand(0.955, 1.045);
      const r = Math.min(255, (data ? data[cell * 4]! : 150) * grain);
      const g = Math.min(255, (data ? data[cell * 4 + 1]! : 150) * grain);
      const b = Math.min(255, (data ? data[cell * 4 + 2]! : 150) * grain);
      p.toRed[i] = r;
      p.toGreen[i] = g;
      p.toBlue[i] = b;

      const angle = Math.random() * TAU;
      const spread = Math.abs(scatter()) ** 0.8;
      p.cloudX[i] = Math.cos(angle) * spread * Math.min(w * 0.42, h * 0.95);
      p.cloudY[i] = Math.sin(angle) * spread * Math.min(h * 0.46, w * 0.7);
      p.depth[i] = rand(0.45, 1.5);
      const fromCentre = Math.hypot(homeX - w / 2, homeY - h / 2) / reach;
      p.delay[i] = CLOUD_STEPS + fromCentre * 42 + Math.random() * 34;

      if (first || still) {
        p.red[i] = r;
        p.green[i] = g;
        p.blue[i] = b;
        p.color[i] = packLit(r, g, b, still ? 0 : 1);
        p.x[i] = still ? homeX : w / 2 + p.cloudX[i]!;
        p.y[i] = still ? homeY : h / 2 + p.cloudY[i]!;
      } else {
        const dx = p.x[i]! - origin.x;
        const dy = p.y[i]! - origin.y;
        const d = Math.hypot(dx, dy) + 1;
        const force = (rand(4, 17) + 16 / (1 + d / (60 * dpr))) * dpr * clamp(scale, 0.6, 1.3);
        const turn = rand(-0.5, 0.5);
        p.vx[i] = p.vx[i]! + (dx / d + (dy / d) * turn) * force;
        p.vy[i] = p.vy[i]! + (dy / d - (dx / d) * turn) * force;
      }
    }
    count = flying;
    lit = first ? 1 : 0;
    age = 0;
    rest = 0;
    asleep = still;
    dirty = true;
    if (still) {
      if (flying > total) count = total;
      draw();
    }
  };

  const show = (index: number) => {
    const { images, fallbacks } = options();
    const item = images[index];
    if (!item) return;
    request += 1;
    const current = request;
    loadPicture(item.src, fallbacks[index % fallbacks.length]!.src).then(
      (picture) => {
        if (current === request) arrange(picture, !options().moving);
      },
      () => undefined,
    );
  };

  /** Pushes pixels near a point away, harder when it moves fast. */
  const push = (px: number, py: number, dragX: number, dragY: number, strength: number) => {
    const radius = options().pushRadius * clamp(scale, 0.45, 1.4) * dpr;
    if (radius <= 0) return;
    const p = pixels;
    const limit = radius * radius;
    const half = size / 2;
    for (let i = 0; i < count; i += 1) {
      const dx = p.x[i]! + half - px;
      const dy = p.y[i]! + half - py;
      const d2 = dx * dx + dy * dy;
      if (d2 >= limit) continue;
      const d = Math.sqrt(d2) + 0.01;
      const near = 1 - d / radius;
      const force = near * strength * p.depth[i]! * dpr;
      p.vx[i] = p.vx[i]! + (dx / d) * force + dragX * near * 0.12;
      p.vy[i] = p.vy[i]! + (dy / d) * force + dragY * near * 0.12;
    }
  };

  /** Moves colours on for half of the pixels per step: nobody sees the difference. */
  const recolour = (glide: number) => {
    const { red, green, blue, toRed, toGreen, toBlue, color, delay } = pixels;
    for (let i = age & 1; i < count; i += 2) {
      const since = age - delay[i]!;
      if (since > 90) continue;
      const ease = since < 0 ? 0.024 : since > 86 ? 1 : 0.135;
      const r = red[i]! + (toRed[i]! - red[i]!) * ease;
      const g = green[i]! + (toGreen[i]! - green[i]!) * ease;
      const b = blue[i]! + (toBlue[i]! - blue[i]!) * ease;
      red[i] = r;
      green[i] = g;
      blue[i] = b;
      color[i] = packLit(r, g, b, since < 0 ? glide : since < 55 ? 1 - since / 55 : 0);
    }
  };

  const step = () => {
    if (count === 0) return;
    const settings = options();

    if (touch.inside && settings.interactive) {
      if (Math.abs(touch.vx) + Math.abs(touch.vy) > 0.1) asleep = false;
      // A pointer that rests lets the picture close again under it.
      touch.quiet += 1;
      const grip = clamp((130 - touch.quiet) / 50, 0, 1);
      if (!asleep && grip > 0) push(touch.x, touch.y, touch.vx, touch.vy, 3.4 * grip);
      touch.vx *= 0.8;
      touch.vy *= 0.8;
    }

    age += 1;
    if (age > ARRIVED_STEPS - 60) {
      rest += 1;
      // Until a real pointer shows up, an unseen one strolls through the picture.
      const stroll = (rest % 460) - 50;
      if (!touch.seen && settings.interactive && stroll >= 0 && stroll < 230) {
        const along = stroll / 230;
        const ghostX = w * (-0.08 + along * 1.16);
        const ghostY = h * (0.5 + Math.sin(along * TAU * 1.25 + rest * 0.001) * 0.27);
        push(ghostX, ghostY, w * 0.004, 0, 3.4);
        asleep = false;
      }
      if (settings.restSteps > 0 && rest > settings.restSteps && !touch.inside) {
        rest = 0;
        origin.x = w * rand(0.25, 0.75);
        origin.y = h * rand(0.3, 0.7);
        settings.next();
      }
    }
    if (asleep) return;
    dirty = true;

    const turnBy = age * 0.012;
    const cos = Math.cos(turnBy);
    const sin = Math.sin(turnBy);
    const { x, y, vx, vy, homeX, homeY, cloudX, cloudY, delay } = pixels;
    const glide = Math.min(1, lit + age / 30);
    let energy = 0;
    for (let i = 0; i < count; i += 1) {
      const since = age - delay[i]!;
      let sx = vx[i]!;
      let sy = vy[i]!;
      if (since < 0) {
        const tx = w / 2 + cloudX[i]! * cos - cloudY[i]! * sin;
        const ty = h / 2 + cloudY[i]! * cos + cloudX[i]! * sin * 0.45;
        sx = (sx + (tx - x[i]!) * 0.006) * 0.9;
        sy = (sy + (ty - y[i]!) * 0.006) * 0.9;
      } else {
        const dx = homeX[i]! - x[i]!;
        const dy = homeY[i]! - y[i]!;
        const left = Math.abs(dx) + Math.abs(dy) + Math.abs(sx) + Math.abs(sy);
        if (left > energy) energy = left;
        // Close enough to rest on the right pixel of the screen.
        if (left < 0.05) continue;
        const pull = since < 40 ? since * 0.00085 : 0.034;
        // The sideways part bends the way home into an arc.
        sx = (sx + dx * pull - dy * pull * 0.3) * 0.83;
        sy = (sy + dy * pull + dx * pull * 0.3) * 0.83;
      }
      vx[i] = sx;
      vy[i] = sy;
      x[i] = x[i]! + sx;
      y[i] = y[i]! + sy;
    }
    if (age <= ARRIVED_STEPS) recolour(glide);

    if (age > ARRIVED_STEPS && energy < 0.6) {
      asleep = true;
      for (let i = 0; i < count; i += 1) {
        x[i] = homeX[i]!;
        y[i] = homeY[i]!;
        vx[i] = 0;
        vy[i] = 0;
      }
    }
  };

  const draw = () => {
    if (!dirty) return;
    dirty = false;
    const { x, y, homeX, homeY, depth, cell, color, red, green, blue } = pixels;
    const far = 1 / (36 * dpr);
    if (tiles) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, w, h);
    } else {
      screen.fill(0);
    }

    const square = (i: number, left: number, top: number, side: number, ink: number) => {
      if (left >= w || top >= h || left + side <= 0 || top + side <= 0) return;

      if (tiles) {
        const at = cell[i]!;
        ctx.drawImage(tiles, at % cols, Math.floor(at / cols), 1, 1, left, top, side, side);
        return;
      }
      const x0 = Math.max(0, left);
      const x1 = Math.min(w, left + side);
      const end = Math.min(h, top + side) * w;
      for (let row = Math.max(0, top) * w; row < end; row += w) {
        for (let at = row + x0; at < row + x1; at += 1) screen[at] = ink;
      }
    };

    let loose = 0;
    if (tiles) filled.fill(0);
    for (let i = 0; i < count; i += 1) {
      // Nearly home counts as home: rounding would leave hairline cracks between the squares.
      if (Math.abs(x[i]! - homeX[i]!) < 1 && Math.abs(y[i]! - homeY[i]!) < 1) {
        if (tiles) filled[cell[i]!] = 1;
        else square(i, homeX[i]!, homeY[i]!, size, color[i]!);
      } else {
        lifted[loose] = i;
        loose += 1;
      }
    }
    if (tiles && loose < count) {
      // One copy of the whole picture with holes in it is far cheaper than many small copies.
      ctx.drawImage(tiles, 0, 0, cols, rows, gridX, gridY, cols * size, rows * size);
      for (let at = 0; at < filled.length; at += 1) {
        if (filled[at]) continue;
        ctx.clearRect(gridX + (at % cols) * size, gridY + Math.floor(at / cols) * size, size, size);
      }
    }
    // Pixels pushed out of a finished picture catch some light, which lifts them off it.
    const glow = clamp((age - ARRIVED_STEPS + 60) / 30, 0, 1);
    for (let n = 0; n < loose; n += 1) {
      const i = lifted[n]!;
      const px = x[i]!;
      const py = y[i]!;
      // Far from home a pixel takes the size of its depth; at home all are equal.
      const away = Math.min(1, (Math.abs(px - homeX[i]!) + Math.abs(py - homeY[i]!)) * far);
      const side = Math.max(1, Math.round(size * (1 + (depth[i]! - 1) * away)));
      const ink =
        glow > 0 && !tiles ? packRaised(red[i]!, green[i]!, blue[i]!, glow * away) : color[i]!;
      square(i, Math.round(px + (size - side) / 2), Math.round(py + (size - side) / 2), side, ink);
    }
    if (!tiles) ctx.putImageData(frame, 0, 0);
  };

  const { stage, scene, index } = options();
  const events = new AbortController();
  const listen = (type: "pointermove" | "pointerdown", handler: (event: PointerEvent) => void) =>
    stage.current?.addEventListener(type, handler, { signal: events.signal });
  const follow = (event: PointerEvent) => {
    const at = pointer(event);
    const x = at.x * dpr;
    const y = at.y * dpr;
    if (touch.inside) {
      touch.vx += x - touch.x;
      touch.vy += y - touch.y;
    } else {
      touch.vx = 1;
    }
    touch.x = x;
    touch.y = y;
    touch.quiet = 0;
    touch.inside = true;
    touch.seen = true;
  };
  listen("pointermove", follow);
  listen("pointerdown", (event) => {
    follow(event);
    origin.x = touch.x;
    origin.y = touch.y;
  });
  for (const type of ["pointerleave", "pointercancel"] as const) {
    stage.current?.addEventListener(
      type,
      () => {
        touch.inside = false;
      },
      { signal: events.signal },
    );
  }
  stage.current?.addEventListener(
    "click",
    (event) => {
      // Zero clicks: it came from the keyboard, so there is no place to start from.
      if (event.detail !== 0) return;
      origin.x = w / 2;
      origin.y = h / 2;
    },
    { signal: events.signal },
  );

  const handle = { show };
  scene.current = handle;
  show(index);
  const stop = loop(step, { render: draw, warmup: 0 });

  return () => {
    stop();
    request = -1;
    events.abort();
    if (scene.current === handle) scene.current = null;
  };
};

const styles = { id: "pixel-image", css: stageCss("pixel-image") };

/** Thousands of coloured pixels that fly together into a picture and scatter on a click. */
export function PixelImage({
  pixelSize = 4,
  pushRadius = 70,
  interval = 6,
  background = "#0b0d14",
  ...rest
}: PixelImageProps) {
  const size = toNumber(pixelSize, 4, 1, 40);
  return (
    <PixelImageStage
      {...rest}
      name="pixel-image"
      styles={styles}
      setup={setupPixelImage}
      options={{ pixelSize: size, pushRadius: toNumber(pushRadius, 70, 0, 400) }}
      resetKey={String(size)}
      interval={interval}
      background={background}
      defaultHeight={420}
      label="Picture made of flying pixels"
    />
  );
}
