"use client";

import {
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { type ImageItem, sceneImage } from "../core/art";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused, useVisibleLoop } from "../core/hooks";
import { Icon } from "../core/icons";
import type { BaseProps } from "../core/types";
import { type Point, readableOn, toNumber } from "../core/utils";
import {
  closeTile,
  crossedSide,
  demoStop,
  openTile,
  opposite,
  type Side,
  sideTowards,
  tileAt,
  tileBoxes,
} from "./DirectionTilesPointer";
import { styles } from "./DirectionTilesStyles";

export interface DirectionTile extends ImageItem {
  /** Colour of the overlay; the text on it turns dark or white by itself. */
  color?: string;
  /** Turns the tile into a link. */
  href?: string;
}

export interface DirectionTilesProps extends Omit<BaseProps, "onSelect"> {
  /** The pictures, left to right (top to bottom in tall boxes). Four to seven look best. */
  images?: readonly DirectionTile[];
  /** How far the neighbours turn away from the open tile, in degrees (0-50). @default 30 */
  lean?: number;
  /** Colour of the wall behind the tiles. @default "#dbe4ea" */
  backdrop?: string;
  /** Let a small ring wander over the tiles until the visitor takes over. @default true */
  autoPlay?: boolean;
  /** Called when a tile is clicked or activated by keyboard. A first tap only opens the tile. */
  onSelect?: (image: DirectionTile, index: number) => void;
}

const DEFAULT_IMAGES: readonly DirectionTile[] = [
  {
    src: sceneImage("fjord", 760, 900),
    alt: "Blue mountains above a calm fjord",
    title: "Fjord",
    text: "Cold water, warm light",
    color: "#12607a",
  },
  {
    src: sceneImage("dunes", 760, 900),
    alt: "Orange sand dunes under a pale sun",
    title: "Dunes",
    text: "Sand that never sits still",
    color: "#c4561d",
  },
  {
    src: sceneImage("forest", 760, 900),
    alt: "Misty pine forest in the morning",
    title: "Forest",
    text: "Pines in the first mist",
    color: "#17694c",
  },
  {
    src: sceneImage("city", 760, 900),
    alt: "City skyline at dusk",
    title: "City",
    text: "Windows wake at dusk",
    color: "#6b2a86",
  },
  {
    src: sceneImage("canyon", 760, 900),
    alt: "Red canyon walls at sunset",
    title: "Canyon",
    text: "Red walls, long echo",
    color: "#b02f3e",
  },
];

const COLORS = ["#12607a", "#c4561d", "#17694c", "#6b2a86", "#b02f3e"];

/** Steps of 1/60 second the demo ring takes from one place to the next. */
const WALK_STEPS = 46;

const ease = (t: number) => t * t * (3 - 2 * t);

/** A strip of pictures whose overlay follows the pointer in and out while the neighbours lean away. */
export function DirectionTiles({
  images = DEFAULT_IMAGES,
  lean = 30,
  backdrop = "#dbe4ea",
  autoPlay = true,
  onSelect,
  paused,
  respectReducedMotion,
  ...rest
}: DirectionTilesProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const listRef = useRef<HTMLUListElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const count = images.length;
  // The middle tile is open in the server's HTML too, so a still strip shows its idea.
  const [first] = useState(() => Math.floor((count - 1) / 2));
  const [active, setActive] = useState(first);
  const [touched, setTouched] = useState(false);
  const current = useRef(first);
  const last = useRef<Point | null>(null);
  const press = useRef({ touch: false, wasOpen: false });
  // The ring starts on the open tile and has already waited there for most of its stop.
  const demo = useRef({ step: 0, time: WALK_STEPS + 28, from: null as Point | null });

  const tileOf = (index: number) =>
    listRef.current?.children[index]?.querySelector<HTMLElement>(".mxac-direction-tiles-tile");

  // Other pictures are new elements that know nothing about being open.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs for a new set of pictures
  useLayoutEffect(() => {
    if (current.current >= count) {
      current.current = -1;
      setActive(-1);
    }
    for (let index = 0; index < count; index += 1) {
      const tile = tileOf(index);
      if (!tile) continue;
      const isOpen = tile.dataset.open === "true";
      if (index === current.current && !isOpen) openTile(tile, { x: 0, y: 1 });
      else if (index !== current.current && isOpen) closeTile(tile, { x: 0, y: 1 });
    }
  }, [images, count]);

  const change = (index: number, leaveTo: Side, enterFrom: Side) => {
    if (index === current.current) return;
    const before = tileOf(current.current);
    if (before) closeTile(before, leaveTo);
    const next = tileOf(index);
    if (next) openTile(next, enterFrom);
    current.current = index;
    setActive(index);
  };

  /** Takes a pointer, real or played, to a place in the list. */
  const moveTo = (point: Point) => {
    const list = listRef.current;
    if (!list) return;
    const boxes = tileBoxes(list);
    const index = tileAt(boxes, point);
    const from = last.current;
    last.current = point;
    if (index === current.current) return;
    const old = boxes[current.current];
    const box = boxes[index];
    const fromInOld = old && from && tileAt([old], from) === 0;
    const enterFrom = box ? crossedSide(box, point, from) : null;
    const leaveTo = !old
      ? null
      : fromInOld
        ? crossedSide(old, from, point)
        : box
          ? sideTowards(old, box)
          : null;
    change(index, leaveTo ?? { x: 0, y: 1 }, enterFrom ?? { x: 0, y: 1 });
  };

  /** The keyboard has no place, only a way it is going. */
  const travelTo = (index: number) => {
    const list = listRef.current;
    if (!list || index === current.current) return;
    const boxes = tileBoxes(list);
    const box = boxes[index];
    if (!box) return;
    const old = boxes[current.current];
    const row =
      boxes.length > 1 ? sideTowards(boxes[0]!, boxes[1]!) : { x: 1 as const, y: 0 as const };
    const way = old ? sideTowards(old, box) : index === count - 1 ? opposite(row) : row;
    change(index, way, opposite(way));
    last.current = null;
  };

  const demoing = autoPlay && !touched && !stopped && count > 1;
  // Watches the list: the ring itself can end up outside a box that just became smaller.
  useVisibleLoop(
    listRef,
    () => {
      const list = listRef.current;
      const ghost = ghostRef.current;
      if (!list || !ghost) return;
      const walk = demo.current;
      const stop = demoStop(walk.step, first, count);
      const item = list.children[stop.tile] as HTMLElement | undefined;
      if (!item) return;
      const to = {
        x: item.offsetLeft + item.offsetWidth * stop.at.x,
        y: item.offsetTop + item.offsetHeight * stop.at.y,
      };
      const place = ({ x, y }: Point) => {
        ghost.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      };
      if (!walk.from) {
        walk.from = to;
        place(to);
      }
      walk.time += 1;
      const t = ease(Math.min(1, walk.time / WALK_STEPS));
      const point = {
        x: walk.from.x + (to.x - walk.from.x) * t,
        y: walk.from.y + (to.y - walk.from.y) * t,
      };
      if (walk.time <= WALK_STEPS) {
        place(point);
        moveTo(point);
      } else if (walk.time > WALK_STEPS + stop.hold) {
        walk.step += 1;
        walk.time = 0;
        walk.from = to;
      }
    },
    { moving: demoing },
  );

  const takeOver = () => {
    if (touched) return;
    setTouched(true);
    last.current = null;
  };

  const handlePointer = (event: PointerEvent<HTMLUListElement>) => {
    takeOver();
    if (event.type === "pointerdown") {
      const box = event.currentTarget.getBoundingClientRect();
      const index = tileAt(tileBoxes(event.currentTarget), {
        x: event.clientX - box.left,
        y: event.clientY - box.top,
      });
      press.current = {
        touch: event.pointerType === "touch",
        wasOpen: index === current.current,
      };
      // Each tap is a new arrival, not a way from the last one.
      if (event.pointerType === "touch") last.current = null;
    }
    const box = event.currentTarget.getBoundingClientRect();
    moveTo({ x: event.clientX - box.left, y: event.clientY - box.top });
  };

  const handleLeave = (event: PointerEvent<HTMLUListElement>) => {
    // A finger that is lifted leaves too, but the tile it opened should stay open.
    if (event.pointerType !== "touch") {
      const box = event.currentTarget.getBoundingClientRect();
      const focused = event.currentTarget.querySelector(":focus-visible");
      if (!focused) moveTo({ x: event.clientX - box.left, y: event.clientY - box.top });
    }
    last.current = null;
  };

  const handleBlur = (event: FocusEvent<HTMLUListElement>) => {
    if (event.currentTarget.contains(event.relatedTarget)) return;
    if (event.currentTarget.matches(":hover")) return;
    change(-1, { x: 0, y: 1 }, { x: 0, y: 1 });
  };

  const handleKey = (event: KeyboardEvent<HTMLUListElement>) => {
    const hits = [
      ...event.currentTarget.querySelectorAll<HTMLElement>(".mxac-direction-tiles-hit"),
    ];
    const at = hits.indexOf(event.target as HTMLElement);
    const to = {
      ArrowRight: at + 1,
      ArrowDown: at + 1,
      ArrowLeft: at - 1,
      ArrowUp: at - 1,
      Home: 0,
      End: hits.length - 1,
    }[event.key];
    if (at < 0 || to === undefined) return;
    event.preventDefault();
    hits[to]?.focus();
  };

  const handleClick = (event: MouseEvent, index: number) => {
    const { touch, wasOpen } = press.current;
    if (event.detail > 0 && touch && !wasOpen) {
      event.preventDefault();
      return;
    }
    const image = images[index];
    if (image) onSelect?.(image, index);
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={380}
      label="Picture tiles"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-direction-tiles-n": Math.max(1, count),
        "--mxac-direction-tiles-lean": `${toNumber(lean, 30, 0, 50)}deg`,
        "--mxac-direction-tiles-backdrop": backdrop,
      }}
    >
      <div className="mxac-direction-tiles mxac-follows-pointer">
        <ul
          className="mxac-direction-tiles-list"
          ref={listRef}
          onPointerMove={handlePointer}
          onPointerDown={handlePointer}
          onPointerLeave={handleLeave}
          onPointerCancel={() => {
            last.current = null;
          }}
          onBlur={handleBlur}
          onKeyDown={handleKey}
        >
          {images.map((image, index) => {
            const away = active < 0 ? 0 : index - active;
            const color = image.color ?? COLORS[index % COLORS.length]!;
            const hit = {
              className: "mxac-direction-tiles-hit",
              "aria-label": image.title ?? image.alt ?? `Picture ${index + 1}`,
              "aria-description": image.text,
              onClick: (event: MouseEvent) => handleClick(event, index),
              onFocus: () => {
                takeOver();
                travelTo(index);
              },
            };
            return (
              <li
                className="mxac-direction-tiles-item"
                key={`${index}-${image.src.slice(-80)}`}
                style={
                  {
                    "--mxac-direction-tiles-sign": Math.sign(away),
                    "--mxac-direction-tiles-near": away === 0 ? 0 : 1 / Math.abs(away) ** 0.8,
                    "--mxac-direction-tiles-on": active === index ? 1 : 0,
                    "--mxac-direction-tiles-rank": Math.min(19, Math.abs(away)),
                    "--mxac-direction-tiles-color": color,
                    "--mxac-direction-tiles-ink": readableOn(color),
                  } as CSSProperties
                }
              >
                {image.href ? (
                  <a {...hit} href={image.href} draggable={false} />
                ) : (
                  <button type="button" {...hit} />
                )}
                <div
                  className="mxac-direction-tiles-tile"
                  aria-hidden="true"
                  data-open={first === index}
                  // Only the first picture of the strip; from then on the pointer code sets these.
                  style={
                    first === index
                      ? ({ "--mxac-direction-tiles-x": 0 } as CSSProperties)
                      : undefined
                  }
                >
                  <div className="mxac-direction-tiles-frame">
                    <img
                      className="mxac-direction-tiles-image"
                      src={image.src}
                      alt=""
                      draggable={false}
                    />
                    <div className="mxac-direction-tiles-shade" />
                    {image.title ? (
                      <div className="mxac-direction-tiles-name">{image.title}</div>
                    ) : null}
                    <div className="mxac-direction-tiles-band" />
                    <div className="mxac-direction-tiles-panel">
                      <span className="mxac-direction-tiles-number">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      {image.title ? (
                        <span className="mxac-direction-tiles-title">{image.title}</span>
                      ) : null}
                      {image.text ? (
                        <span className="mxac-direction-tiles-text">{image.text}</span>
                      ) : null}
                      <span className="mxac-direction-tiles-arrow">
                        <Icon name="arrowRight" strokeWidth={2} />
                      </span>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <div
          className="mxac-direction-tiles-ghost"
          ref={ghostRef}
          data-shown={demoing}
          aria-hidden="true"
        />
      </div>
    </EffectRoot>
  );
}
