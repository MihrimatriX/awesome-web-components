import type { ReactElement } from "react";
import type { IconName } from "../core/icons";
import { clamp, type Point } from "../core/utils";

export interface DragDropSlotsItem {
  /** Value used in the order. Falls back to `label`, numbered when it repeats. */
  id?: string;
  /** Name of the block, read by screen readers. */
  label: string;
  /** Name of a built-in icon, or your own 1em-sized element. Without one the block is plain light. */
  icon?: IconName | ReactElement;
  /** Colour of this block's light. Falls back to the `color` prop. */
  color?: string;
}

/** What is in each slot, from the first to the last: an item id, or null for an empty slot. */
export type DragDropSlotsOrder = readonly (string | null)[];

export interface DragDropSlotsEvent {
  type: "lift" | "over" | "drop" | "swap" | "return";
  /** Label of the block that is moving. */
  label: string;
  /** Slot it is at now, counted from 1. */
  slot: number;
  /** Number of slots. */
  slots: number;
  /** Label of the block already in that slot. */
  other?: string;
}

export const describe = ({ type, label, slot, slots, other }: DragDropSlotsEvent) => {
  if (type === "lift") return `${label} picked up from slot ${slot} of ${slots}.`;
  if (type === "over") return `Slot ${slot} of ${slots}${other ? `, holds ${other}` : ", empty"}.`;
  if (type === "drop") return `${label} dropped in slot ${slot}.`;
  if (type === "swap") return `${label} dropped in slot ${slot}, ${other} took its place.`;
  return `${label} is back in slot ${slot}.`;
};

/** Where one block is, in px from its slot, and how fast it moves per step. */
export interface Body {
  slot: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  stretch: number;
  angle: number;
}

/** Items without an id may share a label, so a repeated one gets its number: "Box", "Box 2". */
export function uniqueIds(items: readonly DragDropSlotsItem[]): string[] {
  const seen = new Set<string>();
  return items.map((item) => {
    const base = item.id ?? item.label;
    let id = base;
    for (let copy = 2; seen.has(id); copy += 1) id = `${base} ${copy}`;
    seen.add(id);
    return id;
  });
}

/** Turns any `value` into one entry per slot that holds every item exactly once. */
export function arrange(ids: readonly string[], count: number, wanted?: DragDropSlotsOrder) {
  const order: (string | null)[] = Array.from({ length: count }, () => null);
  const left = new Set(ids);
  wanted?.slice(0, count).forEach((id, slot) => {
    if (id !== null && left.delete(id)) order[slot] = id;
  });
  const free = order.flatMap((id, slot) => (id === null ? [slot] : []));
  const rest = [...left];
  rest.forEach((id, index) => {
    order[free[Math.floor(((index + 0.5) * free.length) / rest.length)]!] = id;
  });
  return order;
}

/** Moves a block one step towards `to`. Returns false once it has come to rest there. */
export function springStep(body: Body, to: Point, cell: number, follows: boolean): boolean {
  // Close on the heels of the pointer, loose and bouncy on the way home.
  const pull = follows ? 0.34 : 0.14;
  const keep = follows ? 0.5 : 0.69;
  body.vx = (body.vx + (to.x - body.x) * pull) * keep;
  body.vy = (body.vy + (to.y - body.y) * pull) * keep;
  body.x += body.vx;
  body.y += body.vy;
  const speed = Math.hypot(body.vx, body.vy) / cell;
  body.stretch += (clamp(speed * 1.5, 0, 0.3) - body.stretch) * 0.3;
  // Below this the direction is noise and the block would twitch.
  if (speed > 0.012) body.angle = Math.atan2(body.vy, body.vx);
  const gap = Math.hypot(to.x - body.x, to.y - body.y) / cell;
  if (gap < 0.002 && speed < 0.002 && body.stretch < 0.002) {
    Object.assign(body, { x: to.x, y: to.y, vx: 0, vy: 0, stretch: 0 });
    return false;
  }
  return true;
}
