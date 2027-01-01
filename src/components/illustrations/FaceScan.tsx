"use client";

import { type RefObject, useEffect, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import { useMotionPaused } from "../core/hooks";
import type { BaseProps, InteractiveProps, SpeedProps } from "../core/types";
import { clamp, toNumber } from "../core/utils";
import { buildFace, type Facet, facetNormal, type Vec3 } from "./FaceScanModel";
import {
  BOTTOM,
  barAt,
  bell,
  CAMERA,
  createPalette,
  dotSprite,
  FEATURES,
  FONT,
  featureWeights,
  LIGHT,
  mirror,
  pop,
  READINGS,
  smooth,
  TOP,
} from "./FaceScanParts";

export interface FaceScanProps extends BaseProps, SpeedProps, InteractiveProps {
  /** Colour of the dots, the triangles and the marks. @default "#62e8ff" */
  color?: string;
  /** Colour of the light bar and of everything it is touching. @default "#ff4fa3" */
  accentColor?: string;
  /** Colour behind the face. @default "#1b0f4d" */
  background?: string;
  /** Show the rulers, the depth readings and the status text. @default true */
  marks?: boolean;
  /** Status text while the bar is moving; a percentage follows it. @default "Scanning" */
  scanningText?: string;
  /** Status text once the whole face is a mesh. @default "Face mapped" */
  doneText?: string;
}

const COLOR = "#62e8ff";
const ACCENT = "#ff4fa3";
const BACKGROUND = "#1b0f4d";

interface FaceScanOptions {
  color: string;
  accentColor: string;
  background: string;
  marks: boolean;
  scanningText: string;
  doneText: string;
  interactive: boolean;
  /** Receives a function that repaints the current frame, for prop changes while stopped. */
  repaint: RefObject<(() => void) | null>;
}

const setupFaceScan: CanvasSetup<FaceScanOptions> = ({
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
  const fontSize = clamp(Math.min(h * 0.034, w * 0.046), 11, 19);
  const footer = options().marks ? fontSize * 2.8 : 0;
  // Without the line of text the chin and the bar need some air below them.
  const unit = Math.min((h - footer) / (footer ? 2.62 : 2.84), w / 2.5);
  const cx = w / 2;
  const cy = (h - footer) / 2 + unit * 0.08;
  // Small faces get fewer dots, so they stay separate dots.
  const spacing = clamp(6.2 / unit, 0.043, 0.085);
  const { vertices, facets, cloud } = buildFace(spacing);
  const features = featureWeights(
    vertices,
    cloud.map(({ position }) => position),
  );
  const dotSize = spacing * unit * 0.48;
  const hasReadings = w / 2 - unit * 1.12 > fontSize * 7;

  const turned: Vec3[] = vertices.map(() => [0, 0, 0]);
  const screen = vertices.map(() => ({ x: 0, y: 0 }));
  const order = facets.map((facet) => ({ facet, depth: 0, normal: [0, 0, 1] as Vec3 }));

  const readable = createPalette(ctx);
  const colors = () => {
    const { color, accentColor, background } = options();
    return {
      color: readable(color, COLOR),
      accentColor: readable(accentColor, ACCENT),
      background: readable(background, BACKGROUND),
    };
  };
  const coolDot = dotSprite(dotSize * dpr);
  const hotDot = dotSprite(dotSize * dpr);

  let tick = 0;
  let yaw = 0;
  let pitch = 0;
  let aim: { x: number; y: number } | null = null;

  let sinYaw = 0;
  let cosYaw = 1;
  let sinPitch = 0;
  let cosPitch = 1;
  const turn = ([x, y, z]: Vec3, out: Vec3) => {
    // The mask turns about an axis behind it, like a head on a neck.
    const depth = z - 0.1;
    const tx = x * cosYaw + depth * sinYaw;
    const tz = depth * cosYaw - x * sinYaw;
    out[0] = tx;
    out[1] = y * cosPitch + tz * sinPitch;
    out[2] = tz * cosPitch - y * sinPitch;
  };
  const project = (point: Vec3, out: { x: number; y: number }) => {
    const scale = (unit * CAMERA) / (CAMERA - point[2]);
    out.x = cx + point[0] * scale;
    out.y = cy + point[1] * scale;
  };
  const shade = (normal: Vec3) =>
    Math.max(0, normal[0] * LIGHT[0] + normal[1] * LIGHT[1] + normal[2] * LIGHT[2]);

  const step = () => {
    tick += 1;
    const sway = {
      x: Math.sin(tick * 0.0125 - 2.2) * 0.36,
      y: -0.04 + Math.sin(tick * 0.009) * 0.05,
    };
    const following = aim && options().interactive ? aim : null;
    const goal = following ? { x: following.x * 0.62, y: following.y * 0.32 } : sway;
    const ease = tick === 1 ? 1 : 0.07;
    yaw += (goal.x - yaw) * ease;
    pitch += (goal.y - pitch) * ease;
  };

  const drawBackdrop = (barY: number) => {
    const { background, color } = colors();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);

    const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(unit * 2.4, w * 0.5));
    halo.addColorStop(0, color);
    halo.addColorStop(1, "transparent");
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);

    // A dot grid on the wall: the row the bar passes lights up.
    const gap = clamp(unit * 0.17, 14, 30);
    const size = Math.max(1, unit * 0.011);
    ctx.fillStyle = color;
    for (let y = (h % gap) / 2; y < h; y += gap) {
      ctx.globalAlpha = 0.13 + 0.6 * bell(y - barY, gap * 1.1);
      ctx.beginPath();
      for (let x = (w % gap) / 2; x < w; x += gap) ctx.rect(x - size / 2, y - size / 2, size, size);
      ctx.fill();
    }
  };

  const drawMesh = (bar: number) => {
    const { background, color, accentColor } = colors();
    for (const item of order) {
      const [a, b, c] = item.facet;
      item.depth = turned[a]![2] + turned[b]![2] + turned[c]![2];
      item.normal = facetNormal(turned[a]!, turned[b]!, turned[c]!);
    }
    order.sort((first, second) => first.depth - second.depth);

    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(0.7, unit * 0.0065);
    for (const { facet, normal } of order) {
      if (normal[2] <= 0) continue;
      const [a, b, c] = facet;
      const middle = (vertices[a]![1] + vertices[b]![1] + vertices[c]![1]) / 3;
      const grown = (bar - middle + 0.03) / 0.2;
      if (grown <= 0) continue;
      const heat = bell(bar - middle - 0.05, 0.15);
      const size = pop(grown);
      const mx = (screen[a]!.x + screen[b]!.x + screen[c]!.x) / 3;
      const my = (screen[a]!.y + screen[b]!.y + screen[c]!.y) / 3;

      ctx.beginPath();
      for (const index of facet) {
        const point = screen[index]!;
        ctx.lineTo(mx + (point.x - mx) * size, my + (point.y - my) * size);
      }
      ctx.closePath();
      ctx.globalAlpha = smooth(grown);
      ctx.fillStyle = background;
      ctx.fill();
      ctx.globalAlpha = smooth(grown) * (0.06 + 0.72 * shade(normal) ** 1.7);
      ctx.fillStyle = color;
      ctx.fill();
      if (heat > 0.03) {
        ctx.globalAlpha = heat * 0.75;
        ctx.fillStyle = accentColor;
        ctx.fill();
      }
      ctx.globalAlpha = smooth(grown) * (0.55 + 0.45 * heat);
      ctx.strokeStyle = heat > 0.35 ? "#fff" : color;
      ctx.stroke();
    }

    ctx.lineCap = "round";
    ctx.strokeStyle = "#fff";
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = Math.max(1, unit * 0.014);
    ctx.beginPath();
    for (const chain of FEATURES) {
      for (const side of [0, 1]) {
        let drawing = false;
        for (const landmark of chain) {
          const index = side ? mirror(landmark) : landmark;
          const visible = vertices[index]![1] < bar - 0.08;
          const { x, y } = screen[index]!;
          if (visible && drawing) ctx.lineTo(x, y);
          else if (visible) ctx.moveTo(x, y);
          drawing = visible;
        }
      }
    }
    ctx.stroke();

    // The corners of the mesh stay visible as small knots.
    ctx.fillStyle = "#fff";
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    const knot = Math.max(0.8, unit * 0.0095);
    for (let i = 0; i < vertices.length; i += 1) {
      if (vertices[i]![1] > bar - 0.06) continue;
      const { x, y } = screen[i]!;
      ctx.moveTo(x + knot, y);
      ctx.arc(x, y, knot, 0, 7);
    }
    ctx.fill();
  };

  const point: Vec3 = [0, 0, 0];
  const facing: Vec3 = [0, 0, 0];
  const at = { x: 0, y: 0 };
  const drawCloud = (bar: number) => {
    const { color, accentColor } = colors();
    const cool = coolDot(color);
    const hot = hotDot(accentColor);
    for (let i = 0; i < cloud.length; i += 1) {
      const { position, normal } = cloud[i]!;
      const ahead = position[1] - bar;
      if (ahead < -0.07) continue;
      turn(normal, facing);
      // Undo the offset that turn() applies to positions.
      facing[0] += 0.1 * sinYaw;
      facing[2] += 0.1 * cosYaw * cosPitch;
      if (facing[2] < 0.05) continue;
      turn(position, point);
      project(point, at);
      const light = clamp(shade(facing) + 0.55 * features[i]!, 0, 0.999);
      const heat = bell(ahead - 0.03, 0.075);
      const radius =
        dotSize *
        (0.26 + 0.74 * light ** 1.5 + 0.3 * features[i]! + 0.45 * heat) *
        smooth((ahead + 0.07) / 0.07);
      ctx.globalAlpha = heat > 0.3 ? 1 : 0.38 + light * 0.62;
      ctx.drawImage(heat > 0.3 ? hot : cool, at.x - radius, at.y - radius, radius * 2, radius * 2);
    }
  };

  /** The bar as a laser on a wall: straight beside the face, bent by its relief across it. */
  const drawBar = (bar: number, wallY: number) => {
    const { accentColor } = colors();
    const line: Array<{ x: number; y: number; z: number }> = [];
    const cut = (ia: number, ib: number) => {
      const a = vertices[ia]!;
      const b = vertices[ib]!;
      if (a[1] < bar === b[1] < bar) return;
      const t = (bar - a[1]) / (b[1] - a[1]);
      turn([a[0] + (b[0] - a[0]) * t, bar, a[2] + (b[2] - a[2]) * t], point);
      project(point, at);
      line.push({ x: at.x, y: at.y, z: a[0] + (b[0] - a[0]) * t });
    };
    for (const [a, b, c] of facets as Facet[]) {
      cut(a, b);
      cut(b, c);
      cut(c, a);
    }
    line.sort((first, second) => first.z - second.z);

    const reach = Math.min(unit * 1.5, w * 0.49);

    ctx.globalCompositeOperation = "lighter";
    ctx.save();
    ctx.translate(cx, wallY);
    ctx.scale(1, 0.3);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, reach);
    glow.addColorStop(0, accentColor);
    glow.addColorStop(1, "transparent");
    ctx.fillStyle = glow;
    ctx.globalAlpha = 0.34;
    ctx.fillRect(-reach, -reach, reach * 2, reach * 2);
    ctx.restore();

    const fade = ctx.createLinearGradient(cx - reach, 0, cx + reach, 0);
    fade.addColorStop(0, "transparent");
    fade.addColorStop(0.16, accentColor);
    fade.addColorStop(0.84, accentColor);
    fade.addColorStop(1, "transparent");
    const trace = (half: number) => {
      const first = line[0];
      const last = line[line.length - 1];
      const step = unit * 0.05;
      ctx.beginPath();
      ctx.moveTo(cx - half, wallY);
      if (first) ctx.lineTo(first.x - step, wallY);
      for (const { x, y } of line) ctx.lineTo(x, y);
      if (last) ctx.lineTo(last.x + step, wallY);
      ctx.lineTo(cx + half, wallY);
    };
    trace(reach);
    ctx.lineCap = "round";
    ctx.strokeStyle = fade;
    for (const [width, alpha] of [
      [0.1, 0.16],
      [0.045, 0.34],
      [0.02, 0.9],
    ] as const) {
      ctx.globalAlpha = alpha;
      ctx.lineWidth = Math.max(1.2, unit * width);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 0.95;
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = Math.max(1, unit * 0.009);
    trace(reach * 0.72);
    ctx.stroke();
  };

  const drawMarks = (bar: number, barY: number, progress: number, done: boolean) => {
    const { color, accentColor } = colors();
    const { scanningText, doneText } = options();
    const edge = unit * 1.06;
    ctx.lineCap = "butt";

    // Rulers on both sides; the ticks stretch where the bar is.
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, unit * 0.007);
    for (let i = 0; i <= 48; i += 1) {
      const y = cy + unit * (-1.2 + i * 0.05);
      const near = bell(y - barY, unit * 0.14);
      const length = unit * ((i % 4 === 0 ? 0.065 : 0.035) + near * 0.09);
      ctx.globalAlpha = (i % 4 === 0 ? 0.6 : 0.3) + near * 0.4;
      ctx.beginPath();
      ctx.moveTo(cx - edge, y);
      ctx.lineTo(cx - edge - length, y);
      ctx.moveTo(cx + edge, y);
      ctx.lineTo(cx + edge + length, y);
      ctx.stroke();
    }

    ctx.textBaseline = "middle";
    if (hasReadings) {
      ctx.font = `600 ${fontSize}px ${FONT}`;
      for (const { vertex, side, y } of READINGS) {
        const source = vertices[vertex]!;
        const shown = smooth((bar - source[1] - 0.05) / 0.22);
        if (shown === 0) continue;
        const from = screen[vertex]!;
        const elbow = { x: cx + side * unit * 1.3, y: cy + y * unit };
        const end = elbow.x + side * fontSize * 1.1;
        ctx.globalAlpha = shown * 0.9;
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1, unit * 0.008);
        ctx.beginPath();
        ctx.arc(from.x, from.y, unit * 0.035, 0, 7);
        ctx.moveTo(from.x + (elbow.x - from.x) * 0.05, from.y + (elbow.y - from.y) * 0.05);
        ctx.lineTo(from.x + (elbow.x - from.x) * shown, from.y + (elbow.y - from.y) * shown);
        if (shown === 1) ctx.lineTo(end, elbow.y);
        ctx.stroke();
        ctx.globalAlpha = smooth(shown * 2 - 1);
        ctx.fillStyle = "#fff";
        ctx.textAlign = side > 0 ? "left" : "right";
        ctx.fillText(`z ${(source[2] * shown).toFixed(2)}`, end + side * fontSize * 0.5, elbow.y);
      }
    }

    const text = done ? doneText : `${scanningText} ${Math.round(progress * 100)}%`.trim();
    if (!text) return;
    ctx.font = `600 ${fontSize}px ${FONT}`;
    ctx.textAlign = "center";
    // Right under the face, also in tall boxes.
    const y = Math.min(h - footer * 0.4, cy + unit * 1.42 + fontSize);
    const room = w * 0.84;
    const half = Math.min(ctx.measureText(text).width, room) / 2;
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#fff";
    ctx.fillText(text, cx + fontSize * 0.6, y, room);
    ctx.fillStyle = done ? color : accentColor;
    ctx.beginPath();
    ctx.arc(cx - half - fontSize * 0.35, y, fontSize * 0.28, 0, 7);
    ctx.fill();
  };

  const render = () => {
    sinYaw = Math.sin(yaw);
    cosYaw = Math.cos(yaw);
    sinPitch = Math.sin(pitch);
    cosPitch = Math.cos(pitch);
    for (let i = 0; i < vertices.length; i += 1) {
      turn(vertices[i]!, turned[i]!);
      project(turned[i]!, screen[i]!);
    }
    const { progress, done } = barAt(tick);
    const bar = TOP + (BOTTOM - TOP) * progress;

    turn([0, bar, -0.12], point);
    project(point, at);
    const barY = at.y;

    drawBackdrop(barY);
    drawCloud(bar);
    drawMesh(bar);
    drawBar(bar, barY);
    if (options().marks) drawMarks(bar, barY, progress, done);
    ctx.globalAlpha = 1;
  };

  const events = new AbortController();
  const follow = (event: PointerEvent) => {
    const { x, y } = pointer(event);
    aim = { x: clamp((x / w) * 2 - 1, -1, 1), y: clamp((y / h) * 2 - 1, -1, 1) };
  };
  const release = () => {
    aim = null;
  };
  canvas.addEventListener("pointermove", follow, { signal: events.signal });
  canvas.addEventListener("pointerdown", follow, { signal: events.signal });
  canvas.addEventListener("pointerleave", release, { signal: events.signal });
  canvas.addEventListener("pointercancel", release, { signal: events.signal });

  const { repaint } = options();
  repaint.current = render;
  // A still picture is half scanned, so it shows both looks of the face.
  const stop = loop(step, { render, warmup: still ? 112 : 34 });
  return () => {
    stop();
    events.abort();
    repaint.current = null;
  };
};

/**
 * A glowing, made-up face turning slowly in the dark while a bar of light runs over its
 * relief: dots become a mesh of triangles behind the bar, and dots again on its way back.
 * Pure decoration: it recognises nobody and uses no camera.
 */
export function FaceScan({
  color = COLOR,
  accentColor = ACCENT,
  background = BACKGROUND,
  marks = true,
  scanningText = "Scanning",
  doneText = "Face mapped",
  interactive = true,
  speed,
  ...rest
}: FaceScanProps) {
  const speedValue = toNumber(speed, 1, 0, 4);
  const repaint = useRef<(() => void) | null>(null);
  const stopped = useMotionPaused(rest.paused, rest.respectReducedMotion) || speedValue === 0;
  const look = JSON.stringify([color, accentColor, background, scanningText, doneText]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `look` holds what changes the picture
  useEffect(() => {
    if (stopped) repaint.current?.();
  }, [stopped, look]);

  return (
    <CanvasHost
      {...rest}
      setup={setupFaceScan}
      options={{
        color,
        accentColor,
        background,
        marks: Boolean(marks),
        scanningText,
        doneText,
        interactive: Boolean(interactive),
        repaint,
      }}
      resetKey={marks ? "marks" : "bare"}
      speed={speedValue}
      followsPointer={Boolean(interactive)}
      defaultHeight={420}
      label="Abstract face made of dots and triangles, scanned by a bar of light"
    />
  );
}
