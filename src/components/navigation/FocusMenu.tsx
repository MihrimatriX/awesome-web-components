"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { clamp, toInt } from "../core/utils";
import { focusMenuStyles } from "./FocusMenuStyles";

export interface FocusMenuItem {
  label: string;
  /** Makes the row a link; without it the row is a button. */
  href?: string;
}

export interface FocusMenuProps extends Omit<BaseProps, "onSelect" | "color"> {
  /** The rows, from top to bottom: plain texts, or objects with a link. */
  items?: ReadonlyArray<string | FocusMenuItem>;
  /** Row the light starts on. @default 0 */
  defaultActive?: number;
  /** Called when the light moves to another row. */
  onActiveChange?: (index: number) => void;
  /** Called when a row is clicked or activated from the keyboard. */
  onSelect?: (item: FocusMenuItem, index: number) => void;
  /** Colour of the words. @default "#f6f8ff" */
  color?: string;
  /** The two copies behind the lit row, near one first. */
  colors?: readonly [string, string];
  /** Colour of the light. @default "#5b7cff" */
  light?: string;
  /** Backdrop colour. @default "#0a0c16" */
  background?: string;
  /** Let the light wander over the rows until someone uses the menu. @default true */
  autoPlay?: boolean;
}

const DEFAULT_ITEMS = ["Home", "About", "Services", "Portfolio", "Journal", "Contact"] as const;
const DEFAULT_COLORS = ["#ff2e6e", "#1a9dff"] as const;

/** Loop steps the demo stays on a row. */
const DEMO_STEPS = 66;

const num = (value: number) => String(Math.round(value * 1000) / 1000);

/** A list of large words under a horizontal light: the row it rests on snaps into focus and lifts off in 3D, the rest blurs away. */
export function FocusMenu({
  items = DEFAULT_ITEMS,
  defaultActive = 0,
  onActiveChange,
  onSelect,
  color = "#f6f8ff",
  colors = DEFAULT_COLORS,
  light = "#5b7cff",
  background = "#0a0c16",
  autoPlay = true,
  paused,
  respectReducedMotion,
  ...rest
}: FocusMenuProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const stageRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const rowRefs = useRef<Array<HTMLLIElement | null>>([]);
  const [used, setUsed] = useState(false);
  const count = items.length;
  const [start] = useState(() => toInt(defaultActive, 0, 0, Math.max(0, count - 1)));
  const demo = autoPlay && !used;

  /** Written every frame: where the light is, and where it wants to be. */
  const motion = useRef({
    row: start,
    speed: 0,
    tilt: 0,
    pitch: 0,
    flash: 0,
    active: start,
    /** How far the pointer is from the middle of its row, in rows. */
    pull: 0,
    wantedTilt: 0,
    clock: 0,
    painted: "",
  });

  const paint = () => {
    const now = motion.current;
    const key = `${num(now.row)} ${num(now.tilt)} ${num(now.pitch)} ${num(now.flash)}`;
    const stage = stageRef.current;
    if (!stage || key === now.painted) return;
    now.painted = key;
    stage.style.setProperty("--mxac-focus-menu-row", num(now.row));
    stage.style.setProperty("--mxac-focus-menu-tilt", num(now.tilt));
    stage.style.setProperty("--mxac-focus-menu-pitch", num(now.pitch));
    stage.style.setProperty("--mxac-focus-menu-flash", num(now.flash));
    rowRefs.current.forEach((node, index) => {
      if (!node) return;
      const far = Math.abs(index - now.row);
      const style = node.style;
      const nearText = num(Math.max(0, 1 - far));
      // Steps of a twentieth are invisible in the blur and spare most of the repaints.
      const farText = num(Math.round(Math.min(far, 4) * 20) / 20);
      if (style.getPropertyValue("--mxac-focus-menu-near") !== nearText) {
        style.setProperty("--mxac-focus-menu-near", nearText);
      }
      if (style.getPropertyValue("--mxac-focus-menu-far") !== farText) {
        style.setProperty("--mxac-focus-menu-far", farText);
      }
    });
  };

  const settle = useLatest(() => {
    const now = motion.current;
    now.active = clamp(now.active, 0, Math.max(0, count - 1));
    Object.assign(now, { row: now.active, speed: 0, tilt: 0.3, pitch: 0, flash: 0, pull: 0 });
    now.painted = "";
    paint();
  });

  useVisibleLoop(
    stageRef,
    () => {
      const now = motion.current;
      if (demo) {
        now.clock += 1;
        // Down the list and back up again.
        const round = Math.max(1, count * 2 - 2);
        const at = (start + Math.floor(now.clock / DEMO_STEPS)) % round;
        now.active = at < count ? at : round - at;
        now.wantedTilt = 0.75 * Math.sin(now.clock * 0.023 + 0.6);
      }
      // A spring just short of critical damping: it arrives with the slightest overshoot.
      const target = clamp(now.active + now.pull, 0, Math.max(0, count - 1));
      now.speed += (target - now.row) * 0.035 - now.speed * 0.29;
      now.row += now.speed;
      now.tilt += (now.wantedTilt - now.tilt) * 0.08;
      now.pitch += (clamp(now.speed * -160, -38, 38) - now.pitch) * 0.2;
      now.flash *= 0.94;
      paint();
    },
    { moving: !stopped },
  );

  // Held still, the light does not travel: it is simply on the right row.
  // biome-ignore lint/correctness/useExhaustiveDependencies: other items need a new picture
  useEffect(() => {
    if (stopped) settle.current();
    else motion.current.painted = "";
  }, [stopped, count, settle]);

  const go = (index: number) => {
    const now = motion.current;
    if (demo) setUsed(true);
    if (index === now.active && !demo) return;
    now.active = index;
    onActiveChange?.(index);
    if (stopped) settle.current();
  };

  const trackPointer = (event: PointerEvent<HTMLDivElement>) => {
    const list = listRef.current;
    if (!list || !count) return;
    const box = list.getBoundingClientRect();
    const at = ((event.clientY - box.top) / Math.max(1, box.height)) * count;
    const index = clamp(Math.floor(at), 0, count - 1);
    motion.current.pull = clamp(at - index - 0.5, -0.5, 0.5) * 0.24;
    motion.current.wantedTilt = clamp(((event.clientX - box.left) / box.width) * 2 - 1, -1, 1);
    go(index);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    const links = rowRefs.current.slice(0, count).map((row) => row?.firstElementChild);
    const at = links.indexOf(document.activeElement);
    const targets: Record<string, number> = {
      ArrowDown: (at + 1) % count,
      ArrowUp: (at - 1 + count) % count,
      Home: 0,
      End: count - 1,
    };
    const next = targets[event.key];
    if (next === undefined || at < 0) return;
    event.preventDefault();
    (links[next] as HTMLElement | undefined)?.focus({ preventScroll: true });
  };

  const rows: FocusMenuItem[] = items.map((item) =>
    typeof item === "string" ? { label: item } : item,
  );
  const longest = Math.max(4, ...rows.map((item) => item.label.length));

  return (
    <EffectRoot
      {...rest}
      defaultHeight={440}
      label="Focus menu"
      defaultRole="group"
      styles={focusMenuStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-focus-menu-ink": color,
        "--mxac-focus-menu-light": light,
        "--mxac-focus-menu-bg": background,
        "--mxac-focus-menu-count": Math.max(1, count),
        "--mxac-focus-menu-chars": longest,
      }}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the rows inside are the controls; this only steers the light */}
      <div
        ref={stageRef}
        className="mxac-focus-menu mxac-follows-pointer"
        style={
          {
            "--mxac-focus-menu-row": start,
            "--mxac-focus-menu-tilt": 0.3,
            "--mxac-focus-menu-pitch": 0,
            "--mxac-focus-menu-flash": 0,
          } as CSSProperties
        }
        onPointerDown={trackPointer}
        onPointerMove={trackPointer}
        onPointerLeave={() => {
          motion.current.pull = 0;
          motion.current.wantedTilt = 0.3;
        }}
        onKeyDown={handleKeyDown}
      >
        <div className="mxac-focus-menu-body">
          <div className="mxac-focus-menu-beam" aria-hidden="true">
            <div className="mxac-focus-menu-glow" />
            <div className="mxac-focus-menu-streak" />
            <div className="mxac-focus-menu-spot" />
          </div>
          <ul
            ref={listRef}
            className="mxac-focus-menu-list"
            // The words are set in capitals; on a Turkish page an English "i" would become "İ".
            lang={items === DEFAULT_ITEMS ? "en" : undefined}
          >
            {rows.map((item, index) => {
              const shared = {
                className: "mxac-focus-menu-link",
                onFocus: () => {
                  motion.current.pull = 0;
                  go(index);
                },
                onClick: () => {
                  go(index);
                  if (!stopped) motion.current.flash = 1;
                  onSelect?.(item, index);
                },
                children: (
                  <span className="mxac-focus-menu-word">
                    {[1, 0].map((depth) => (
                      <span
                        key={depth}
                        className="mxac-focus-menu-copy mxac-focus-menu-back"
                        aria-hidden="true"
                        style={
                          {
                            "--mxac-focus-menu-depth": depth + 1,
                            "--mxac-focus-menu-back-color": colors[depth] ?? DEFAULT_COLORS[depth],
                          } as CSSProperties
                        }
                      >
                        {item.label}
                      </span>
                    ))}
                    <span className="mxac-focus-menu-front">{item.label}</span>
                    <span className="mxac-focus-menu-copy mxac-focus-menu-shine" aria-hidden="true">
                      {item.label}
                    </span>
                  </span>
                ),
              };
              return (
                <li
                  key={`${index}-${item.label}`}
                  ref={(node) => {
                    rowRefs.current[index] = node;
                  }}
                  className="mxac-focus-menu-item"
                  style={
                    {
                      "--mxac-focus-menu-near": index === start ? 1 : 0,
                      "--mxac-focus-menu-far": Math.min(4, Math.abs(index - start)),
                    } as CSSProperties
                  }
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
        </div>
      </div>
    </EffectRoot>
  );
}
