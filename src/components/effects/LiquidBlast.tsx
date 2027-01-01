"use client";

import { type CSSProperties, type RefObject, useEffect, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { rand, seededRandom, TAU, toInt, toNumber } from "../core/utils";
import { gooFilter, spreadAnchors } from "./LiquidBlastParts";

export interface LiquidBlastProps extends CanvasEffectProps, InteractiveProps {
  /** Gradient colours that run through the liquid. @default ["#ff7a5c", "#ff3f8e", "#3fb6ff"] */
  colors?: readonly string[];
  /** Background behind the liquid, any CSS colour or gradient. @default "#1d2735" */
  background?: string;
  /** Number of blobs. @default 6 */
  blobs?: number;
  /** How far a blast throws the droplets. @default 1 */
  power?: number;
  /** Seconds between blasts that happen on their own; `0` turns them off. @default 2.4 */
  autoBlast?: number;
}

interface LiquidOptions {
  blobs: number;
  colors: readonly string[];
  power: number;
  autoBlast: number;
  interactive: boolean;
  /** Filled in by the scene: draws the current frame again. */
  redraw: RefObject<(() => void) | null>;
}

interface Drop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  /** Place inside the blob: angle, distance in blob radii and turning speed. */
  angle: number;
  orbit: number;
  turn: number;
  /** Strength of the pull back into the blob; a blast sets it to 0 and it recovers. */
  pull: number;
  free: number;
}

interface Blob {
  anchorX: number;
  anchorY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  core: number;
  phase: number;
  /** Counts up while the blob swells before it bursts; 0 when calm. */
  charge: number;
  drops: Drop[];
  /** Extra droplets from a blast next to the blob. They disappear into it. */
  guests: Drop[];
}

const DEFAULT_COLORS = ["#ff7a5c", "#ff3f8e", "#3fb6ff"];
const CHARGE_STEPS = 42;
const MAX_GUESTS = 26;

const styles = `
.mxac-root .mxac-effect.mxac-liquid-blast {
  background:
    radial-gradient(90% 120% at 18% 0%, rgba(255, 255, 255, .1), transparent 60%),
    radial-gradient(80% 110% at 90% 110%, rgba(0, 0, 0, .24), transparent 70%),
    var(--mxac-liquid-blast-background);
}
/* The rim light looks past the edge, so the liquid is drawn a little beyond the box. */
.mxac-root .mxac-effect.mxac-liquid-blast canvas {
  inset: calc(-1 * var(--mxac-liquid-blast-bleed, 0px));
  width: calc(100% + 2 * var(--mxac-liquid-blast-bleed, 0px));
  height: calc(100% + 2 * var(--mxac-liquid-blast-bleed, 0px));
}
.mxac-root .mxac-liquid-blast svg {
  position: absolute;
  width: 0;
  height: 0;
}
`;

const setupLiquid: CanvasSetup<LiquidOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  dpr,
  host,
  options,
  still,
}) => {
  const count = options().blobs;
  const unit = Math.min(Math.sqrt((w * h) / count) * 0.25, Math.min(w, h) * 0.26);
  const blur = Math.max(1.8, unit * 0.1);
  const bleed = Math.ceil(blur * 4);
  // The goo filter blurs the picture anyway, so the canvas can be coarser than the screen.
  const resolution = Math.min(0.8, 0.4 + dpr * 0.2);
  const fullW = w + bleed * 2;
  const fullH = h + bleed * 2;
  canvas.width = Math.round(fullW * resolution);
  canvas.height = Math.round(fullH * resolution);
  ctx.setTransform(resolution, 0, 0, resolution, bleed * resolution, bleed * resolution);
  host.style.setProperty("--mxac-liquid-blast-bleed", `${bleed}px`);

  /** Like the host's own `pointer`, for a canvas that is larger than the box. */
  const pointer = (event: MouseEvent) => {
    const rect = canvas.getBoundingClientRect();
    const fit = Math.max(rect.width / fullW, rect.height / fullH) || 1;
    return {
      x: (event.clientX - rect.left - rect.width / 2) / fit + w / 2,
      y: (event.clientY - rect.top - rect.height / 2) / fit + h / 2,
    };
  };

  const filterId = `mxac-liquid-blast-${Math.random().toString(36).slice(2)}`;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = gooFilter(filterId, blur);
  host.append(svg);
  canvas.style.filter = `url("#${filterId}")`;

  const random = seededRandom(count * 7 + 11);
  const between = (min: number, max: number) => min + random() * (max - min);
  const blobs = spreadAnchors(count, unit, w, h).map(({ x, y }, index): Blob => {
    const r = unit * [1.18, 0.82, 1, 0.68][index % 4]!;
    // A few big drops shape the outline; the small ones hide inside until a blast.
    const drops = Array.from({ length: 16 }, (_, i): Drop => {
      const big = i < 6;
      const angle = (i / (big ? 6 : 10)) * TAU + between(-0.3, 0.3);
      const orbit = big ? between(0.62, 0.9) : i < 9 ? between(1.25, 1.6) : between(0.2, 0.65);
      return {
        x: x + Math.cos(angle) * r * orbit,
        y: y + Math.sin(angle) * r * orbit,
        vx: 0,
        vy: 0,
        r: r * (big ? between(0.3, 0.44) : between(0.16, 0.27)) + unit * 0.05,
        angle,
        orbit,
        turn: between(0.003, 0.009) * (random() < 0.5 ? -1 : 1),
        pull: 0.02,
        free: 0,
      };
    });
    return {
      anchorX: x,
      anchorY: y,
      x,
      y,
      vx: 0,
      vy: 0,
      r,
      core: r * 0.86,
      phase: random() * TAU,
      charge: 0,
      drops,
      guests: [],
    };
  });

  let tick = 0;
  // The first blast comes soon, so nobody has to wait to see what the effect does.
  let untilBlast = 50;
  let nextBlob = 0;
  let pointerAt: { x: number; y: number } | null = null;

  const throwDrop = (drop: Drop, x: number, y: number, blob: Blob, force: number) => {
    const away = Math.atan2(drop.y - y, drop.x - x);
    const outward = Math.atan2(drop.y - blob.y, drop.x - blob.x);
    const angle = Math.atan2(
      Math.sin(away) + Math.sin(outward),
      Math.cos(away) + Math.cos(outward),
    );
    const speed = force * blob.r * rand(0.05, 0.17);
    drop.vx += Math.cos(angle + rand(-0.35, 0.35)) * speed;
    drop.vy += Math.sin(angle + rand(-0.35, 0.35)) * speed;
    drop.pull = 0;
    // A weak blast lets go for a moment only, otherwise the drops would hang in the air.
    drop.free = rand(14, 46) * Math.min(1, force * 2);
  };

  const blast = (x: number, y: number, withGuests: boolean) => {
    const { power } = options();
    let nearest = blobs[0]!;
    let nearestGap = Infinity;
    for (const blob of blobs) {
      const gap = Math.hypot(blob.x - x, blob.y - y);
      if (gap - blob.r < nearestGap) {
        nearest = blob;
        nearestGap = gap - blob.r;
      }
      const near = Math.min(1, 2.1 - gap / blob.r);
      if (near <= 0.15) {
        // Out of reach, but it still feels the shock wave.
        const push = (power * unit * unit * 0.16) / Math.max(unit, gap);
        blob.vx += ((blob.x - x) / gap) * push;
        blob.vy += ((blob.y - y) / gap) * push;
        continue;
      }
      blob.charge = 0;
      for (const drop of blob.drops) throwDrop(drop, x, y, blob, near * power);
    }
    if (!withGuests) return;
    for (let i = 0; i < 12 && nearest.guests.length < MAX_GUESTS; i += 1) {
      const angle = (i / 12) * TAU + rand(-0.25, 0.25);
      const speed = power * unit * rand(0.03, 0.13);
      nearest.guests.push({
        x: x + Math.cos(angle) * unit * 0.12,
        y: y + Math.sin(angle) * unit * 0.12,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: unit * rand(0.14, 0.3),
        angle,
        orbit: 0,
        turn: 0,
        pull: 0,
        free: rand(16, 40),
      });
    }
  };

  const moveDrop = (drop: Drop, homeX: number, homeY: number) => {
    if (drop.free > 0) {
      drop.free -= 1;
      drop.vx *= 0.95;
      drop.vy *= 0.95;
    } else {
      drop.pull += (0.022 - drop.pull) * 0.03;
      drop.vx = (drop.vx + (homeX - drop.x) * drop.pull) * 0.88;
      drop.vy = (drop.vy + (homeY - drop.y) * drop.pull) * 0.88;
    }
    drop.x += drop.vx;
    drop.y += drop.vy;
  };

  const step = () => {
    tick += 1;
    const { autoBlast, interactive } = options();

    if (autoBlast > 0) {
      untilBlast = Math.min(untilBlast - 1, autoBlast * 60);
      if (untilBlast <= 0) {
        untilBlast = autoBlast * 60;
        const blob = blobs[nextBlob % blobs.length]!;
        nextBlob += 1;
        if (blob.charge === 0) blob.charge = 1;
      }
    }

    for (const blob of blobs) {
      const time = tick * 0.006 + blob.phase;
      let goalX = blob.anchorX + Math.cos(time) * blob.r * 0.75;
      let goalY = blob.anchorY + Math.sin(time * 1.37) * blob.r * 0.55;
      if (pointerAt && interactive) {
        const gap = Math.hypot(pointerAt.x - goalX, pointerAt.y - goalY);
        const lean = Math.max(0, 1 - gap / (unit * 4.5)) * 0.45;
        goalX += (pointerAt.x - goalX) * lean;
        goalY += (pointerAt.y - goalY) * lean;
      }
      blob.vx = (blob.vx + (goalX - blob.x) * 0.0035) * 0.94;
      blob.vy = (blob.vy + (goalY - blob.y) * 0.0035) * 0.94;
      blob.x += blob.vx;
      blob.y += blob.vy;

      let swell = 0;
      if (blob.charge > 0) {
        blob.charge += 1;
        const t = blob.charge / CHARGE_STEPS;
        // Draws in first, then bulges until it cannot hold any more.
        swell = Math.sin(t * t * Math.PI * 1.5) * -0.24 * (0.4 + t * 0.6);
        if (blob.charge >= CHARGE_STEPS) blast(blob.x, blob.y, false);
      }

      let out = 0;
      for (const drop of blob.drops) {
        drop.angle += drop.turn;
        const orbit = blob.r * drop.orbit * (1 + 0.14 * Math.sin(time * 5 + drop.angle * 3));
        moveDrop(
          drop,
          blob.x + Math.cos(drop.angle) * orbit * (1 + swell),
          blob.y + Math.sin(drop.angle) * orbit * (1 + swell),
        );
        if (Math.hypot(drop.x - blob.x, drop.y - blob.y) > blob.r * 1.7) out += 1;
      }
      for (let i = blob.guests.length - 1; i >= 0; i -= 1) {
        const guest = blob.guests[i]!;
        moveDrop(guest, blob.x, blob.y);
        if (guest.free <= 0 && Math.hypot(guest.x - blob.x, guest.y - blob.y) < blob.core * 0.6) {
          blob.guests.splice(i, 1);
        }
      }

      // The liquid in the air is missing from the core.
      const goal = blob.r * 0.86 * (1 - 0.5 * (out / blob.drops.length)) * (1 + swell);
      blob.core += (goal - blob.core) * 0.16;
    }
  };

  let stopsKey = "";
  let stops: readonly string[] = DEFAULT_COLORS;

  /**
   * All the liquid shares one field of colour bands that sways slowly behind it. With a
   * gradient of its own, every blob would show a hard seam where it runs into the next one.
   */
  const colourField = () => {
    const band = unit * 2.5;
    const bands = Math.ceil(Math.hypot(w, h) / band) + 2;
    const angle = 0.85 + Math.sin(tick * 0.003) * 0.35;
    const length = (bands * band) / 2;
    const shift = Math.sin(tick * 0.0023) * band;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const fill = ctx.createLinearGradient(
      w / 2 + dx * (shift - length),
      h / 2 + dy * (shift - length),
      w / 2 + dx * (shift + length),
      h / 2 + dy * (shift + length),
    );
    // There and back again, so neighbouring bands meet in the same colour.
    const last = Math.max(1, stops.length - 1);
    for (let i = 0; i <= bands * last; i += 1) {
      const at = i % (2 * last);
      fill.addColorStop(i / (bands * last), stops[Math.min(at, 2 * last - at, stops.length - 1)]!);
    }
    return fill;
  };

  const render = () => {
    const { colors } = options();
    const key = colors.join("|");
    if (key !== stopsKey) {
      stopsKey = key;
      // An unknown colour would make addColorStop throw.
      const valid = colors.filter((color) => CSS.supports("color", color));
      stops = valid.length > 0 ? valid : DEFAULT_COLORS;
    }

    ctx.clearRect(-bleed, -bleed, fullW, fullH);
    ctx.fillStyle = colourField();
    ctx.beginPath();
    for (const blob of blobs) {
      ctx.moveTo(blob.x + blob.core, blob.y);
      ctx.arc(blob.x, blob.y, blob.core, 0, TAU);
      for (const group of [blob.drops, blob.guests]) {
        for (const drop of group) {
          ctx.moveTo(drop.x + drop.r, drop.y);
          ctx.arc(drop.x, drop.y, drop.r, 0, TAU);
        }
      }
    }
    ctx.fill();
  };

  let touch = false;
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== "touch") pointerAt = pointer(event);
  };
  const blastAt = (event: MouseEvent) => {
    if (!options().interactive) return;
    const { x, y } = pointer(event);
    blast(x, y, true);
    untilBlast = Math.max(untilBlast, 150);
  };
  // A finger on the surface may be the start of a scroll, so touch waits for the click.
  const onPointerDown = (event: PointerEvent) => {
    touch = event.pointerType === "touch";
    if (!touch) blastAt(event);
  };
  const onClick = (event: MouseEvent) => {
    if (touch) blastAt(event);
  };

  const events = new AbortController();
  const { signal } = events;
  canvas.addEventListener("pointermove", onPointerMove, { signal });
  canvas.addEventListener("pointerdown", onPointerDown, { signal });
  canvas.addEventListener("click", onClick, { signal });
  canvas.addEventListener(
    "pointerleave",
    () => {
      pointerAt = null;
    },
    { signal },
  );

  // The still picture shows a blob that has just burst.
  const stop = loop(step, { render, warmup: still ? 50 + CHARGE_STEPS + 16 : 30 });
  const { redraw } = options();
  redraw.current = render;

  return () => {
    stop();
    redraw.current = null;
    events.abort();
    svg.remove();
    canvas.style.filter = "";
  };
};

/** Glossy gradient blobs that swell, burst into droplets and flow back together. */
export function LiquidBlast({
  colors = DEFAULT_COLORS,
  background = "#1d2735",
  blobs = 6,
  power = 1,
  autoBlast = 2.4,
  interactive = true,
  style,
  ...rest
}: LiquidBlastProps) {
  const count = toInt(blobs, 6, 1, 14);
  const redraw = useRef<(() => void) | null>(null);
  const colorsKey = colors.join("|");

  // While paused no frame would pick up new colours.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the key stands for the colours
  useEffect(() => redraw.current?.(), [colorsKey]);

  return (
    <>
      <style href="mxac-liquid-blast" precedence="mxac">
        {styles}
      </style>
      <CanvasHost
        {...rest}
        style={{ "--mxac-liquid-blast-background": background, ...style } as CSSProperties}
        setup={setupLiquid}
        resetKey={String(count)}
        options={{
          blobs: count,
          colors,
          power: toNumber(power, 1, 0, 3),
          autoBlast: toNumber(autoBlast, 2.4, 0, 60),
          interactive: Boolean(interactive),
          redraw,
        }}
        surfaceClassName="mxac-liquid-blast"
        defaultHeight={400}
        label="Blobs of liquid that burst into droplets and merge again"
      />
    </>
  );
}
