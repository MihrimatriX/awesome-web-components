import { clamp, type Point } from "../core/utils";

/** Mutable state of one button. Positions are offsets from its resting place, in pixels. */
export interface MagneticBody {
  button: HTMLElement;
  label: HTMLElement;
  fill: HTMLElement;
  threads: SVGPathElement;
  /** Resting centre inside the stage, and half the size. */
  cx: number;
  cy: number;
  halfW: number;
  halfH: number;
  /** One em of the stage: the unit all distances grow with. */
  em: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** How far the label runs ahead of the button. */
  lx: number;
  ly: number;
  lvx: number;
  lvy: number;
  anchors: readonly Anchor[];
  /** The automatic magnet holds this button open. */
  held: boolean;
}

interface Anchor extends Point {
  /** Outward direction. */
  nx: number;
  ny: number;
}

/** Distance between a button and the ring it hangs in, in em. Matches the stylesheet. */
const RING_GAP = 0.62;
/** Longest way a button can be pulled, in em. */
const MAX_PULL = 1.5;
const THREAD_SPACING = 1.15;

/** Evenly spaced points on the outline of a pill (a circle when it is as wide as high). */
function outlineAnchors(halfW: number, halfH: number, spacing: number): Anchor[] {
  const radius = Math.min(halfW, halfH);
  const straight = (halfW - radius) * 2;
  const arc = Math.PI * radius;
  const length = 2 * (straight + arc);
  const count = Math.max(8, Math.round(length / spacing / 2) * 2);
  return Array.from({ length: count }, (_, index) => {
    let at = ((index + 0.5) / count) * length;
    if (at < straight) return { x: at - straight / 2, y: -radius, nx: 0, ny: -1 };
    at -= straight;
    const right = at < arc;
    if (!right) {
      at -= arc;
      if (at < straight) return { x: straight / 2 - at, y: radius, nx: 0, ny: 1 };
      at -= straight;
    }
    const angle = (right ? -0.5 : 0.5) * Math.PI + at / radius;
    const nx = Math.cos(angle);
    const ny = Math.sin(angle);
    return { x: ((right ? 1 : -1) * straight) / 2 + nx * radius, y: ny * radius, nx, ny };
  });
}

/** Reads the resting places. Call again after every change of size or content. */
export function measureBodies(
  stage: HTMLElement,
  previous: readonly MagneticBody[],
): MagneticBody[] {
  const box = stage.getBoundingClientRect();
  // A page may show the component scaled; work in its own pixels.
  const scale = stage.offsetWidth / Math.max(1, box.width) || 1;
  const em = Number.parseFloat(getComputedStyle(stage).fontSize) || 16;
  const cells = Array.from(stage.querySelectorAll<HTMLElement>("[data-magnetic-cell]"));
  return cells.flatMap((cell, index) => {
    const button = cell.querySelector<HTMLElement>(".mxac-magnetic-buttons-body");
    const label = cell.querySelector<HTMLElement>(".mxac-magnetic-buttons-label");
    const fill = cell.querySelector<HTMLElement>(".mxac-magnetic-buttons-fill");
    const threads = cell.querySelector<SVGPathElement>(".mxac-magnetic-buttons-threads path");
    if (!button || !label || !fill || !threads) return [];
    const rect = cell.getBoundingClientRect();
    const halfW = (rect.width * scale) / 2;
    const halfH = (rect.height * scale) / 2;
    fill.style.setProperty(
      "--mxac-magnetic-buttons-disc",
      `${Math.ceil(Math.hypot(halfW, halfH) * 2.1)}px`,
    );
    const old = previous[index]?.button === button ? previous[index] : undefined;
    const body: MagneticBody = {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      lx: 0,
      ly: 0,
      lvx: 0,
      lvy: 0,
      held: false,
      ...old,
      button,
      label,
      fill,
      threads,
      cx: (rect.left - box.left) * scale + halfW,
      cy: (rect.top - box.top) * scale + halfH,
      halfW,
      halfH,
      em,
      anchors: outlineAnchors(halfW, halfH, em * THREAD_SPACING),
    };
    // The parking place was worked out for the old size: in a larger button it would show.
    if (!button.hasAttribute("data-open")) {
      fill.style.transition = "none";
      fill.style.transform = "";
      fill.getBoundingClientRect();
      fill.style.transition = "";
    }
    draw(body);
    return [body];
  });
}

/** Closest point of the outline to `point` (relative to the button's centre) and the way out there. */
function edgeAt(body: MagneticBody, point: Point): { normal: Point; distance: number } {
  const radius = Math.min(body.halfW, body.halfH);
  const spineX = clamp(point.x, radius - body.halfW, body.halfW - radius);
  const spineY = clamp(point.y, radius - body.halfH, body.halfH - radius);
  const dx = point.x - spineX;
  const dy = point.y - spineY;
  const length = Math.hypot(dx, dy);
  const normal = length > 0.01 ? { x: dx / length, y: dy / length } : { x: 0, y: -1 };
  return { normal, distance: length - radius };
}

/** Where the disc waits so that it touches the outline exactly where `point` crosses it. */
function parked(body: MagneticBody, point: Point): string {
  const { normal, distance } = edgeAt(body, point);
  const reach = Math.hypot(body.halfW, body.halfH) * 1.06 - distance;
  return `translate(${(point.x + normal.x * reach).toFixed(1)}px, ${(point.y + normal.y * reach).toFixed(1)}px)`;
}

/** Floods the button from the side `point` comes from. */
export function openFrom(body: MagneticBody, point: Point): void {
  if (body.button.hasAttribute("data-open")) return;
  const { fill } = body;
  const face = body.button.getBoundingClientRect();
  const disc = fill.getBoundingClientRect();
  // Still draining from the last visit: turn round from there instead of jumping.
  const gap = Math.hypot(
    disc.left + disc.width / 2 - face.left - face.width / 2,
    disc.top + disc.height / 2 - face.top - face.height / 2,
  );
  if (gap > disc.width * 0.42) {
    fill.style.transition = "none";
    fill.style.transform = parked(body, point);
    fill.getBoundingClientRect();
    fill.style.transition = "";
  }
  fill.style.transform = "translate(0px, 0px)";
  body.button.setAttribute("data-open", "");
}

/** Lets the colour run out on the side `point` leaves by. */
export function closeTo(body: MagneticBody, point: Point): void {
  if (!body.button.hasAttribute("data-open")) return;
  body.button.removeAttribute("data-open");
  body.fill.style.transform = parked(body, point);
}

/** True while `pointer` (stage pixels) is over the button where it is right now. */
export function covers(body: MagneticBody, pointer: Point): boolean {
  return (
    edgeAt(body, { x: pointer.x - body.cx - body.x, y: pointer.y - body.cy - body.y }).distance < 0
  );
}

/** One spring step towards `pointer`, or home when there is none. Draws only when it moved. */
export function stepBody(
  body: MagneticBody,
  pointer: Point | null,
  strength: number,
  reach: number,
): void {
  let tx = 0;
  let ty = 0;
  if (pointer && strength > 0) {
    const dx = pointer.x - body.cx;
    const dy = pointer.y - body.cy;
    const { distance } = edgeAt(body, { x: dx, y: dy });
    const near = clamp(1 - distance / Math.max(1, reach * body.em), 0, 1);
    const pull = strength * near * near * (3 - 2 * near);
    const length = Math.hypot(dx, dy) * pull;
    if (length > 0.01) {
      // Soft stop: the further out, the harder the threads hold.
      const max = body.em * MAX_PULL;
      const eased = max * Math.tanh(length / max);
      tx = (dx * pull * eased) / length;
      ty = (dy * pull * eased) / length;
    }
  }
  body.vx += (tx - body.x) * 0.085 - body.vx * 0.17;
  body.vy += (ty - body.y) * 0.085 - body.vy * 0.17;
  // The label runs a little further and answers a little later.
  body.lvx += (body.x * 0.38 - body.lx) * 0.07 - body.lvx * 0.2;
  body.lvy += (body.y * 0.38 - body.ly) * 0.07 - body.lvy * 0.2;
  const busy =
    Math.abs(body.vx) + Math.abs(body.vy) + Math.abs(body.lvx) + Math.abs(body.lvy) > 0.012 ||
    Math.abs(tx - body.x) + Math.abs(ty - body.y) > 0.05;
  if (!busy) {
    if (tx !== 0 || ty !== 0 || (body.x === 0 && body.y === 0)) return;
    settle(body);
    return;
  }
  body.x += body.vx;
  body.y += body.vy;
  body.lx += body.lvx;
  body.ly += body.lvy;
  draw(body);
}

/** Puts the button back in the middle of its ring at once. */
export function settle(body: MagneticBody): void {
  body.x = body.y = body.vx = body.vy = 0;
  body.lx = body.ly = body.lvx = body.lvy = 0;
  draw(body);
}

function draw(body: MagneticBody): void {
  const { x, y, em, halfW, halfH } = body;
  body.button.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
  body.label.style.transform = `translate(${body.lx.toFixed(2)}px, ${body.ly.toFixed(2)}px)`;
  const gap = (RING_GAP - 0.05) * em;
  let path = "";
  for (let index = 0; index < body.anchors.length; index += 1) {
    const anchor = body.anchors[index]!;
    const ringX = halfW + anchor.x + anchor.nx * gap;
    const ringY = halfH + anchor.y + anchor.ny * gap;
    const endX = halfW + anchor.x + x - anchor.nx * em * 0.2;
    const endY = halfH + anchor.y + y - anchor.ny * em * 0.2;
    // A thread that got more room than it is long goes slack and bows to the side.
    const length = Math.hypot(endX - ringX, endY - ringY);
    const slack = Math.max(0, gap + em * 0.2 - length) * (index % 2 ? 0.8 : -0.8);
    const midX = (ringX + endX) / 2 - anchor.ny * slack;
    const midY = (ringY + endY) / 2 + anchor.nx * slack;
    path += `M${ringX.toFixed(1)} ${ringY.toFixed(1)}Q${midX.toFixed(1)} ${midY.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`;
  }
  body.threads.setAttribute("d", path);
}

const TRAVEL = 46;
const HOLD = 74;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * Spot next to a button from where the magnet pulls it: above or below, towards the open edge
 * of the stage if it can, so the magnet does not lie on the label of a neighbour.
 */
function spot(bodies: readonly MagneticBody[], index: number, height: number) {
  const body = bodies[index]!;
  let above = body.cy - body.halfH;
  let below = height - body.cy - body.halfH;
  let crowdedAbove = false;
  let crowdedBelow = false;
  for (const other of bodies) {
    if (other === body || Math.abs(other.cx - body.cx) > other.halfW + body.halfW) continue;
    if (other.cy < body.cy - 1) {
      crowdedAbove = true;
      above = Math.min(above, body.cy - body.halfH - other.cy - other.halfH);
    }
    if (other.cy > body.cy + 1) {
      crowdedBelow = true;
      below = Math.min(below, other.cy - other.halfH - body.cy - body.halfH);
    }
  }
  if (crowdedAbove && !crowdedBelow) below += body.em * 3;
  if (crowdedBelow && !crowdedAbove) above += body.em * 3;
  const even = Math.abs(above - below) < body.em;
  const side = (even ? index % 2 === 0 : above > below) ? -1 : 1;
  const lean = index % 2 === 0 ? 1 : -1;
  const radius = Math.min(body.halfW, body.halfH);
  return {
    x: body.cx + lean * ((body.halfW - radius) * 0.84 + radius * 0.3),
    y: body.cy + side * (body.halfH + body.em * 0.62),
    side,
    angle: side < 0 ? 180 - lean * -16 : lean * -16,
  };
}

export interface MagnetPose extends Point {
  angle: number;
  /** 0 on the stage, 1 at the top of a jump over the buttons; a lifted magnet pulls nothing. */
  lift: number;
}

/** Position of the demo magnet's poles after `time` steps of its tour past all buttons. */
export function magnetPose(
  bodies: readonly MagneticBody[],
  time: number,
  height: number,
): MagnetPose | null {
  const count = bodies.length;
  if (count === 0) return null;
  const visit = Math.floor(time / (TRAVEL + HOLD));
  const within = time - visit * (TRAVEL + HOLD);
  const from = spot(bodies, visit % count, height);
  const sway = Math.sin(time * 0.06) * bodies[0]!.em * 0.22;
  if (within < HOLD || count === 1) {
    // A single button is let go now and then, so its spring can be seen.
    const away =
      count === 1
        ? ease(clamp((within - HOLD) / 14, 0, 1)) - ease(clamp((within - 100) / 20, 0, 1))
        : 0;
    return {
      x: from.x + sway,
      y: from.y + from.side * away * bodies[0]!.em * 4,
      angle: from.angle,
      lift: 0,
    };
  }
  const to = spot(bodies, (visit + 1) % count, height);
  const t = ease((within - HOLD) / TRAVEL);
  return {
    x: from.x + sway + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t,
    angle: from.angle + (to.angle - from.angle) * t,
    lift: from.side === to.side ? 0 : Math.sin(Math.PI * t),
  };
}
