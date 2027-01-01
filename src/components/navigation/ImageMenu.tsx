"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { sceneImage } from "../core/art";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import { observeResize } from "../core/observe";
import type { BaseProps } from "../core/types";
import { clamp, cx, type Point, toInt } from "../core/utils";
import { follow, newFollowState, paintFollow, place } from "./ImageMenuMotion";
import { imageMenuStyles } from "./ImageMenuStyles";

export interface ImageMenuItem {
  label: string;
  /** Address of the picture that belongs to this word. */
  image: string;
  /** Short line: on the picture (split), or at the end of the row in wide boxes (follow). */
  text?: string;
  /** Makes the word a link; without it the word is a button. */
  href?: string;
}

export interface ImageMenuProps extends Omit<BaseProps, "onSelect" | "color"> {
  /** The words with their pictures. Three to eight look best. */
  items?: readonly ImageMenuItem[];
  /**
   * `"split"`: the pictures fill a panel beside the words and wipe over each other.
   * `"follow"`: the picture chases the pointer across outlined words and leans into its speed.
   * @default "split"
   */
  variant?: "split" | "follow";
  /** Word that is lit at the start. @default 0 */
  defaultActive?: number;
  /** Called when another word is hovered, tapped or focused. */
  onActiveChange?: (index: number) => void;
  /** Called when a word is clicked or activated from the keyboard. */
  onSelect?: (item: ImageMenuItem, index: number) => void;
  /** Colour of the words. Defaults to near-black (split) or cream (follow). */
  color?: string;
  /** Colour of the dash (split) or of the lit outline (follow). */
  accent?: string;
  /** Backdrop colour. Defaults to paper (split) or dark green (follow). */
  background?: string;
  /** Wander through the words until someone uses the menu. @default true */
  autoPlay?: boolean;
}

const DEFAULT_ITEMS: readonly ImageMenuItem[] = [
  { label: "Fjord", image: sceneImage("fjord", 900, 900), text: "Still water, long evenings" },
  { label: "Dunes", image: sceneImage("dunes", 900, 900), text: "Nothing but wind and light" },
  { label: "Forest", image: sceneImage("forest", 900, 900), text: "First mist of the morning" },
  { label: "Aurora", image: sceneImage("aurora", 900, 900), text: "Nights that turn green" },
  { label: "Canyon", image: sceneImage("canyon", 900, 900), text: "Red walls at closing time" },
  { label: "Coast", image: sceneImage("coast", 900, 900), text: "Salt, sand and slow days" },
];

const PALETTES = {
  split: { color: "#1c1a17", accent: "#e2492a", background: "#f3ede2" },
  follow: { color: "#dfeee4", accent: "#e9ff70", background: "#0e2c27" },
} as const;

const DEMO_MS = 1700;

interface Shown {
  active: number;
  /** Counts the changes; the newest picture gets the highest number and lies on top. */
  turn: number;
  /** Per item: when it was last shown, and from which side it came. */
  marks: Readonly<Record<number, { turn: number; from?: "above" | "below" }>>;
}

/** A large typographic menu in which the word under the pointer brings up its picture. */
export function ImageMenu({
  items = DEFAULT_ITEMS,
  variant = "split",
  defaultActive = 0,
  onActiveChange,
  onSelect,
  color,
  accent,
  background,
  autoPlay = true,
  paused,
  respectReducedMotion,
  ...rest
}: ImageMenuProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const stageRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const solidRef = useRef<HTMLDivElement>(null);
  const linkRefs = useRef<Array<HTMLElement | null>>([]);
  const motion = useRef(newFollowState());
  /** Pointer inside the stage; null while the picture rests beside the lit word. */
  const pointer = useRef<Point | null>(null);
  const box = useRef({ width: 0, height: 0, list: 0, frameWidth: 0, frameHeight: 0 });
  const [used, setUsed] = useState(false);
  const [shown, setShown] = useState<Shown>(() => {
    const active = toInt(defaultActive, 0, 0, Math.max(0, items.length - 1));
    return { active, turn: 1, marks: { [active]: { turn: 1 } } };
  });

  const count = items.length;
  // The wander is a slow cosine down and up the list; start it on the word that is already lit.
  const clock = useRef(
    Math.acos(clamp((0.5 - (shown.active + 0.5) / Math.max(1, count)) / 0.42, -1, 1)),
  );
  const active = clamp(shown.active, 0, Math.max(0, count - 1));
  const following = variant === "follow";
  const demo = autoPlay && !used;
  const palette = PALETTES[following ? "follow" : "split"];
  const live = useLatest({ active, count, following, demo, stopped });

  const show = (next: number) =>
    setShown((current) => {
      if (next === current.active || next < 0) return current;
      const turn = current.turn + 1;
      const from = next > current.active ? "below" : "above";
      return { active: next, turn, marks: { ...current.marks, [next]: { turn, from } } };
    });

  const pick = (index: number) => {
    setUsed(true);
    if (index !== active) onActiveChange?.(index);
    show(index);
  };

  useDemoTimer(stageRef, () => show((active + 1) % Math.max(1, count)), {
    playing: demo && !stopped && !following && count > 1,
    everyMs: DEMO_MS,
    firstMs: 900,
  });

  /** Where the picture goes now, kept inside the box. */
  const target = (): Point => {
    const { width, height, list, frameWidth, frameHeight } = box.current;
    const { active: row, count: rows, demo: wandering, stopped: still } = live.current;
    const top = (height - list) / 2;
    let x = width * 0.55;
    let y = top + ((row + 0.5) * list) / Math.max(1, rows);
    if (wandering && !still) {
      const t = clock.current;
      x = width * (0.5 + 0.2 * Math.sin(t * 1.63 + 0.5));
      y = height / 2 - Math.cos(t) * list * 0.42;
    } else if (pointer.current && !still) {
      ({ x, y } = pointer.current);
    }
    const edgeX = Math.min(frameWidth * 0.5, width / 2);
    const edgeY = Math.min(frameHeight * 0.46, height / 2);
    return { x: clamp(x, edgeX, width - edgeX), y: clamp(y, edgeY, height - edgeY) };
  };

  const paint = () => {
    const { frameWidth, frameHeight } = box.current;
    if (frameRef.current && solidRef.current) {
      paintFollow(motion.current, frameRef.current, solidRef.current, frameWidth, frameHeight);
    }
  };
  const settle = useLatest(() => {
    place(motion.current, target());
    paint();
  });

  useVisibleLoop(
    stageRef,
    () => {
      const { following: on, demo: wandering, count: rows } = live.current;
      if (!on || !rows || !box.current.width) return;
      if (wandering) {
        clock.current += 0.0125;
        const { height, list } = box.current;
        const wanted = height / 2 - Math.cos(clock.current) * list * 0.42;
        const row = Math.floor(((wanted - (height - list) / 2) / list) * rows);
        if (row !== live.current.active) show(clamp(row, 0, rows - 1));
      }
      if (follow(motion.current, target())) paint();
    },
    { moving: following && !stopped },
  );

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage || !following) return undefined;
    const measure = () => {
      box.current = {
        width: stage.clientWidth,
        height: stage.clientHeight,
        list: listRef.current?.offsetHeight ?? 0,
        frameWidth: frameRef.current?.offsetWidth ?? 0,
        frameHeight: frameRef.current?.offsetHeight ?? 0,
      };
      settle.current();
    };
    measure();
    return observeResize(stage, measure);
  }, [following, settle]);

  // Held still, the picture does not travel: it is simply there beside the new word.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new word has another place
  useEffect(() => {
    if (following && stopped && box.current.width) settle.current();
  }, [following, stopped, active, settle]);

  const trackPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (!following) return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointer.current = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    const at = linkRefs.current.indexOf(document.activeElement as HTMLElement | null);
    const targets: Record<string, number> = {
      ArrowDown: (at + 1) % count,
      ArrowUp: (at - 1 + count) % count,
      Home: 0,
      End: count - 1,
    };
    const next = targets[event.key];
    if (next === undefined || at < 0) return;
    event.preventDefault();
    linkRefs.current[next]?.focus({ preventScroll: true });
  };

  const current = items[active];
  const back = shown.marks[active]?.from === "above" ? -1 : 1;
  const longest = Math.max(4, ...items.map((item) => item.label.length));

  return (
    <EffectRoot
      {...rest}
      defaultHeight={440}
      label="Image menu"
      defaultRole="group"
      styles={imageMenuStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-image-menu-ink": color ?? palette.color,
        "--mxac-image-menu-accent": accent ?? palette.accent,
        "--mxac-image-menu-bg": background ?? palette.background,
        "--mxac-image-menu-count": Math.max(1, count),
        "--mxac-image-menu-chars": longest,
        "--mxac-image-menu-dir": back,
      }}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the words inside are the controls; this only moves the picture */}
      <div
        ref={stageRef}
        className={cx("mxac-image-menu", following && "mxac-follows-pointer")}
        data-variant={following ? "follow" : "split"}
        onPointerDown={trackPointer}
        onPointerMove={trackPointer}
        onPointerLeave={() => {
          pointer.current = null;
        }}
        onKeyDown={handleKeyDown}
      >
        <ul ref={listRef} className="mxac-image-menu-list">
          {items.map((item, index) => {
            const shared = {
              className: "mxac-image-menu-link",
              ref: (node: HTMLElement | null) => {
                linkRefs.current[index] = node;
              },
              onPointerEnter: () => pick(index),
              onFocus: () => pick(index),
              onClick: () => {
                pick(index);
                onSelect?.(item, index);
              },
              children: (
                <>
                  {following && (
                    <span className="mxac-image-menu-side" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  )}
                  <span className="mxac-image-menu-word">{item.label}</span>
                  {following && item.text && (
                    <span className="mxac-image-menu-side" aria-hidden="true">
                      {item.text}
                    </span>
                  )}
                </>
              ),
            };
            return (
              <li
                key={`${index}-${item.label}`}
                className="mxac-image-menu-item"
                data-active={index === active || undefined}
              >
                {item.href ? (
                  <a {...shared} href={item.href} draggable={false} />
                ) : (
                  <button {...shared} type="button" />
                )}
              </li>
            );
          })}
        </ul>

        {/* The key drops the transform the loop left on it when the variant changes. */}
        <div
          key={following ? "follow" : "split"}
          ref={frameRef}
          className="mxac-image-menu-frame"
          aria-hidden="true"
        >
          {items.map((item, index) => {
            const mark = shown.marks[index];
            return (
              <div
                // A new turn is a new element, which starts its wipe from the beginning.
                key={`${index}-${mark?.turn ?? 0}`}
                className="mxac-image-menu-layer"
                data-from={mark?.from}
                data-current={index === active}
                style={{ zIndex: mark?.turn ?? 0 } as CSSProperties}
              >
                <img src={item.image || undefined} alt="" draggable={false} decoding="sync" />
              </div>
            );
          })}
          {!following && (
            <div className="mxac-image-menu-caption">
              <span className="mxac-image-menu-number">{String(active + 1).padStart(2, "0")}</span>
              {current?.text && (
                <span key={active} className="mxac-image-menu-text">
                  {current.text}
                </span>
              )}
            </div>
          )}
        </div>

        {following && (
          <div ref={solidRef} className="mxac-image-menu-solid" aria-hidden="true">
            <div className="mxac-image-menu-list">
              {items.map((item, index) => (
                <div
                  key={`${index}-${item.label}`}
                  className="mxac-image-menu-item"
                  data-active={index === active || undefined}
                >
                  <div className="mxac-image-menu-link">
                    <span className="mxac-image-menu-word">{item.label}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </EffectRoot>
  );
}
