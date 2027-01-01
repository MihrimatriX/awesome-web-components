import type { RefObject } from "react";
import type { CanvasSetup } from "../core/CanvasHost";
import { clamp, rand, TAU } from "../core/utils";

/**
 * The square stage the cup is drawn in, shared by CSS and canvas: its side as a share of the
 * box, how far it hangs below the box (share of its side) and how much of the free height of
 * a tall box goes under it.
 */
export const STAGE = { width: 1.06, height: 1.1, drop: 0.077, lift: 0.3 } as const;
/** Centre and radii of the tea surface, in the drawing's 400 x 400 units. */
export const SURFACE = { x: 188, y: 211, rx: 66, ry: 11 } as const;

export interface SteamOptions {
  steam: number;
  color: string;
  interactive: boolean;
  /** Receives a function that repaints the current frame, for prop changes while stopped. */
  repaint: RefObject<(() => void) | null>;
}

interface Puff {
  x: number;
  y: number;
  /** Extra speed from the pointer, which dies away. */
  pushX: number;
  pushY: number;
  age: number;
  life: number;
  strength: number;
  grow: number;
  /**
   * How readily the pointer carries it along. It differs between wisps and drifts slowly along
   * each one, so a push draws the steam out into ribbons instead of rolling it into a ball.
   */
  give: number;
  /** 0 leaves first, then 1; 2 stays. Spread-out puffs overlap so much that fewer will do. */
  rank: 0 | 1 | 2;
}

interface Stir {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
}

interface Wisp {
  offset: number;
  depth: number;
  sway: number;
  pulse: number;
  phase: number;
}

const SPRITE = 64;
const STIR_LIFE = 46;
/** Share of its life after which a puff of that rank has handed over to its neighbours. */
const RANK_LEAVES = [0.36, 0.62, 1] as const;
const HAND_OVER = 0.12;

function paintSprite(sprite: HTMLCanvasElement, color: string) {
  const ctx = sprite.getContext("2d");
  if (!ctx) return;
  const half = SPRITE / 2;
  ctx.globalCompositeOperation = "source-over";
  ctx.clearRect(0, 0, SPRITE, SPRITE);
  const fade = ctx.createRadialGradient(half, half, 0, half, half, half);
  // A bell curve: with a linear fade the overlapping discs stay visible.
  for (let i = 0; i <= 8; i += 1) {
    const t = i / 8;
    fade.addColorStop(t, `rgb(255 255 255 / ${((1 - t * t) ** 2.4).toFixed(3)})`);
  }
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, SPRITE, SPRITE);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, SPRITE, SPRITE);
}

/**
 * Steam as streaklines: every wisp keeps releasing small soft puffs from one spot on the tea,
 * and a swirling velocity field bends each line of puffs into a curling ribbon.
 */
export const setupSteam: CanvasSetup<SteamOptions> = ({
  ctx,
  host,
  width: w,
  height: h,
  density,
  options,
  pointer,
  loop,
}) => {
  const size = Math.min(w * STAGE.width, h * STAGE.height);
  const unit = size / 400;
  const left = (w - size) / 2;
  const free = h - size / STAGE.height;
  const top = h - size * (1 - STAGE.drop) - free * STAGE.lift;
  const mouthX = left + SURFACE.x * unit;
  const mouthY = top + SURFACE.y * unit;
  // The steam climbs to the top edge in the same time, however tall the box is.
  const rise = clamp(mouthY / (200 * unit), 0.75, 1.9);

  const sprite = document.createElement("canvas");
  sprite.width = SPRITE;
  sprite.height = SPRITE;
  let spriteColor = "";

  const wispCount = density > 0.6 ? 7 : 5;
  const wisps: Wisp[] = Array.from({ length: wispCount }, (_, index) => ({
    offset: ((index + 0.5) / wispCount) * 2 - 1,
    depth: index % 2 ? 0.45 : -0.35,
    sway: rand(0.006, 0.014),
    pulse: rand(0.011, 0.023),
    phase: rand(0, TAU),
  }));
  const puffs: Puff[] = [];
  const stirs: Stir[] = [];
  let time = Math.round(rand(0, 1000));

  const release = (wisp: Wisp, rank: Puff["rank"]) => {
    const pulse = 0.5 + 0.5 * Math.sin(time * wisp.pulse + wisp.phase);
    const strength = 0.12 + 0.88 * pulse * pulse;
    const wander = Math.sin(time * wisp.sway + wisp.phase * 3) * 0.24;
    puffs.push({
      x: mouthX + (wisp.offset * 0.78 + wander) * SURFACE.rx * unit,
      y: mouthY + wisp.depth * SURFACE.ry * unit,
      pushX: 0,
      pushY: 0,
      age: 0,
      life: rand(150, 215),
      strength,
      grow: rand(0.85, 1.3),
      give: 0.62 + 0.38 * Math.sin(time * 0.09 + wisp.phase * 5),
      rank,
    });
  };

  const step = () => {
    time += 1;
    const rank = time % 2 === 1 ? 0 : time % 4 === 2 ? 1 : 2;
    for (const wisp of wisps) release(wisp, rank);

    for (let i = stirs.length - 1; i >= 0; i -= 1) {
      const stir = stirs[i]!;
      stir.age += 1;
      stir.x += stir.vx * 0.4;
      stir.y += stir.vy * 0.4 - 0.5 * unit;
      if (stir.age > STIR_LIFE) stirs.splice(i, 1);
    }

    const reach = (34 * unit) ** 2;
    let kept = 0;
    for (const puff of puffs) {
      puff.age += 1;
      const gone = RANK_LEAVES[puff.rank] * puff.life;
      if (puff.age >= gone || puff.y < -60 * unit) continue;

      const x = (puff.x - mouthX) / unit;
      const y = (mouthY - puff.y) / unit;
      const t = time;
      // Curl of a few drifting waves: it swirls without bunching the puffs together. The
      // steam leaves the tea smoothly and only breaks up further above it.
      const loose = clamp(y / 95, 0.05, 1.25);
      const a = 0.031 * x + 0.027 * y - 0.021 * t;
      const b = -0.043 * x + 0.036 * y - 0.029 * t + 1.7;
      const c = 0.072 * x + 0.058 * y - 0.047 * t + 4.1;
      const d = -0.019 * x + 0.049 * y - 0.017 * t + 2.6;
      const ca = Math.cos(a) * 0.5;
      const cb = Math.cos(b) * 0.36;
      const cc = Math.cos(c) * 0.16 * loose;
      const cd = Math.cos(d) * 0.44;
      const swirlX = (ca * 0.66 + cb * 0.64 + cc * 0.63 + cd * 0.93) * loose;
      const swirlY = (ca * 0.75 - cb * 0.77 + cc * 0.78 - cd * 0.36) * loose;
      // Hot air is drawn together above the cup before it spreads.
      const gather = -x * 0.0046 * Math.max(0, 1 - y / 110);

      for (const stir of stirs) {
        const dx = puff.x - stir.x;
        const dy = puff.y - stir.y;
        const near = 1 / (1 + (dx * dx + dy * dy) / reach);
        const force = puff.give * near * near * 0.075 * (1 - stir.age / STIR_LIFE);
        // The sideways part turns the push into a pair of eddies.
        const spin = (dx * stir.vy - dy * stir.vx) / (34 * unit);
        puff.pushX += (stir.vx - dy * spin * 0.02) * force;
        puff.pushY += (stir.vy + dx * spin * 0.02) * force;
      }

      const lift = 0.62 + 0.55 * clamp(y / 70, 0, 1);
      puff.x += (swirlX + gather) * unit + puff.pushX;
      puff.y += (-lift * rise + swirlY * 0.8) * unit + puff.pushY;
      puff.pushX *= 0.955;
      puff.pushY *= 0.955;
      puffs[kept] = puff;
      kept += 1;
    }
    puffs.length = kept;
  };

  const render = () => {
    const { steam, color } = options();
    if (color !== spriteColor) {
      spriteColor = color;
      paintSprite(sprite, color);
    }
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, w, h);
    if (steam <= 0) return;
    for (const puff of puffs) {
      const t = puff.age / puff.life;
      const fade = Math.min(1, t * 7) * (1 - t) ** 1.25;
      // Pushed puffs fly apart; they grow with the gap, or the ribbon would turn into beads.
      const torn = Math.min(9 * unit, Math.hypot(puff.pushX, puff.pushY) * 2.2);
      const calm = (4.5 + 25 * puff.grow * t ** 1.15) * unit;
      const radius = calm + torn;
      const first = clamp((t - RANK_LEAVES[0]) / HAND_OVER + 1, 0, 1);
      const second = clamp((t - RANK_LEAVES[1]) / HAND_OVER + 1, 0, 1);
      const share =
        puff.rank === 0
          ? 1 - first
          : puff.rank === 1
            ? (1 + first) * (1 - second)
            : 1 + first + 2 * second;
      // Thinner as it spreads, so a wide puff holds as much vapour as the thin one it was.
      const thin = (1 - 0.62 * t) * (calm / radius);
      ctx.globalAlpha = Math.min(1, steam * 0.4 * share * puff.strength * fade * thin);
      ctx.drawImage(sprite, puff.x - radius, puff.y - radius, radius * 2, radius * 2);
    }
  };

  let lastX = 0;
  let lastY = 0;
  let lastTime = 0;
  const onMove = (event: PointerEvent) => {
    if (!options().interactive) return;
    const { x, y } = pointer(event);
    const elapsed = event.timeStamp - lastTime;
    if (elapsed < 12) return;
    if (elapsed < 160) {
      const limit = 7 * unit;
      const vx = clamp(((x - lastX) / elapsed) * 9, -limit, limit);
      const vy = clamp(((y - lastY) / elapsed) * 9, -limit, limit);
      if (Math.abs(vx) + Math.abs(vy) > 0.25 * unit) stirs.push({ x, y, vx, vy, age: 0 });
      if (stirs.length > 12) stirs.shift();
    }
    lastX = x;
    lastY = y;
    lastTime = event.timeStamp;
  };

  const events = new AbortController();
  host.addEventListener("pointermove", onMove, { signal: events.signal, passive: true });
  const { repaint } = options();
  repaint.current = render;
  const stop = loop(step, { render, warmup: 230 });

  return () => {
    stop();
    events.abort();
    repaint.current = null;
  };
};
