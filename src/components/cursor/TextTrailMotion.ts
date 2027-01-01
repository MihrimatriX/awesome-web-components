import type { RefObject } from "react";
import { clamp, TAU } from "../core/utils";

/** Distance between the dots of the backdrop, in px. Also used by the stylesheet. */
export const GRID = 22;
/** Steps one letter needs to turn over when the reading direction changes. */
const TURN_STEPS = 14;
/** Steps without input before the trail starts to swim on its own again. */
const IDLE_AFTER = 50;

export interface TrailOptions {
  elasticity: number;
  keepReadable: boolean;
  interactive: boolean;
}

interface Slot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Where the letter is drawn: the chain position plus the swimming wave. */
  drawX: number;
  drawY: number;
  /** True while this slot shows the sentence from its other end. */
  reversed: boolean;
  /** 0–1 while the slot turns over to the other reading direction. */
  turn: number;
}

export interface Trail {
  /** Re-reads the letters and sizes. `rebuild` lays the trail out on its resting curve again. */
  measure: (rebuild: boolean) => void;
  step: () => void;
  move: (event: PointerEvent) => void;
  release: () => void;
}

export function createTrail(stage: HTMLElement, options: RefObject<TrailOptions>): Trail {
  const light = stage.querySelector<HTMLElement>(".mxac-text-trail-light");
  const dots = stage.querySelector<HTMLElement>(".mxac-text-trail-dots");
  const headNode = stage.querySelector<HTMLElement>(".mxac-text-trail-head");
  let nodes: HTMLElement[] = [];
  let glyphs: string[] = [];
  let widths: number[] = [];
  let slots: Slot[] = [];
  let width = 1;
  let height = 1;
  let em = 16;

  const head = { x: 0, y: 0, vx: 0, vy: 0 };
  const target = { x: 0, y: 0 };
  let phase = Math.PI;
  let clock = 0;
  let following = false;
  let idleFor = IDLE_AFTER;
  let reversed = false;
  let sinceReversed = 1e4;

  /** A wide figure eight along the longer side of the box. */
  const curve = (t: number) => {
    const long = Math.sin(t);
    const short = Math.sin(t * 2);
    const padX = Math.min(width * 0.16, em * 3);
    const padY = Math.min(height * 0.2, em * 3);
    return width >= height
      ? {
          x: width / 2 + long * (width / 2 - padX),
          y: height / 2 + short * (height / 2 - padY) * 0.72,
        }
      : {
          x: width / 2 - short * (width / 2 - padX) * 0.8,
          y: height / 2 + long * (height / 2 - padY),
        };
  };

  /** Moves `distance` px along the curve, so the swim keeps an even pace in the bends. */
  const advance = (t: number, distance: number) => {
    const a = curve(t - 0.002);
    const b = curve(t + 0.002);
    const perRadian = Math.max(20, Math.hypot(b.x - a.x, b.y - a.y) / 0.004);
    return t + distance / perRadian;
  };

  const nearestPhase = (x: number, y: number) => {
    let nearest = Number.POSITIVE_INFINITY;
    let found = 0;
    for (let t = 0; t < TAU; t += 0.05) {
      const point = curve(t);
      const distance = Math.hypot(point.x - x, point.y - y);
      if (distance < nearest) {
        nearest = distance;
        found = t;
      }
    }
    return found;
  };

  const taper = (index: number) => 1 - 0.3 * (index / Math.max(1, slots.length - 1));
  const glyphAt = (index: number, flipped: boolean) => (flipped ? slots.length - 1 - index : index);

  /** Room between a slot and the one before it (slot 0 follows the head). */
  const gap = (index: number) => {
    const own = widths[glyphAt(index, slots[index]!.reversed)]! * taper(index);
    if (index === 0) return own / 2 + em * 0.7;
    const before = widths[glyphAt(index - 1, slots[index - 1]!.reversed)]! * taper(index - 1);
    return (own + before) / 2 + em * 0.16;
  };

  const showGlyph = (index: number) => {
    nodes[index]!.textContent = glyphs[glyphAt(index, slots[index]!.reversed)]!;
  };

  const draw = () => {
    const count = slots.length;
    for (let i = 0; i < count; i += 1) {
      const slot = slots[i]!;
      const before = i === 0 ? head : slots[i - 1]!;
      const dx = slot.x - before.x;
      const dy = slot.y - before.y;
      const length = Math.hypot(dx, dy) || 1;
      const wave = Math.sin(clock * 0.085 - i * 0.55) * em * 0.24 * Math.min(1, i / 5);
      slot.drawX = slot.x - (dy / length) * wave;
      slot.drawY = slot.y + (dx / length) * wave;
    }
    for (let i = 0; i < count; i += 1) {
      const slot = slots[i]!;
      const before = slots[Math.max(0, i - 1)]!;
      const after = slots[Math.min(count - 1, i + 1)]!;
      const angle =
        count > 1
          ? Math.atan2(after.drawY - before.drawY, after.drawX - before.drawX) +
            (slot.reversed ? Math.PI : 0)
          : 0;
      const size = taper(i);
      const squash = Math.max(0.1, Math.abs(Math.cos(slot.turn * Math.PI)));
      nodes[i]!.style.transform =
        `translate(${slot.drawX.toFixed(2)}px, ${slot.drawY.toFixed(2)}px) translate(-50%, -50%) ` +
        `rotate(${angle.toFixed(3)}rad) scale(${(size * squash).toFixed(3)}, ${size.toFixed(3)})`;
    }
    const at = `translate(${head.x.toFixed(2)}px, ${head.y.toFixed(2)}px)`;
    if (headNode) headNode.style.transform = at;
    if (light && dots) {
      light.style.transform = at;
      const shift = (value: number) => -((((value - 170) % GRID) + GRID) % GRID);
      // Cancels the light's own movement: its dots stay exactly on the grid's dots.
      dots.style.transform = `translate(${shift(head.x).toFixed(2)}px, ${shift(head.y).toFixed(2)}px)`;
    }
  };

  /** Places the letters from `first` on along the curve, with `start` as the head's place. */
  const lay = (start: number, first: number) => {
    let t = start;
    for (let i = 0; i < slots.length; i += 1) {
      const room = gap(i);
      for (let walked = 0; walked < room; walked += 4) t = advance(t, -Math.min(4, room - walked));
      if (i >= first) Object.assign(slots[i]!, curve(t));
    }
  };

  /** Lays the letters along the curve, centred on the box, first letter in front. */
  const settle = () => {
    reversed = false;
    sinceReversed = 1e4;
    let total = 0;
    for (let i = 0; i < slots.length; i += 1) {
      Object.assign(slots[i]!, { vx: 0, vy: 0, turn: 0, reversed: false });
      showGlyph(i);
      total += gap(i);
    }
    phase = Math.PI;
    for (let walked = 0; walked < total / 2; walked += 4) phase = advance(phase, 4);

    Object.assign(head, curve(phase), { vx: 0, vy: 0 });
    Object.assign(target, curve(phase));
    lay(phase, 0);
  };

  const measure = (rebuild: boolean) => {
    width = Math.max(1, stage.clientWidth);
    height = Math.max(1, stage.clientHeight);
    em = Number.parseFloat(getComputedStyle(stage).fontSize) || 16;
    nodes = Array.from(stage.querySelectorAll<HTMLElement>(".mxac-text-trail-letter"));
    glyphs = nodes.map((node) => node.dataset.glyph ?? "");
    nodes.forEach((node, index) => {
      node.textContent = glyphs[index]!;
    });
    widths = nodes.map((node) => node.offsetWidth);

    const known = slots.length;
    slots = nodes.map(
      (_, index) =>
        slots[index] ?? {
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          drawX: 0,
          drawY: 0,
          reversed,
          turn: 0,
        },
    );
    if (rebuild) settle();
    else {
      // Letters of a longer sentence join along the curve, not in a heap at the tail.
      if (nodes.length > known) lay(nearestPhase(head.x, head.y), known);
      slots.forEach((_, index) => {
        showGlyph(index);
      });
    }
    draw();
  };

  const swim = () => {
    phase = advance(phase, em * 0.085) % TAU;
    const goal = curve(phase);
    // Ease back to the curve instead of snapping to it after the pointer left.
    const dx = goal.x - target.x;
    const dy = goal.y - target.y;
    const pull = Math.min(1, (em * 0.24) / (Math.hypot(dx, dy) || 1));
    target.x += dx * pull;
    target.y += dy * pull;
  };

  const turnLetters = () => {
    const tail = slots.at(-1);
    if (!tail) return;
    const reach = (tail.x - head.x) / Math.max(em * 2, Math.min(width, slots.length * em * 0.75));
    const wanted = options.current.keepReadable
      ? reach < -0.22 || (reversed && reach < 0.22)
      : false;
    sinceReversed += 1;
    if (wanted !== reversed) {
      reversed = wanted;
      sinceReversed = 0;
    }
    for (let i = 0; i < slots.length; i += 1) {
      const slot = slots[i]!;
      if (slot.turn === 0 && (slot.reversed === reversed || sinceReversed < i * 1.8)) continue;
      const turn = slot.turn + 1 / TURN_STEPS;
      if (slot.turn < 0.5 && turn >= 0.5) {
        slot.reversed = !slot.reversed;
        showGlyph(i);
      }
      slot.turn = turn >= 1 ? 0 : turn;
    }
  };

  /** Nothing else pulls back a tail that was flung over the edge and came to rest there. */
  const stayInside = (slot: Slot) => {
    const overX = slot.x - clamp(slot.x, Math.min(em, width / 2), Math.max(width - em, width / 2));
    const overY =
      slot.y - clamp(slot.y, Math.min(em, height / 2), Math.max(height - em, height / 2));
    if (overX === 0 && overY === 0) return;
    // Pushed back and along the edge as well, or a chain pointing straight out would stay so.
    slot.x -= overX * 0.16 + (overY === 0 ? 0 : Math.sign(slot.x - width / 2) * em * 0.06);
    slot.y -= overY * 0.16 + (overX === 0 ? 0 : Math.sign(slot.y - height / 2) * em * 0.06);
  };

  const step = () => {
    clock += 1;
    if (!following || !options.current.interactive) {
      idleFor += 1;
      if (idleFor > IDLE_AFTER) swim();
    }
    head.vx = (head.vx + (target.x - head.x) * 0.16) * 0.62;
    head.vy = (head.vy + (target.y - head.y) * 0.16) * 0.62;
    head.x += head.vx;
    head.y += head.vy;

    const loose = options.current.elasticity;
    const pull = 0.62 - loose * 0.3;
    const keep = 0.34 + loose * 0.28;
    let before: { x: number; y: number } = head;
    let beforeLast: { x: number; y: number } | null = null;
    for (let i = 0; i < slots.length; i += 1) {
      const slot = slots[i]!;
      const room = gap(i);
      const dx = slot.x - before.x;
      const dy = slot.y - before.y;
      const length = Math.hypot(dx, dy) || 1;
      slot.vx = (slot.vx + (before.x + (dx / length) * room - slot.x) * pull) * keep;
      slot.vy = (slot.vy + (before.y + (dy / length) * room - slot.y) * pull) * keep;
      slot.x += slot.vx;
      slot.y += slot.vy;

      // A little stiffness: tight bends open again, so a hard turn leaves no knot or zigzag.
      if (beforeLast) {
        const alongX = before.x - beforeLast.x;
        const alongY = before.y - beforeLast.y;
        const along = Math.hypot(alongX, alongY) || 1;
        const outX = slot.x - before.x;
        const outY = slot.y - before.y;
        const straight = (alongX * outX + alongY * outY) / (along * (Math.hypot(outX, outY) || 1));
        const unbend = Math.min(0.2, Math.max(0, 0.9 - straight) * 0.3);
        slot.x += (before.x + (alongX / along) * room - slot.x) * unbend;
        slot.y += (before.y + (alongY / along) * room - slot.y) * unbend;
      }

      // A hard flick may stretch the chain, never tear it.
      const nextX = slot.x - before.x;
      const nextY = slot.y - before.y;
      const reach = Math.hypot(nextX, nextY) || 1;
      const limit = clamp(reach, room * 0.7, room * (1.5 + loose * 1.6)) / reach;
      slot.x = before.x + nextX * limit;
      slot.y = before.y + nextY * limit;
      stayInside(slot);
      beforeLast = before;
      before = slot;
    }
    turnLetters();
    draw();
  };

  return {
    measure,
    step,
    move: (event) => {
      if (!options.current.interactive) return;
      const rect = stage.getBoundingClientRect();
      target.x = ((event.clientX - rect.left) / (rect.width || 1)) * width;
      target.y = ((event.clientY - rect.top) / (rect.height || 1)) * height;
      following = true;
    },
    release: () => {
      if (!following) return;
      following = false;
      idleFor = 0;
      phase = nearestPhase(head.x, head.y);
    },
  };
}
