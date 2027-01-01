"use client";

import { type RefObject, useEffect, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import { useMotionPaused } from "../core/hooks";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, rand, TAU, toNumber } from "../core/utils";
import {
  createInkShape,
  createInkStain,
  createPaperTile,
  type InkDrop,
  type Rgb,
} from "./InkCursorShape";

export interface InkCursorProps extends Omit<CanvasEffectProps, "color">, InteractiveProps {
  /** Colour of the ink. Any CSS colour. @default "#14141c" */
  color?: string;
  /** Colour the stain turns to while it dries. @default "#3d4f86" */
  stainColor?: string;
  /** Size of the drop. @default 1 */
  size?: number;
  /** Length of the tail of droplets. 0 leaves only the drop. @default 1 */
  tail?: number;
  /** Seconds until a stain has dried out and faded; 0 leaves no stain. @default 7 */
  dryTime?: number;
  /** Colour of the paper. @default "#f2e7d3" */
  background?: string;
}

interface InkOptions {
  color: string;
  stainColor: string;
  size: number;
  tail: number;
  dryTime: number;
  background: string;
  interactive: boolean;
  /** Paused or reduced motion: input is ignored, so the still picture stays whole. */
  still: boolean;
  /** Filled in by the scene, so a still component can show changed props. */
  repaint: RefObject<(() => void) | null>;
}

interface Droplet extends InkDrop {
  vx: number;
  vy: number;
  size: number;
  age: number;
  life: number;
  landed: boolean;
}

const DEFAULTS = { color: "#14141c", stainColor: "#3d4f86", background: "#f2e7d3" };
const TAIL_LINKS = 12;
const MAX_DROPLETS = 70;
const MAX_STAIN_CELLS = 90000;

function toRgb(color: string, fallback: string): Rgb {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  // Kept off the graphics card: reading one pixel back from there stalls the page.
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [0, 0, 0];
  ctx.fillStyle = CSS.supports("color", color) ? color : fallback;
  ctx.fillRect(0, 0, 1, 1);
  const [red, green, blue] = ctx.getImageData(0, 0, 1, 1).data;
  return [red!, green!, blue!];
}

const setupInk: CanvasSetup<InkOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  density,
  scale,
  options,
  pointer,
  still,
}) => {
  const unit = clamp(scale, 0.62, 1.45);
  const melt = createInkShape(w, h, Math.max(3, 4.4 * unit));
  const stain = createInkStain(
    w,
    h,
    Math.max(1.6, Math.sqrt((w * h) / (MAX_STAIN_CELLS * density))),
  );
  const stainCell = w / stain.columns;
  const paper = createPaperTile();

  const head = { x: 0, y: 0 };
  const goal = { x: 0, y: 0 };
  const links = Array.from({ length: TAIL_LINKS }, () => ({ x: 0, y: 0 }));
  const droplets: Droplet[] = [];
  const drops: InkDrop[] = [];
  const brush: InkDrop = { x: 0, y: 0, r: 0 };
  let speed = 0;
  let clock = 0;
  let phase = -0.9;
  let following = false;
  let idleFor = 1000;
  /** Squash after a click, springs back to 0. */
  let squash = 0;
  let squashSpeed = 0;

  /** Brush circles; in a wide box they wander sideways and become a looping scribble. */
  const curve = (t: number) => {
    const radius = Math.min(h * 0.345, w * 0.34);
    const room = Math.max(0, w / 2 - radius - 30 * unit);
    const roomY = Math.max(0, h / 2 - radius - 30 * unit);
    const wide = clamp(w / h - 1.35, 0, 1);
    const tall = clamp(h / w - 1.2, 0, 1);
    const wobble = 1 + Math.sin(t * 0.41) * 0.09;
    return {
      x: w / 2 + Math.sin(t * 0.17) * room * wide + Math.cos(t) * radius * wobble,
      y: h / 2 + Math.sin(t * 0.17) * roomY * tall + Math.sin(t) * radius * (2 - wobble),
    };
  };

  const fling = (x: number, y: number, vx: number, vy: number, size: number) => {
    if (droplets.length >= MAX_DROPLETS) droplets.shift();
    droplets.push({ x, y, vx, vy, size, r: size, age: 0, life: rand(70, 130), landed: false });
  };

  const splash = () => {
    const { size } = options();
    squashSpeed -= 0.16;
    const count = Math.round(rand(11, 16));
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * TAU + rand(-0.3, 0.3);
      const push = rand(2.5, 11) * unit;
      // The far ones are the small ones.
      const radius = rand(2, 8) * unit * size * (1.25 - push / (16 * unit));
      fling(head.x, head.y, Math.cos(angle) * push, Math.sin(angle) * push, radius);
    }
  };

  const reacts = () => options().interactive && !options().still;
  const onMove = (event: PointerEvent) => {
    if (!reacts()) return;
    const at = pointer(event);
    if (!following) {
      // A new drop falls where the pointer comes in; no line is drawn from the old one.
      Object.assign(head, at);
      for (const link of links) Object.assign(link, at);
      speed = 0;
      squash = -0.5;
    }
    Object.assign(goal, at);
    following = true;
  };
  const onDown = (event: PointerEvent) => {
    if (!reacts()) return;
    onMove(event);
    Object.assign(head, goal);
    splash();
  };
  const onLeave = () => {
    if (!following) return;
    following = false;
    idleFor = 0;
  };
  const events = new AbortController();
  const { signal } = events;
  canvas.addEventListener("pointermove", onMove, { signal });
  canvas.addEventListener("pointerdown", onDown, { signal });
  canvas.addEventListener("pointerleave", onLeave, { signal });
  canvas.addEventListener("pointercancel", onLeave, { signal });

  const step = () => {
    const { interactive, size, tail, dryTime } = options();
    const radius = 19 * unit * size;
    const fromX = head.x;
    const fromY = head.y;
    clock += 1;

    if (following && interactive) {
      head.x += (goal.x - head.x) * 0.5;
      head.y += (goal.y - head.y) * 0.5;
    } else {
      idleFor += 1;
      if (idleFor > 55) {
        // Lingers at the top of the circle and whips through the bottom, like a wrist does.
        phase += 0.046 + 0.038 * Math.sin(phase + 0.5);
        const point = curve(phase);
        const ease = Math.min(1, 0.02 + (idleFor - 55) * 0.0035);
        head.x += (point.x - head.x) * ease;
        head.y += (point.y - head.y) * ease;
      }
    }
    const vx = head.x - fromX;
    const vy = head.y - fromY;
    const moved = Math.hypot(vx, vy);
    speed += (moved - speed) * 0.35;
    const rush = Math.min(1, speed / (17 * unit));

    squashSpeed = (squashSpeed - squash * 0.16) * 0.8;
    squash += squashSpeed;

    let ahead: { x: number; y: number } = head;
    for (const link of links) {
      link.x += (ahead.x - link.x) * 0.37;
      link.y += (ahead.y - link.y) * 0.37;
      ahead = link;
    }

    // A quick hand sheds ink, mostly outwards in the bends.
    if (moved > 5 * unit && Math.random() < 0.05 + rush * 0.2) {
      const link = links[Math.floor(rand(1, 8))]!;
      const side = rand(-1, 1) * 0.35;
      fling(
        link.x,
        link.y,
        (vx * rand(0.25, 0.75) - vy * side) * 0.6,
        (vy * rand(0.25, 0.75) + vx * side) * 0.6,
        rand(0.1, 0.3) * radius,
      );
    }

    const soaks = dryTime > 0;
    if (soaks) {
      stain.dry(1 / (dryTime * 60));
      if (moved > 0.15 * unit) {
        const width = radius * (1.2 - rush * 0.72);
        const to = { x: head.x, y: head.y, r: width };
        if (brush.r === 0 || Math.hypot(brush.x - fromX, brush.y - fromY) > 1) {
          Object.assign(brush, { x: fromX, y: fromY, r: width * 0.6 });
        }
        stain.soak(brush, to, 1 - clamp(rush * 1.1 - 0.2, 0, 0.8));
        Object.assign(brush, to);
      }
    } else stain.dry(1);

    let kept = 0;
    for (const droplet of droplets) {
      droplet.age += 1;
      if (droplet.age > droplet.life) continue;
      droplet.x += droplet.vx;
      droplet.y += droplet.vy;
      droplet.vx *= 0.86;
      droplet.vy *= 0.86;
      if (!droplet.landed && Math.hypot(droplet.vx, droplet.vy) < 0.5) {
        droplet.landed = true;
        if (soaks) stain.soak(droplet, droplet, 1);
      }
      // Soaks away once it lies still.
      droplet.r = droplet.size * Math.min(1, (droplet.life - droplet.age) / 45);
      droplets[kept] = droplet;
      kept += 1;
    }
    droplets.length = kept;

    drops.length = 0;
    // The ink in the head is what the tail has not taken.
    const wobble = Math.sin(clock * 0.07) * 0.03;
    drops.push({ x: head.x, y: head.y, r: radius * (1.12 - rush * 0.3 - squash * 0.5 + wobble) });
    const count = Math.round(TAIL_LINKS * Math.min(1, tail));
    const reach = Math.max(1, tail);
    for (let i = 0; i < count; i += 1) {
      const link = links[i]!;
      const taper = 1 - (i + 1) / (count + 1);
      drops.push({
        x: head.x + (link.x - head.x) * reach,
        y: head.y + (link.y - head.y) * reach,
        r: radius * (0.1 + 0.72 * taper ** 1.25) * (1 - (0.04 + 0.14 * rush) * (i % 2)),
      });
    }
    for (const droplet of droplets) drops.push(droplet);
  };

  const shine = ({ x, y, r }: InkDrop, alpha: number) => {
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.ellipse(x - r * 0.36, y - r * 0.4, r * 0.27, r * 0.13, -0.7, 0, TAU);
    ctx.fill();
  };

  let look = "";
  let frame = 0;
  let ink: Rgb = [0, 0, 0];
  let tint: Rgb = [0, 0, 0];
  const render = () => {
    const { color, stainColor, background, interactive, size } = options();
    const wanted = `${color}|${stainColor}|${background}`;
    const repainting = wanted !== look || options().still;
    if (wanted !== look) {
      look = wanted;
      ink = toRgb(color, DEFAULTS.color);
      tint = toRgb(stainColor, DEFAULTS.stainColor);
      const base = CSS.supports("color", background) ? background : DEFAULTS.background;
      // Lamp light on the sheet: dark paper reflects little of it.
      const [red, green, blue] = toRgb(base, DEFAULTS.background);
      const glare = (0.5 * ((red * 0.3 + green * 0.59 + blue * 0.11) / 255) ** 2).toFixed(2);
      canvas.style.background = `radial-gradient(ellipse 80% 95% at 42% 38%, rgba(255,252,240,${glare}), transparent 60%), radial-gradient(ellipse 75% 75% at 50% 50%, transparent 55%, rgba(96,62,24,.22)), ${paper} 0 0 / 256px, ${base}`;
    }
    // The drop is the cursor.
    canvas.style.cursor = interactive && !options().still ? "none" : "";

    ctx.clearRect(0, 0, w, h);
    // A stain changes slowly; every other frame is enough.
    frame += 1;
    if (frame % 2 === 1 || repainting) stain.paint(ink, tint);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      stain.canvas,
      0,
      0,
      stain.columns * stainCell,
      (stain.rows * h) / (h / stainCell),
    );

    const { outline, dots } = melt(drops);
    const radius = 19 * unit * size;
    ctx.save();
    ctx.translate(radius * 0.1, radius * 0.2);
    ctx.fillStyle = "rgba(70,44,18,.2)";
    ctx.fill(outline);
    ctx.fill(dots);
    ctx.restore();

    ctx.fillStyle = `rgb(${ink.join(",")})`;
    ctx.fill(outline);
    ctx.fill(dots);

    // Wet: a cool sheen of reflected paper along the lower edge, a window reflection above.
    // Wide faint strokes under narrow ones fade it inwards, so it never reads as a line.
    ctx.save();
    ctx.clip(outline);
    ctx.translate(-radius * 0.05, -radius * 0.08);
    ctx.strokeStyle = `rgba(${tint.map((part) => Math.round(part + (255 - part) * 0.4)).join(",")},.085)`;
    const layers = Math.min(14, 5 + Math.round(radius / 7));
    for (let i = 1; i <= layers; i += 1) {
      ctx.lineWidth = (radius * 0.52 * i) / layers;
      ctx.stroke(outline);
    }
    // The light comes from above: the same edge in plain ink covers the sheen up there.
    ctx.translate(radius * 0.2, radius * 0.3);
    ctx.strokeStyle = `rgba(${ink.join(",")},.2)`;
    for (let i = 1; i <= layers; i += 1) {
      ctx.lineWidth = radius * (0.3 + (0.36 * i) / layers);
      ctx.stroke(outline);
    }
    ctx.restore();

    ctx.fillStyle = "#fff";
    // Only the head and loose droplets shine; lights all along the tail would look like beads.
    shine(drops[0]!, 0.85);
    for (const droplet of droplets) if (droplet.r > 2.2) shine(droplet, 0.5);
    ctx.globalAlpha = 1;
  };

  Object.assign(head, curve(phase));
  for (const link of links) Object.assign(link, head);
  const { repaint } = options();
  repaint.current = render;
  const stop = loop(step, { render, warmup: still ? 292 : 172 });

  return () => {
    stop();
    events.abort();
    if (repaint.current === render) repaint.current = null;
  };
};

/** The pointer is a wet drop of ink: its tail splits into droplets and its stain dries on warm paper. */
export function InkCursor({
  color = DEFAULTS.color,
  stainColor = DEFAULTS.stainColor,
  size = 1,
  tail = 1,
  dryTime = 7,
  background = DEFAULTS.background,
  interactive = true,
  ...rest
}: InkCursorProps) {
  const repaint = useRef<(() => void) | null>(null);
  const still = useMotionPaused(rest.paused, rest.respectReducedMotion);
  const options: InkOptions = {
    color,
    stainColor,
    size: toNumber(size, 1, 0.3, 4),
    tail: toNumber(tail, 1, 0, 2.5),
    dryTime: toNumber(dryTime, 7, 0, 60),
    background,
    interactive: Boolean(interactive),
    still,
    repaint,
  };
  const look = [color, stainColor, background].join("|");

  // biome-ignore lint/correctness/useExhaustiveDependencies: a paused canvas has no loop to pick these up
  useEffect(() => {
    repaint.current?.();
  }, [look, still]);

  return (
    <CanvasHost
      {...rest}
      setup={setupInk}
      options={options}
      followsPointer={options.interactive}
      defaultHeight={380}
      label="A drop of ink following the pointer over paper"
    />
  );
}
