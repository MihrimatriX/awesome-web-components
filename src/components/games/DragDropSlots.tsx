"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import { Icon } from "../core/icons";
import type { BaseProps } from "../core/types";
import { clamp, type Point, toInt } from "../core/utils";
import {
  arrange,
  type Body,
  type DragDropSlotsEvent,
  type DragDropSlotsItem,
  type DragDropSlotsOrder,
  describe,
  springStep,
  uniqueIds,
} from "./DragDropSlotsModel";
import { dragDropSlotsStyles } from "./DragDropSlotsStyles";

export type { DragDropSlotsEvent, DragDropSlotsItem, DragDropSlotsOrder };

export interface DragDropSlotsProps extends Omit<BaseProps, "onChange" | "defaultValue"> {
  /** Number of slots, 2 to 10. Never fewer than there are blocks. @default 5 */
  slots?: number;
  /** The blocks. */
  items?: readonly DragDropSlotsItem[];
  /** What each slot holds when you control it. */
  value?: DragDropSlotsOrder;
  /** What each slot holds at first. Blocks you leave out are spread over the free slots. */
  defaultValue?: DragDropSlotsOrder;
  /** Called with the new content of all slots after a block changed place. */
  onChange?: (order: (string | null)[]) => void;
  /** Let a block trade places with the one it lands on. When false, full slots refuse it. @default true */
  swap?: boolean;
  /** Light of the blocks without a colour of their own. @default "#35f08a" */
  color?: string;
  /** Colour of the dark room. @default "#16241d" */
  background?: string;
  /** Move the blocks around until someone points at, touches or focuses them. @default false */
  autoPlay?: boolean;
  /** Writes the screen reader messages, for example in another language. */
  announce?: (event: DragDropSlotsEvent) => string;
  /** Read by screen readers on every block. */
  instructions?: string;
}

const DEFAULT_ITEMS: readonly DragDropSlotsItem[] = [
  { label: "Power", icon: "bolt" },
  { label: "Music", icon: "music", color: "#3fd0ff" },
  { label: "Light", icon: "sun", color: "#ffc63f" },
];

const AUTO_PLAY_MS = 620;
const PREFIX = "--mxac-drag-drop-slots";

interface Active {
  id: string;
  /** Slot that would take the block now; null sends it home. */
  target: number | null;
  /** `drag` follows the pointer, `held` was picked up by a key or a tap. */
  mode: "drag" | "held";
}

interface Press {
  id: string;
  startX: number;
  startY: number;
  /** From the block's centre to the pointer. */
  grabX: number;
  grabY: number;
  /** Wanted centre of the block inside the track. */
  at: Point;
  moving: boolean;
}

/** A tray of slots with glowing blocks: drag one and it stretches, lights the slot below it and springs into place. */
export function DragDropSlots({
  slots = 5,
  items = DEFAULT_ITEMS,
  value,
  defaultValue,
  onChange,
  swap = true,
  color = "#35f08a",
  background = "#16241d",
  autoPlay = false,
  announce = describe,
  instructions = "Press Space to pick up, arrow keys to move, Space to drop, Escape to cancel.",
  paused,
  respectReducedMotion,
  ...rest
}: DragDropSlotsProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const ids = uniqueIds(items);
  const count = Math.max(toInt(slots, 5, 2, 10), ids.length);
  const [inner, setInner] = useState(defaultValue);
  const order = arrange(ids, count, value ?? inner);
  const helpId = useId();

  const [active, setActive] = useState<Active | null>(null);
  const [message, setMessage] = useState("");
  const [landed, setLanded] = useState({ slot: -1, times: 0 });
  const [touched, setTouched] = useState(false);
  const [moving, setMoving] = useState(false);

  /** The block that has to make room: it moves into the slot the other one leaves. */
  const yielding =
    active && active.target !== null && order[active.target] !== active.id
      ? order[active.target]
      : null;

  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const blockRefs = useRef(new Map<string, HTMLElement>());
  const bodies = useRef(new Map<string, Body>());
  const pressRef = useRef<Press | null>(null);
  const draggedRef = useRef(false);
  const layerRef = useRef(1);
  const geometry = useRef({ cell: 1, pitch: 1, down: false });

  const itemOf = (id: string | null) => (id === null ? undefined : items[ids.indexOf(id)]);
  const labelOf = (id: string) => itemOf(id)?.label ?? "";
  const colorOf = (id: string | null) => itemOf(id)?.color ?? color;
  const tell = (type: DragDropSlotsEvent["type"], id: string, slot: number, other?: string) =>
    setMessage(announce({ type, label: labelOf(id), slot: slot + 1, slots: count, other }));

  const measure = () => {
    const track = trackRef.current;
    if (!track) return;
    const { clientWidth: w, clientHeight: h } = track;
    const cell = Math.max(1, Math.min(w, h));
    geometry.current = { cell, pitch: (Math.max(w, h) - cell) / (count - 1), down: h > w };
  };

  const slotOffset = (slot: number): Point => {
    const { pitch, down } = geometry.current;
    return down ? { x: 0, y: slot * pitch } : { x: slot * pitch, y: 0 };
  };

  const draw = (id: string, body: Body) => {
    const node = blockRefs.current.get(id);
    if (!node) return;
    const { x, y, stretch, angle } = body;
    const turn = angle.toFixed(3);
    node.style.transform =
      x || y || stretch
        ? `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${turn}rad) scale(${(1 + stretch).toFixed(4)}, ${(1 - stretch * 0.62).toFixed(4)}) rotate(${-turn}rad)`
        : "";
  };

  /** Where a block wants to be, in px from its own slot. */
  const goal = (id: string, body: Body): Point => {
    const home = slotOffset(body.slot);
    const press = pressRef.current;
    if (press?.moving && press.id === id) {
      return { x: press.at.x - home.x, y: press.at.y - home.y };
    }
    if (active?.id === id && active.mode === "held") {
      const over = slotOffset(active.target ?? body.slot);
      const lift = geometry.current.cell * 0.2;
      return geometry.current.down
        ? { x: lift, y: over.y - home.y }
        : { x: over.x - home.x, y: -lift };
    }
    if (active && yielding === id) {
      const freed = slotOffset(order.indexOf(active.id));
      return { x: freed.x - home.x, y: freed.y - home.y };
    }
    return { x: 0, y: 0 };
  };

  const step = () => {
    let busy = false;
    const { cell } = geometry.current;
    for (const [id, body] of bodies.current) {
      const to = goal(id, body);
      const press = pressRef.current;
      const follows = Boolean(press?.moving && press.id === id);
      if (springStep(body, to, cell, follows)) busy = true;
      draw(id, body);
    }
    if (!busy) setMoving(false);
  };
  useVisibleLoop(trackRef, step, { moving: moving && !stopped });

  /** Starts the springs, or goes straight to the goal when nothing may move by itself. */
  const settle = () => {
    if (!stopped) {
      setMoving(true);
      return;
    }
    for (const [id, body] of bodies.current) {
      Object.assign(body, goal(id, body), { vx: 0, vy: 0, stretch: 0 });
      draw(id, body);
    }
  };

  // A block that got a new slot keeps its place on screen and springs over from there.
  const orderKey = JSON.stringify(order);
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when a block has a new goal
  useLayoutEffect(() => {
    measure();
    let changed = false;
    if (pressRef.current && !ids.includes(pressRef.current.id)) pressRef.current = null;
    if (active && !ids.includes(active.id)) setActive(null);
    for (const id of bodies.current.keys()) if (!ids.includes(id)) bodies.current.delete(id);
    order.forEach((id, slot) => {
      if (id === null) return;
      const body = bodies.current.get(id);
      if (!body) {
        bodies.current.set(id, { slot, x: 0, y: 0, vx: 0, vy: 0, stretch: 0, angle: 0 });
      } else if (body.slot !== slot) {
        const from = slotOffset(body.slot);
        const to = slotOffset(slot);
        body.x += from.x - to.x;
        body.y += from.y - to.y;
        body.slot = slot;
        changed = true;
        draw(id, body);
      }
    });
    if (changed || active || moving || stopped) settle();
  }, [orderKey, count, active?.id, active?.target, active?.mode, stopped]);

  // A block that is held or on its way is placed in px, so a new box size gives it a new goal.
  const handleResize = useLatest(() => {
    measure();
    if (active || moving) settle();
  });
  useEffect(() => {
    const observer = new ResizeObserver(() => handleResize.current());
    if (trackRef.current) observer.observe(trackRef.current);
    return () => observer.disconnect();
  }, [handleResize]);

  const raise = (id: string) => {
    const place = blockRefs.current.get(id)?.parentElement;
    layerRef.current += 1;
    if (place) place.style.zIndex = String(layerRef.current);
  };

  /** Ends a move. A target that cannot take the block sends it home. */
  const drop = (id: string, target: number | null) => {
    const from = order.indexOf(id);
    const other = target === null ? null : order[target];
    setActive(null);
    settle();
    if (target === null || target === from || (other && !swap)) {
      tell("return", id, from);
      return;
    }
    const next = [...order];
    next[from] = other ?? null;
    next[target] = id;
    setInner(next);
    setLanded((old) => ({ slot: target, times: old.times + 1 }));
    tell(other ? "swap" : "drop", id, target, other ? labelOf(other) : undefined);
    onChange?.(next);
  };

  // The demo picks a block up, carries it over and drops it, one stage per tick.
  const playNext = useLatest((tick: number) => {
    const turn = Math.floor(tick / 4);
    if (tick % 4 === 0) {
      const id = order.filter((entry) => entry !== null)[turn % Math.max(1, ids.length)];
      if (!id) return;
      measure();
      raise(id);
      setActive({ id, target: order.indexOf(id), mode: "held" });
    } else if (tick % 4 === 1 && active) {
      const from = order.indexOf(active.id);
      const open = order.flatMap((id, slot) => (slot !== from && (swap || !id) ? [slot] : []));
      // Steps of 2 through the open slots give long and short trips in turn.
      if (open.length) setActive({ ...active, target: open[(turn * 2 + 1) % open.length]! });
    } else if (tick % 4 === 2 && active) {
      drop(active.id, active.target);
    }
  });
  const playing = autoPlay && !touched && !stopped;
  useEffect(() => {
    if (!playing) return undefined;
    let tick = 0;
    const timer = setInterval(() => {
      if (trackRef.current?.closest("[data-mxac-offscreen]")) return;
      playNext.current(tick);
      tick += 1;
    }, AUTO_PLAY_MS);
    return () => {
      clearInterval(timer);
      setActive(null);
    };
  }, [playing, playNext]);

  /** The slot under a point in the track, or null when it is too far from all of them. */
  const slotAt = ({ x, y }: Point): number | null => {
    const { cell, pitch, down } = geometry.current;
    const [along, across] = down ? [y, x] : [x, y];
    const slot = clamp(Math.round(along / pitch), 0, count - 1);
    const reach = cell * 0.85;
    return Math.abs(along - slot * pitch) > reach || Math.abs(across) > reach ? null : slot;
  };

  /** Top left corner of a block whose centre is at the pointer, inside the track. */
  const toTrack = (event: MouseEvent): Point => {
    const box = trackRef.current!.getBoundingClientRect();
    const half = geometry.current.cell / 2;
    return { x: event.clientX - box.left - half, y: event.clientY - box.top - half };
  };

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>, id: string) => {
    if (event.button !== 0 || !event.isPrimary || pressRef.current) return;
    draggedRef.current = false;
    measure();
    const point = toTrack(event);
    const home = slotOffset(order.indexOf(id));
    event.currentTarget.setPointerCapture(event.pointerId);
    pressRef.current = {
      id,
      startX: event.clientX,
      startY: event.clientY,
      grabX: point.x - home.x,
      grabY: point.y - home.y,
      at: home,
      moving: false,
    };
  };

  const handlePointerMove = (event: PointerEvent) => {
    const press = pressRef.current;
    if (!press) return;
    if (!press.moving) {
      const far = Math.hypot(event.clientX - press.startX, event.clientY - press.startY);
      if (far < 5) return;
      press.moving = true;
      draggedRef.current = true;
      raise(press.id);
      tell("lift", press.id, order.indexOf(press.id));
    }
    const point = toTrack(event);
    // The block never leaves the box: it would be cut off at the edge.
    const box = trackRef.current!.getBoundingClientRect();
    const room = stageRef.current!.getBoundingClientRect();
    const { cell } = geometry.current;
    press.at = {
      x: clamp(point.x - press.grabX, room.left - box.left, room.right - box.left - cell),
      y: clamp(point.y - press.grabY, room.top - box.top, room.bottom - box.top - cell),
    };
    const near = slotAt(press.at);
    const taken = near !== null && order[near] !== null && order[near] !== press.id;
    const target = taken && !swap ? null : near;
    setActive((old) =>
      old?.id === press.id && old.target === target && old.mode === "drag"
        ? old
        : { id: press.id, target, mode: "drag" },
    );
    settle();
  };

  const endPress = (commit: boolean) => {
    const press = pressRef.current;
    if (!press) return;
    pressRef.current = null;
    if (press.moving) drop(press.id, commit && active?.mode === "drag" ? active.target : null);
  };

  /** Enter, Space, a tap or a click without a drag. */
  const handleClick = (id: string) => {
    if (draggedRef.current) {
      draggedRef.current = false;
      return;
    }
    if (active?.mode === "held") {
      drop(active.id, active.id === id ? active.target : order.indexOf(id));
      return;
    }
    measure();
    raise(id);
    setActive({ id, target: order.indexOf(id), mode: "held" });
    tell("lift", id, order.indexOf(id));
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (!active) return;
    if (event.key === "Escape") {
      event.preventDefault();
      pressRef.current = null;
      drop(active.id, null);
      return;
    }
    if (active.mode !== "held") return;
    const from = active.target ?? 0;
    const moves: Record<string, [start: number, way: number]> = {
      ArrowRight: [from + 1, 1],
      ArrowDown: [from + 1, 1],
      ArrowLeft: [from - 1, -1],
      ArrowUp: [from - 1, -1],
      Home: [0, 1],
      End: [count - 1, -1],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    let [slot, way] = move;
    // Without swapping, full slots are stepped over.
    while (!swap && order[slot] && order[slot] !== active.id) slot += way;
    if (slot < 0 || slot >= count || slot === from) return;
    const other = order[slot];
    setActive({ ...active, target: slot });
    tell("over", active.id, slot, other && other !== active.id ? labelOf(other) : undefined);
  };

  /** A tap on the tray takes a held block there; a tap beside it puts the block back. */
  const handleStageClick = (event: MouseEvent) => {
    if (active?.mode !== "held" || (event.target as Element).closest("button")) return;
    measure();
    drop(active.id, slotAt(toTrack(event)));
  };

  const stopAutoPlay = () => setTouched(true);
  return (
    <EffectRoot
      {...rest}
      defaultHeight={320}
      label="Drag and drop slots"
      defaultRole="group"
      styles={dragDropSlotsStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        [`${PREFIX}-color`]: color,
        [`${PREFIX}-background`]: background,
        [`${PREFIX}-count`]: count,
      }}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the keys go to the block inside that has the focus */}
      <div
        className="mxac-drag-drop-slots"
        ref={stageRef}
        onPointerEnter={stopAutoPlay}
        onPointerDown={stopAutoPlay}
        onFocus={stopAutoPlay}
        onKeyDown={handleKeyDown}
        onClick={handleStageClick}
        // Otherwise the press that chooses a slot would blur, and so cancel, the held block.
        onMouseDown={(event) => {
          if (active?.mode === "held") event.preventDefault();
        }}
      >
        <div className="mxac-drag-drop-slots-tray">
          <div className="mxac-drag-drop-slots-track" ref={trackRef}>
            {order.map((id, slot) => (
              <div
                className="mxac-drag-drop-slots-slot"
                key={slot}
                data-target={active?.target === slot}
                style={
                  {
                    [`${PREFIX}-at`]: slot,
                    [`${PREFIX}-light`]: colorOf(active?.id ?? id),
                  } as CSSProperties
                }
              >
                {landed.slot === slot && !stopped ? (
                  <span className="mxac-drag-drop-slots-ring" key={landed.times} />
                ) : null}
              </div>
            ))}
            {items.map((item, index) => {
              const id = ids[index]!;
              const slot = order.indexOf(id);
              const held = active?.id === id;
              return (
                <div
                  className="mxac-drag-drop-slots-place"
                  key={id}
                  style={
                    {
                      [`${PREFIX}-at`]: slot,
                      [`${PREFIX}-light`]: item.color ?? color,
                      [`${PREFIX}-order`]: index,
                    } as CSSProperties
                  }
                >
                  <button
                    type="button"
                    className="mxac-drag-drop-slots-block"
                    ref={(node) => {
                      if (node) blockRefs.current.set(id, node);
                      else blockRefs.current.delete(id);
                    }}
                    aria-label={item.label}
                    aria-describedby={helpId}
                    aria-pressed={held}
                    data-lifted={held}
                    data-yields={yielding === id}
                    onPointerDown={(event) => handlePointerDown(event, id)}
                    onPointerMove={handlePointerMove}
                    onPointerUp={() => endPress(true)}
                    onPointerCancel={() => endPress(false)}
                    onClick={() => handleClick(id)}
                    onBlur={() => {
                      if (held && active.mode === "held") drop(id, null);
                    }}
                  >
                    <span className="mxac-drag-drop-slots-halo" />
                    <span className="mxac-drag-drop-slots-body">
                      {typeof item.icon === "string" ? (
                        <Icon name={item.icon} strokeWidth={2.2} />
                      ) : (
                        item.icon
                      )}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
        <span className="mxac-drag-drop-slots-sr" id={helpId}>
          {instructions}
        </span>
        <span className="mxac-drag-drop-slots-sr" role="status">
          {playing ? "" : message}
        </span>
      </div>
    </EffectRoot>
  );
}
