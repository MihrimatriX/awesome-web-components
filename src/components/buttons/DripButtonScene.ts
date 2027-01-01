import type { CanvasSetup } from "../core/CanvasHost";
import { clamp, rand, seededRandom, TAU } from "../core/utils";
import { createFluid, outlineArea, traceHighlights, traceOutline } from "./DripButtonFluid";

/** Written by the button's event handlers, read by the scene every step. */
export interface DripInput {
  /** Under the pointer, or just tapped. */
  hovered: boolean;
  /** Focused with the keyboard. */
  focused: boolean;
  /** Pointer position in the box, or null while there is none. */
  x: number | null;
  y: number;
  /** Splashes owed after a press. */
  burst: number;
  /** Set by the scene: redraws a canvas that is standing still. */
  refresh?: () => void;
}

export interface DripOptions {
  input: DripInput;
  button: () => HTMLElement | null;
  label: string;
  color: string;
  /** How readily it drips. */
  flow: number;
  pool: boolean;
  demo: boolean;
  /** Everything hangs still and nothing feeds it. */
  onSettled: () => void;
}

/** A strand hanging from the lower edge. Lengths are in button heights. */
interface Drip {
  /** Place along the edge, 0–1. */
  at: number;
  radius: number;
  rest: number;
  length: number;
  speed: number;
  /** Size of the bead forming at its tip, 0–1. */
  bead: number;
  phase: "hanging" | "filling" | "stretching";
  /** Steps until the next bead, and how far this one stretches before it lets go. */
  wait: number;
  limit: number;
}

interface Drop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

/** Steps that lead to a good still: some beads forming, some falling. */
const STILL_STEPS = 128;
const LIVE = "data-mxac-drip-button-live";

const smooth = (t: number) => t * t * (3 - 2 * t);

export const setupDrip: CanvasSetup<DripOptions> = ({
  ctx,
  width,
  height,
  dpr,
  host,
  options,
  loop,
}) => {
  /** `unit` is the height of a button with one line of text: the scale of everything that flows. */
  const body = { x: width / 2, y: height * 0.38, w: width * 0.4, h: 60, unit: 60 };
  let measured: string | null = null;
  let fluid = createFluid(width, height, 5);
  let drips: Drip[] = [];
  const drops: Drop[] = [];

  let wave = new Float32Array(2);
  let waveSpeed = new Float32Array(2);
  let poolLevel = height * 2;

  let tick = 0;
  let heat = 0;
  /** Springs: the bulge that follows the pointer and the squash of a press. */
  const bulge = { x: 0, y: 0, size: 0 };
  let squash = 0;
  let squashSpeed = 0;
  let wasActive = false;

  const layout = () => {
    const button = options().button();
    if (button) {
      body.w = button.offsetWidth;
      body.h = button.offsetHeight;
      body.unit = Math.min(body.h, Number.parseFloat(getComputedStyle(button).fontSize) * 2.92);
      body.x = button.offsetLeft + body.w / 2;
      body.y = button.offsetTop + body.h / 2;
    }
    // Fine enough that the smallest strand is two cells wide.
    fluid = createFluid(width, height, clamp(body.unit / 22, 2.5, 6));
    const columns = Math.ceil(width / fluid.cell) + 1;
    wave = new Float32Array(columns);
    waveSpeed = new Float32Array(columns);
    bulge.x = body.x;
    bulge.y = body.y;

    const random = seededRandom(3);
    const count = clamp(Math.round(body.w / (body.unit * 0.44)), 4, 10);
    drips = Array.from({ length: count }, (_, index) => {
      const long = index % 3 === 1;
      const rest = long ? 0.34 + random() * 0.2 : 0.06 + random() * 0.16;
      return {
        at: (index + 0.5 + (random() - 0.5) * 0.3) / count,
        radius: long ? 0.085 + random() * 0.03 : 0.06 + random() * 0.03,
        rest,
        length: rest * 0.6,
        speed: 0,
        bead: 0,
        phase: "hanging" as const,
        wait: 8 + random() * 150,
        limit: 0.6 + random() * 0.5,
      };
    });
  };

  const poolDepth = () => clamp(height * 0.13, 12, 90);

  const surfaceAt = (x: number) => {
    const place = clamp(x / fluid.cell, 0, wave.length - 1.001);
    const index = Math.floor(place);
    const ripple = wave[index]! + (wave[index + 1]! - wave[index]!) * (place - index);
    const swell = Math.sin(x / (body.unit * 0.9) + tick * 0.021) * body.unit * 0.018;
    return poolLevel + ripple + swell;
  };

  const hitPool = (x: number, push: number, radius: number) => {
    const from = Math.max(1, Math.floor((x - radius * 2) / fluid.cell));
    const to = Math.min(wave.length - 2, Math.ceil((x + radius * 2) / fluid.cell));
    for (let i = from; i <= to; i += 1) {
      const t = clamp(1 - Math.abs(i * fluid.cell - x) / (radius * 2), 0, 1);
      waveSpeed[i] = clamp(waveSpeed[i]! + push * smooth(t), -body.unit * 0.05, body.unit * 0.05);
    }
  };

  const splashUp = (x: number, y: number, count: number, force: number) => {
    for (let i = 0; i < count; i += 1) {
      const side = rand(-1, 1);
      drops.push({
        x: x + side * body.unit * 0.08,
        y: y - body.unit * 0.02,
        vx: side * body.unit * 0.028 * force,
        vy: -body.unit * rand(0.03, 0.062) * force,
        radius: body.unit * rand(0.022, 0.05),
      });
    }
  };

  /** Drops thrown off the button's edge; `towards` narrows them to one direction. */
  const splashOut = (count: number, force: number, towards: number | null) => {
    for (let i = 0; i < count; i += 1) {
      const angle = towards === null ? rand(0, TAU) : towards + rand(-0.9, 0.9);
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const speed = body.unit * rand(0.018, 0.058) * force;
      drops.push({
        x: body.x + Math.sign(cos) * Math.abs(cos) ** 0.45 * body.w * 0.48,
        y: body.y + Math.sign(sin) * Math.abs(sin) ** 0.6 * body.h * 0.44,
        vx: cos * speed * 1.15,
        vy: sin * speed - body.unit * 0.026 * force,
        radius: body.unit * (rand(0, 1) ** 2 * 0.085 + 0.022),
      });
    }
  };

  const stepDrip = (drip: Drip, flow: number, gravity: number) => {
    if (drip.phase === "hanging") {
      const target = drip.rest * (0.6 + heat * 0.55);
      drip.speed += (target - drip.length) * 0.03;
      drip.speed *= 0.88;
      drip.wait -= heat * flow;
      if (drip.wait <= 0) drip.phase = "filling";
    } else if (drip.phase === "filling") {
      drip.bead = Math.min(1, drip.bead + 0.024);
      drip.speed += (drip.rest * (1 + drip.bead * 0.45) + drip.bead * 0.06 - drip.length) * 0.02;
      drip.speed *= 0.86;
      if (drip.bead === 1) drip.phase = "stretching";
    } else {
      // Thick and slow at first, then it runs away.
      drip.speed = (drip.speed + gravity * 0.3) * 0.985;
      if (drip.length > drip.rest + drip.limit) {
        const radius = drip.radius * 1.55;
        drops.push({
          x: body.x + (drip.at - 0.5) * (body.w - body.unit * 0.7),
          y: body.y + body.h / 2 + body.unit * drip.length,
          vx: 0,
          vy: drip.speed * body.unit,
          radius: radius * body.unit,
        });
        drip.phase = "hanging";
        drip.bead = 0;
        // What is left of the strand snaps back up.
        drip.length -= drip.radius * 2.2;
        drip.speed = -0.035;
        drip.wait = rand(50, 210);
        drip.limit = rand(0.45, 1.1);
      }
    }
    drip.length = Math.max(0, drip.length + drip.speed);
  };

  const step = () => {
    const { input, label, flow, pool, demo, onSettled } = options();
    if (measured !== label) {
      measured = label;
      layout();
    }
    tick += 1;
    poolLevel = pool ? height - poolDepth() : height + body.unit * 2;

    const active = input.hovered || input.focused;
    const target = active ? 1.25 : demo ? 0.72 : 0;
    heat += (target - heat) * (target > heat ? 0.09 : 0.03);
    if (active && !wasActive) {
      squashSpeed -= 0.035;
      splashOut(Math.round(9 * flow), 0.85, null);
    }
    wasActive = active;
    if (input.burst > 0) {
      const away = input.x === null ? null : Math.atan2((input.y - body.y) * 2, input.x - body.x);
      splashOut(Math.round(input.burst * 0.65), 1.25, null);
      splashOut(Math.round(input.burst * 0.35), 1.35, away);
      input.burst = 0;
      squashSpeed += 0.075;
    }

    squashSpeed = (squashSpeed - squash * 0.09) * 0.87;
    squash += squashSpeed;

    const inside = active && input.x !== null && Math.abs(input.y - body.y) < body.h * 0.75 ? 1 : 0;
    const followX = inside ? (input.x ?? body.x) : body.x + Math.sin(tick * 0.016) * body.w * 0.4;
    const followY = inside ? input.y : body.y - body.h * 0.2 * Math.cos(tick * 0.011);
    bulge.size += (inside + (demo ? 0.35 : 0) - bulge.size) * 0.08;
    bulge.x += (clamp(followX, body.x - body.w * 0.44, body.x + body.w * 0.44) - bulge.x) * 0.11;
    bulge.y += (clamp(followY, body.y - body.h * 0.2, body.y + body.h * 0.2) - bulge.y) * 0.11;

    const gravity = 0.0036;
    let quiet = true;
    for (const drip of drips) {
      stepDrip(drip, flow, gravity);
      if (drip.phase !== "hanging" || Math.abs(drip.speed) > 0.0004) quiet = false;
    }

    for (let i = drops.length - 1; i >= 0; i -= 1) {
      const drop = drops[i]!;
      drop.vy += gravity * body.unit;
      drop.vx *= 0.99;
      drop.x += drop.vx;
      drop.y += drop.vy;
      const surface = surfaceAt(drop.x);
      if (drop.y - drop.radius < surface && drop.y < height + body.unit) continue;
      drops.splice(i, 1);
      if (drop.y > height + body.unit || drop.vy < 0) continue;
      hitPool(drop.x, drop.radius * 0.2, drop.radius + fluid.cell);
      if (drop.radius > body.unit * 0.07) {
        splashUp(drop.x, surface, Math.round(rand(2, 4.4)), clamp(body.unit / 90, 0.7, 1));
      }
    }

    let energy = 0;
    for (let i = 1; i < wave.length - 1; i += 1) {
      const pull = (wave[i - 1]! + wave[i + 1]! - 2 * wave[i]!) * 0.17 - wave[i]! * 0.009;
      waveSpeed[i] = (waveSpeed[i]! + pull) * 0.955;
    }
    for (let i = 1; i < wave.length - 1; i += 1) {
      wave[i]! += waveSpeed[i]!;
      energy = Math.max(energy, Math.abs(wave[i]!), Math.abs(waveSpeed[i]!) * 4);
    }

    const calm = quiet && drops.length === 0 && energy < 0.15 && Math.abs(squashSpeed) < 0.0005;
    if (target === 0 && heat < 0.004 && calm) onSettled();
  };

  const shapeBody = () => {
    const unit = body.unit;
    const halfWidth = (body.w / 2) * (1 + squash * 0.35);
    const halfHeight = (body.h / 2) * (1 - squash);
    const amount = unit * (0.012 + 0.03 * heat);
    fluid.addBox(
      body.x,
      body.y,
      halfWidth,
      halfHeight,
      Math.min(halfHeight, unit / 2) * 0.86,
      unit * 0.3,
      (x, y) => {
        const along = x / unit;
        const down = y / unit;
        return (
          amount *
          (Math.sin(along * 3.1 + tick * 0.031 + down * 2) +
            Math.sin(along * 5.3 - tick * 0.043 - down * 3) * 0.6)
        );
      },
    );

    // Lumps that wander round under the skin. At rest they sit too deep to show.
    for (let i = 0; i < 5; i += 1) {
      const angle = (i / 5) * TAU + tick * (0.0045 + i * 0.0006) * (i % 2 === 0 ? 1 : -1);
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const radius = unit * (0.2 + (i % 3) * 0.04);
      const sink = radius + unit * (0.13 - 0.16 * Math.min(1, heat));
      const x = body.x + Math.sign(cos) * Math.abs(cos) ** 0.4 * (halfWidth - sink);
      const y = body.y + Math.sign(sin) * Math.abs(sin) ** 0.5 * (halfHeight - sink);
      fluid.addStrand(x, y, radius, x, y, radius, unit * 0.16);
    }
    if (bulge.size > 0.02) {
      const radius = unit * (0.3 + 0.17 * bulge.size);
      fluid.addStrand(bulge.x, bulge.y, radius, bulge.x, bulge.y, radius, unit * 0.22);
    }
  };

  const shapeDrips = () => {
    const unit = body.unit;
    const edge = body.y + (body.h / 2) * (1 - squash);
    for (const drip of drips) {
      const x = body.x + (drip.at - 0.5) * (body.w - unit * 0.7);
      const tip = edge + drip.length * unit;
      const stretch = clamp((drip.length - drip.rest) / 0.9, 0, 1);
      const neck = drip.radius * unit * (1 - 0.62 * stretch);
      const top = drip.radius * unit * (1.5 - 0.5 * stretch);
      fluid.addStrand(x, edge - unit * 0.16, top, x, tip, neck, unit * 0.2);
      const bead = unit * drip.radius * (1.05 + 0.5 * smooth(drip.bead));
      fluid.addStrand(x, tip, bead, x, tip, bead, unit * 0.06);
    }
  };

  const paint = (css: string, fallback: string) => {
    ctx.fillStyle = "#888";
    ctx.fillStyle = fallback;
    ctx.fillStyle = css;
    return ctx.fillStyle;
  };

  const render = () => {
    const { color, pool } = options();
    const unit = body.unit;

    fluid.clear();
    shapeBody();
    shapeDrips();
    if (pool) fluid.addPool(surfaceAt, poolLevel - unit * 0.4, unit * 0.14);

    const small: Drop[] = [];
    const loose: Drop[] = [];
    for (const drop of drops) {
      const covered = fluid.covers(drop.x, drop.y);
      if (!covered) loose.push(drop);
      if (drop.radius < fluid.cell * 1.4) {
        if (!covered) small.push(drop);
        continue;
      }
      // Speed draws a tail out of the drop.
      const tail = clamp(Math.hypot(drop.vx, drop.vy) * 2.4, 0, drop.radius * 2.6);
      const speed = Math.hypot(drop.vx, drop.vy) || 1;
      fluid.addStrand(
        drop.x - (drop.vx / speed) * tail,
        drop.y - (drop.vy / speed) * tail,
        drop.radius * 0.35,
        drop.x,
        drop.y,
        drop.radius,
        unit * 0.1,
      );
    }

    // Pinholes between two strands look like dirt, so they fill up.
    const pinhole = (unit * 0.3) ** 2;
    const outlines = fluid.outlines().filter((outline) => {
      const area = outlineArea(outline);
      return area > 0 || area < -pinhole;
    });
    const shape = new Path2D();
    for (const outline of outlines) traceOutline(shape, outline);
    for (const drop of small) {
      shape.moveTo(drop.x + drop.radius, drop.y);
      shape.arc(drop.x, drop.y, drop.radius, 0, TAU);
    }

    const deep = paint(`oklch(from ${color} calc(l - 0.13) calc(c * 1.04) calc(h - 14))`, color);
    const base = paint(color, color);
    const light = paint(`oklch(from ${color} calc(l + 0.07) c calc(h + 8))`, color);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    ctx.save();
    ctx.translate(unit * 0.07, unit * 0.17);
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = deep;
    ctx.fill(shape);
    ctx.restore();

    const top = body.y - body.h / 2;
    const fill = ctx.createLinearGradient(0, top, 0, Math.max(height, top + body.h * 2));
    const button = body.h / (Math.max(height, top + body.h * 2) - top);
    fill.addColorStop(0, light);
    fill.addColorStop(button * 0.55, base);
    fill.addColorStop(Math.min(1, button * 1.5), base);
    fill.addColorStop(1, deep);
    ctx.fillStyle = fill;
    ctx.fill(shape);

    // Thick edges: dark along the undersides, then a line of light shining through.
    ctx.save();
    ctx.clip(shape);
    ctx.lineJoin = "round";
    const rim = unit * 0.1;
    ctx.strokeStyle = deep;
    ctx.lineWidth = rim * 2;
    ctx.globalAlpha = 0.34;
    ctx.translate(-rim * 0.3, -rim * 0.75);
    ctx.stroke(shape);
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = rim * 1.1;
    ctx.translate(rim * 0.15, rim * 0.4);
    ctx.stroke(shape);
    ctx.restore();

    const shine = new Path2D();
    for (const outline of outlines) {
      traceHighlights(shine, outline, unit * 0.115, unit * 0.075, unit * 0.5);
    }
    const dab = (x: number, y: number, radius: number, stretch: number) => {
      shine.moveTo(x, y);
      shine.ellipse(x, y, radius, radius * stretch, 0, 0, TAU);
    };
    for (const drop of loose) {
      dab(
        drop.x - drop.radius * 0.32,
        drop.y - drop.radius * 0.3,
        drop.radius * 0.2,
        drop.radius > fluid.cell * 1.4 ? 1.7 : 1,
      );
    }
    for (const drip of drips) {
      if (drip.length < 0.16) continue;
      const bead = unit * drip.radius * (1.05 + 0.5 * smooth(drip.bead));
      const x = body.x + (drip.at - 0.5) * (body.w - unit * 0.7);
      dab(x - bead * 0.38, body.y + body.h / 2 + unit * drip.length - bead * 0.25, bead * 0.2, 2);
    }
    ctx.fillStyle = "rgba(255, 255, 255, 0.82)";
    ctx.fill(shine);
  };

  options().input.refresh = () => {
    if (measured !== options().label) {
      measured = options().label;
      layout();
    }
    poolLevel = options().pool ? height - poolDepth() : height + body.unit * 2;
    render();
  };

  const stop = loop(step, {
    render,
    warmup: STILL_STEPS,
  });
  host.closest(".mxac-drip-button-stage")?.toggleAttribute(LIVE, true);
  return () => {
    stop();
    options().input.refresh = undefined;
  };
};
