"use client";

import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, seededRandom, TAU, toInt, toNumber } from "../core/utils";
import { mix, readColor, rgba } from "./FollowingEyesBody";
import { type Creature, createCreature, drawCreature } from "./FollowingEyesCreature";

export interface FollowingEyesProps extends CanvasEffectProps, InteractiveProps {
  /** How many creatures sit in the crowd. Left out, the box is filled. */
  count?: number;
  /** Fur colours, dealt out in turn. @default ["#ff8a73", "#4fb8b0", "#ffc247", "#a78bf0", "#5aa9ee", "#ff9fc0", "#8cc56a"] */
  colors?: string[];
  /** Colour of the wall behind them. @default "#ffe2bd" */
  background?: string;
  /** Seconds without any movement until they nod off. @default 5 */
  sleepAfter?: number;
  /** `"page"` follows the pointer everywhere on the page, `"box"` only inside the component. @default "page" */
  track?: "page" | "box";
  /** Send a bumblebee around for them to watch while the pointer rests. @default true */
  autoPlay?: boolean;
}

interface CrowdOptions {
  count: number;
  colors: string[];
  background: string;
  sleepAfter: number;
  track: "page" | "box";
  autoPlay: boolean;
  interactive: boolean;
}

const DEFAULT_COLORS = [
  "#ff8a73",
  "#4fb8b0",
  "#ffc247",
  "#a78bf0",
  "#5aa9ee",
  "#ff9fc0",
  "#8cc56a",
];
const DEFAULT_BACKGROUND = "#ffe2bd";
/** Steps one visit of the bee takes, and the quiet time before it comes back. */
const BEE_VISIT = 60 * 17;
const BEE_REST = 60 * 9;
const TRAIL = 46;

/** Rows from back to front; the crowd grows out of the bottom edge. */
function seatCrowd(w: number, h: number, count: number) {
  const radius = Math.min(Math.sqrt(w * h) / 6.1, w / 4.1, h * 0.25);
  let size = radius;
  let rows = Math.max(1, Math.round((h * 0.62) / (size * 1.35)));
  let across = w / (size * 1.72);
  if (count > 0) {
    rows = clamp(Math.round(Math.sqrt((count * h * 0.85) / w)), 1, Math.min(count, 6));
    across = Math.ceil(count / rows);
    size = Math.min(w / (across * 1.75 + 0.6), h / (rows * 1.28 + 1), h * 0.35);
  }
  const random = seededRandom(5);
  const seats: Array<{ x: number; y: number; r: number }> = [];
  for (let row = 0; row < rows; row += 1) {
    const front = rows - 1 - row;
    const taken = seats.length;
    const inRow =
      count > 0
        ? Math.round((count * (row + 1)) / rows) - taken
        : Math.max(2, Math.round(across) + (front % 2 === 0 ? 0 : 1));
    const gap = count > 0 ? Math.min(w / inRow, size * 1.8) : w / inRow;
    for (let i = 0; i < inRow; i += 1) {
      // Outer ones in a second row stand between the heads in front.
      const shift = count > 0 && rows > 1 && count % rows === 0 ? (front % 2) * 0.5 - 0.25 : 0;
      seats.push({
        x: w / 2 + (i - (inRow - 1) / 2 + shift + (random() - 0.5) * 0.16) * gap,
        y: h - size * (0.6 + front * 1.28 + (random() - 0.5) * 0.22),
        r: size * (0.88 + random() * 0.24),
      });
    }
  }
  return { seats, size };
}

const setupCrowd: CanvasSetup<CrowdOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  dpr,
  options,
  pointer,
  still,
}) => {
  const settings = options();
  const colors = settings.colors.map((color, index) =>
    readColor(color, DEFAULT_COLORS[index % DEFAULT_COLORS.length]!),
  );
  const { seats, size } = seatCrowd(w, h, settings.count);
  const crowd: Creature[] = seats.map((seat, index) =>
    createCreature(index, seat.x, seat.y, seat.r, colors[(index * 3) % colors.length]!, dpr),
  );

  let time = 0;
  /** Steps since something last moved. */
  let quiet = 0;
  let beeAt = options().autoPlay ? 90 : -1;
  let fled = 0;
  const finger = { x: w / 2, y: h * 0.3, active: false };
  const bee = { x: w / 2, y: h * 0.2, angle: 0 };
  const trail: Array<{ x: number; y: number }> = [];

  const poke = (x: number, y: number) => {
    // The one in front is drawn last, so it is the one that gets poked.
    for (let i = crowd.length - 1; i >= 0; i -= 1) {
      const creature = crowd[i]!;
      if (Math.hypot(creature.x - x, creature.y - y) > creature.r) continue;
      creature.happy = 1.6;
      creature.squashSpeed = -0.06;
      return;
    }
  };

  const onMove = (event: PointerEvent) => {
    const { interactive, track } = options();
    if (!interactive) return;
    const point = pointer(event);
    const inside = point.x >= 0 && point.y >= 0 && point.x <= w && point.y <= h;
    if (!inside && track === "box") {
      finger.active = false;
      return;
    }
    if (Math.hypot(point.x - finger.x, point.y - finger.y) < 1 && finger.active) return;
    finger.x = point.x;
    finger.y = point.y;
    finger.active = true;
    quiet = 0;
  };
  const events = new AbortController();
  const { signal } = events;
  window.addEventListener("pointermove", onMove, { signal, passive: true });
  window.addEventListener("pointerdown", onMove, { signal, passive: true });
  canvas.addEventListener(
    "pointerdown",
    (event) => {
      if (!options().interactive) return;
      const point = pointer(event);
      poke(point.x, point.y);
    },
    { signal },
  );

  const beePath = (at: number) => {
    const t = at / 60;
    // Comes in from the left, looks at a few heads and leaves to the right.
    const enter = clamp(1 - at / 80, 0, 1) ** 2;
    const leave = clamp((at - BEE_VISIT + 80) / 80, 0, 1) ** 2;
    const middle = h * 0.34;
    const deep = h * 0.26;
    return {
      x:
        w * (0.5 + Math.sin(t * 0.86 - 1.5) * 0.32 + Math.sin(t * 2.1) * 0.07) +
        (leave - enter) * w * 0.75,
      y:
        middle +
        Math.sin(t * 1.3 + 0.6) * deep * 0.75 +
        Math.sin(t * 3.1) * deep * 0.2 -
        (leave + enter) * h * 0.2,
    };
  };

  const step = () => {
    const { sleepAfter, autoPlay, interactive } = options();
    time += 1;
    quiet += 1;
    if (!interactive) finger.active = false;
    const pointing = finger.active && quiet < sleepAfter * 60;

    if (!autoPlay) beeAt = -1;
    else if (pointing) {
      // Someone else has their attention now: the bee gives up and flies away.
      if (beeAt >= 0) fled = Math.min(1, fled + 0.02);
      if (fled >= 1 || beeAt < 0) beeAt = -BEE_REST;
    } else {
      fled = beeAt < 0 ? 0 : fled;
      beeAt += 1;
      if (beeAt > BEE_VISIT) beeAt = -BEE_REST;
    }
    const visiting = beeAt >= 0 && autoPlay;
    if (visiting) {
      const next = beePath(beeAt);
      next.y -= fled ** 2 * h;
      // The short way round: heading left the angle jumps between -180 and 180 degrees.
      const turn = Math.atan2(next.y - bee.y, next.x - bee.x) - bee.angle;
      bee.angle += Math.atan2(Math.sin(turn), Math.cos(turn)) * 0.2;
      bee.x = next.x;
      bee.y = next.y;
      trail.push({ x: bee.x, y: bee.y });
      if (trail.length > TRAIL) trail.shift();
      if (!pointing && beeAt > 20) quiet = Math.min(quiet, sleepAfter * 60);
    } else if (trail.length > 0) trail.shift();

    const watchBee = visiting && !pointing;
    const target = watchBee ? bee : finger;
    const alert = pointing || (visiting && beeAt > 20);

    for (const creature of crowd) {
      const dx = target.x - creature.x;
      const dy = target.y - (creature.y - creature.r * 0.2);
      const distance = Math.hypot(dx, dy) || 1;
      const sleeping = !alert && quiet > sleepAfter * 60 + creature.sleepDelay;

      if (!sleeping && creature.sleepy > 0.6) {
        // Woken up: a start, then wide awake.
        creature.surprise = 1;
        creature.squashSpeed += 0.05;
      }
      creature.sleepy += ((sleeping ? 1 : 0) - creature.sleepy) * (sleeping ? 0.02 : 0.22);
      if (creature.sleepy < 0.001) creature.sleepy = 0;

      const close = alert && distance < creature.r * (watchBee ? 1.05 : 1.15);
      if (close && creature.surprise < 0.1 && creature.happy <= 0) creature.squashSpeed += 0.035;
      const fright = close && creature.happy <= 0 ? 1 : 0;
      creature.surprise += (fright - creature.surprise) * (fright ? 0.25 : 0.045);
      creature.happy = Math.max(0, creature.happy - 0.014);

      // Nearby things move the pupils less than far ones: 1 means the rim of the eye.
      const pull = Math.min(1, distance / (creature.r * 1.5));
      const idle = !alert;
      const wander = Math.sin(time * 0.011 + creature.phase * 3);
      const lookX = idle ? wander * 0.35 : (dx / distance) * pull;
      const lookY = idle ? 0.25 + creature.sleepy * 0.3 : (dy / distance) * pull;
      creature.lookX += (lookX - creature.lookX) * creature.pace;
      creature.lookY += (lookY - creature.lookY) * creature.pace;

      creature.nextBlink -= 1;
      if (creature.nextBlink < 0) {
        const phase = -creature.nextBlink / 11;
        creature.blink = phase < 1 ? Math.sin(phase * Math.PI) : 0;
        // Sometimes twice in a row.
        if (phase >= 1) creature.nextBlink = Math.random() < 0.18 ? 5 : 110 + Math.random() * 260;
      }

      creature.squashSpeed += -creature.squash * 0.075;
      creature.squashSpeed *= 0.9;
      creature.squash += creature.squashSpeed;
    }
  };

  const wallColor = readColor(settings.background, DEFAULT_BACKGROUND);
  const dark = wallColor[0] * 0.3 + wallColor[1] * 0.59 + wallColor[2] * 0.11 < 120;
  const wall = ctx.createRadialGradient(
    w * 0.5,
    h * 0.25,
    0,
    w * 0.5,
    h * 0.4,
    Math.hypot(w, h) * 0.62,
  );
  wall.addColorStop(0, rgba(mix(wallColor, [255, 255, 255], 0.55)));
  wall.addColorStop(0.55, rgba(wallColor));
  wall.addColorStop(1, rgba(mix(wallColor, [214, 92, 84], 0.24)));

  const drawBee = () => {
    const unit = clamp(size * 0.2, 7, 24);
    ctx.fillStyle = dark ? "rgba(255,240,214,.6)" : "rgba(84,48,40,.5)";
    for (let i = trail.length - 1, n = 0; i > 0; i -= 1, n += 1) {
      if (n % 5 !== 3) continue;
      const fade = i / TRAIL;
      ctx.globalAlpha = fade * 0.8;
      ctx.beginPath();
      ctx.arc(trail[i]!.x, trail[i]!.y, unit * 0.11, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (beeAt < 0) return;

    ctx.save();
    ctx.translate(bee.x, bee.y);
    const right = Math.cos(bee.angle) >= 0 ? 1 : -1;
    ctx.scale(unit * right, unit);
    ctx.rotate(clamp(Math.sin(bee.angle), -0.5, 0.5) * 0.7);
    const flap = Math.sin(time * 1.4);
    for (const wing of [-0.25, 0.2]) {
      ctx.save();
      ctx.translate(wing, -0.55);
      ctx.rotate(wing - 0.15 + flap * 0.3);
      ctx.fillStyle = "rgba(255,255,255,.85)";
      ctx.strokeStyle = "rgba(90,70,110,.35)";
      ctx.lineWidth = 0.05;
      ctx.beginPath();
      ctx.ellipse(0, -0.5, 0.34, 0.62 * (0.75 + flap * 0.25), 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    const fur = ctx.createLinearGradient(0, -0.75, 0, 0.75);
    fur.addColorStop(0, "#ffdc5c");
    fur.addColorStop(1, "#f2a31c");
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(0, 0, 1.02, 0.74, 0, 0, TAU);
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "#3a2436";
    ctx.fillRect(-0.16, -1, 0.3, 2);
    ctx.fillRect(-0.7, -1, 0.28, 2);
    ctx.restore();
    ctx.fillStyle = "#3a2436";
    ctx.beginPath();
    ctx.arc(0.62, -0.12, 0.12, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#3a2436";
    ctx.lineWidth = 0.09;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0.7, -0.58);
    ctx.quadraticCurveTo(0.84, -1, 1.1, -1);
    ctx.moveTo(0.52, 0.16);
    ctx.quadraticCurveTo(0.66, 0.3, 0.8, 0.14);
    ctx.stroke();
    ctx.restore();
  };

  const render = () => {
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, h);
    for (const creature of crowd) drawCreature(ctx, creature, time);
    // Dreams rise above everybody.
    ctx.fillStyle = dark ? "#fff0d6" : "#6b3f72";
    ctx.textAlign = "center";
    for (const creature of crowd) {
      if (creature.sleepy < 0.75) continue;
      for (let i = 0; i < (crowd.length > 6 ? 1 : 2); i += 1) {
        const life = (time * 0.006 + creature.phase + i * 0.5) % 1;
        ctx.globalAlpha = Math.sin(life * Math.PI) * (creature.sleepy - 0.75) * 3.2;
        ctx.font = `800 ${Math.round(creature.r * (0.16 + life * 0.2))}px ui-rounded, system-ui, sans-serif`;
        ctx.fillText(
          "z",
          creature.x + creature.r * (0.5 + life * 0.35 + Math.sin(life * 7) * 0.07),
          creature.y - creature.r * (0.72 + life * 0.75),
        );
      }
    }
    ctx.globalAlpha = 1;
    drawBee();
  };

  const stop = loop(step, { render, warmup: still ? 70 : 30 });
  return () => {
    stop();
    events.abort();
  };
};

/** A crowd of round creatures whose eyes follow the pointer; they blink, startle and nod off. */
export function FollowingEyes({
  count,
  colors = DEFAULT_COLORS,
  background = DEFAULT_BACKGROUND,
  sleepAfter = 5,
  track = "page",
  autoPlay = true,
  interactive = true,
  ...rest
}: FollowingEyesProps) {
  const options: CrowdOptions = {
    count: toInt(count, 0, 0, 40),
    colors: colors.length > 0 ? colors : DEFAULT_COLORS,
    background,
    sleepAfter: toNumber(sleepAfter, 5, 1, 120),
    track,
    autoPlay: Boolean(autoPlay),
    interactive: Boolean(interactive),
  };
  return (
    <CanvasHost
      {...rest}
      setup={setupCrowd}
      options={options}
      resetKey={[options.count, background, ...options.colors].join("|")}
      followsPointer={options.interactive}
      defaultHeight={360}
      label="A crowd of friendly round creatures watching the pointer"
    />
  );
}
