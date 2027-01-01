"use client";

import { type RefObject, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, TAU, toInt, toNumber } from "../core/utils";

export interface SquareVortexProps extends CanvasEffectProps, InteractiveProps {
  /** Main colour of the squares. @default "#12c8f4" */
  color?: string;
  /** Colour of the wave crest that runs through the squares. @default "#d6fbff" */
  glowColor?: string;
  /** Background colour. @default "#020d13" */
  background?: string;
  /** Number of rings between the centre and the edge (4–16). @default 11 */
  rings?: number;
  /** Squares in each ring (8–32). @default 20 */
  squares?: number;
  /** How far a square is carried round the centre on its way, in degrees (-180–180). @default 75 */
  twist?: number;
  /** `"out"` flies towards the viewer, `"in"` is pulled into the centre. @default "out" */
  direction?: "out" | "in";
  /** The far end of the tunnel leans towards the pointer. @default true */
  interactive?: boolean;
}

/** Kept outside the scene, so a rebuilt scene carries on where the last one stopped. */
interface VortexClock {
  /** Flights from the centre to the edge so far. */
  flight: number;
  /** Waves that left the centre so far. */
  wave: number;
  drift: number;
  eyeX: number;
  eyeY: number;
}

interface VortexOptions {
  color: string;
  glowColor: string;
  background: string;
  rings: number;
  squares: number;
  twist: number;
  inward: boolean;
  interactive: boolean;
  clock: RefObject<VortexClock>;
}

const STEPS_PER_FLIGHT = 60 * 13;
const STEPS_PER_WAVE = 60 * 3.4;

/** The edge ring is this many times larger than the innermost one. */
const ZOOM = 26;

/** Waves across the rings and round each ring. Whole numbers keep the loop seamless. */
const WAVES_OUT = 2;
const WAVES_ROUND = 2;

function glowSprite(color: string): HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  sprite.width = 128;
  sprite.height = 128;
  const ctx = sprite.getContext("2d");
  if (!ctx) return sprite;
  const fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [stop, alpha] of [
    [0, 1],
    [0.3, 0.5],
    [0.6, 0.14],
    [1, 0],
  ] as const) {
    fade.addColorStop(stop, `rgba(0,0,0,${alpha})`);
  }
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 128, 128);
  // Keep the shape, replace its colour: this takes any CSS colour without parsing it.
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 128, 128);
  return sprite;
}

const setupVortex: CanvasSetup<VortexOptions> = ({
  ctx,
  canvas,
  width,
  height,
  dpr,
  options,
  pointer,
  loop,
}) => {
  const { color, glowColor, background, rings, squares, clock } = options();
  const centreX = width / 2;
  const centreY = height / 2;
  const short = Math.min(width, height);
  const reach = short * 0.34 + Math.max(width, height) * 0.25;
  const glow = glowSprite(color);
  // At a wave crest neighbours just touch, both along the ring and across the rings.
  const side = reach * Math.min(5 / squares, 1 - ZOOM ** (-1 / rings));
  let target: { x: number; y: number } | null = null;

  const onPointer = (event: PointerEvent) => {
    if (!options().interactive) return;
    const { x, y } = pointer(event);
    target = {
      x: clamp((x - centreX) / centreX, -1, 1),
      y: clamp((y - centreY) / centreY, -1, 1),
    };
  };
  const onLeave = () => {
    target = null;
  };
  const events = new AbortController();
  for (const type of ["pointermove", "pointerdown"] as const) {
    canvas.addEventListener(type, onPointer, { signal: events.signal });
  }
  for (const type of ["pointerleave", "pointercancel"] as const) {
    canvas.addEventListener(type, onLeave, { signal: events.signal });
  }

  const step = () => {
    const now = clock.current;
    now.flight += (options().inward ? -1 : 1) / STEPS_PER_FLIGHT;
    now.wave += 1 / STEPS_PER_WAVE;
    now.drift += 1 / 60;
    const steered = options().interactive ? target : null;
    const x = steered ? steered.x * 0.9 : Math.sin(now.drift * 0.41) * 0.3;
    const y = steered ? steered.y * 0.9 : Math.cos(now.drift * 0.33) * 0.3;
    now.eyeX += (x - now.eyeX) * 0.035;
    now.eyeY += (y - now.eyeY) * 0.035;
  };

  const render = () => {
    const now = clock.current;
    const twist = (options().twist / 360) * TAU;
    const eyeX = now.eyeX * Math.min(width * 0.2, short * 0.34);
    const eyeY = now.eyeY * Math.min(height * 0.2, short * 0.34);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    const stampGlow = (x: number, y: number, radius: number, alpha: number) => {
      ctx.globalAlpha = alpha;
      ctx.drawImage(glow, x - radius, y - radius, radius * 2, radius * 2);
    };
    stampGlow(centreX + eyeX * 0.5, centreY + eyeY * 0.5, reach * 1.25, 0.2);
    stampGlow(centreX + eyeX, centreY + eyeY, reach * 0.3, 0.7);

    // From the far end to the near one, so close squares cover distant ones.
    const offset = ((now.flight % 1) + 1) % 1;
    const first = Math.ceil(-offset * rings);
    ctx.lineJoin = "round";
    for (let index = first; index < first + rings; index++) {
      const travel = index / rings + offset;
      // Equal steps in time are equal factors in size; that is what gives the tunnel depth.
      const size = ZOOM ** (travel - 1);
      const visible = Math.min(1, travel * 5, (1 - travel) * 5);
      if (visible <= 0) continue;
      const ring = ((index % rings) + rings) % rings;
      const hollow = ring % 2 === 1;
      const pull = (1 - size) ** 1.6;
      const x = centreX + eyeX * pull;
      const y = centreY + eyeY * pull;
      const turn = twist * travel + (hollow ? Math.PI / squares : 0);

      for (let slot = 0; slot < squares; slot++) {
        const phase = now.wave - travel * WAVES_OUT + (slot / squares) * WAVES_ROUND;
        const swell = 0.5 - 0.5 * Math.cos(TAU * phase);
        const crest = swell ** 4;
        const angle = (slot / squares) * TAU + turn;
        const squareX = x + Math.cos(angle) * reach * size;
        const squareY = y + Math.sin(angle) * reach * size;
        const edge = side * size * (0.3 + 0.7 * swell);
        const reachOut = edge * 0.75;
        if (
          squareX < -reachOut ||
          squareY < -reachOut ||
          squareX > width + reachOut ||
          squareY > height + reachOut
        ) {
          continue;
        }

        if (crest > 0.15) stampGlow(squareX, squareY, edge * 1.35, visible * crest * 0.42);

        // A quarter turn per wave looks seamless on a square.
        const roll = angle + Math.PI / 4 + (phase * Math.PI) / 2;
        const cos = Math.cos(roll) * dpr;
        const sin = Math.sin(roll) * dpr;
        ctx.setTransform(cos, sin, -sin, cos, squareX * dpr, squareY * dpr);
        const line = Math.max(0.75, edge * 0.09);
        const inner = edge - line;
        ctx.lineWidth = line;
        ctx.fillStyle = color;
        ctx.strokeStyle = color;
        ctx.globalAlpha = visible * (hollow ? 0.06 + 0.12 * swell : 0.28 + 0.72 * swell);
        ctx.fillRect(-inner / 2, -inner / 2, inner, inner);
        ctx.globalAlpha = visible * (0.34 + 0.66 * swell);
        ctx.strokeRect(-inner / 2, -inner / 2, inner, inner);
        if (crest > 0.05) {
          ctx.fillStyle = glowColor;
          ctx.strokeStyle = glowColor;
          ctx.globalAlpha = visible * crest * (hollow ? 0.6 : 0.5);
          if (hollow) ctx.strokeRect(-inner / 2, -inner / 2, inner, inner);
          else ctx.fillRect(-edge / 2, -edge / 2, edge, edge);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
  };

  const stop = loop(step, { render });
  return () => {
    stop();
    events.abort();
  };
};

/** Rings of glowing squares that swell, spin and stream out of the centre like a tunnel. */
export function SquareVortex({
  color = "#12c8f4",
  glowColor = "#d6fbff",
  background = "#020d13",
  rings = 11,
  squares = 20,
  twist = 75,
  direction = "out",
  interactive = true,
  ...rest
}: SquareVortexProps) {
  const clock = useRef<VortexClock>({ flight: 0.52, wave: 0.2, drift: 0, eyeX: 0.1, eyeY: 0.3 });
  const ringCount = toInt(rings, 11, 4, 16);
  const squareCount = toInt(squares, 20, 8, 32);
  const twistValue = toNumber(twist, 75, -180, 180);

  return (
    <CanvasHost
      {...rest}
      setup={setupVortex}
      options={{
        color,
        glowColor,
        background,
        rings: ringCount,
        squares: squareCount,
        twist: twistValue,
        inward: direction === "in",
        interactive: Boolean(interactive),
        clock,
      }}
      // Everything that changes the picture: a paused component has to repaint as well.
      resetKey={[ringCount, squareCount, twistValue, color, glowColor, background].join("|")}
      followsPointer={Boolean(interactive)}
      defaultHeight={380}
      label="Rings of glowing squares streaming out of a vortex"
    />
  );
}
