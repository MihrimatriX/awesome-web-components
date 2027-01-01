"use client";

import {
  type CSSProperties,
  type PointerEvent,
  type ReactElement,
  useEffect,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused } from "../core/hooks";
import { Icon, type IconName } from "../core/icons";
import type { BaseProps } from "../core/types";
import { toNumber } from "../core/utils";

export interface DiamondMenuItem {
  /** Accessible name, also written under the row while the diamond is lit. */
  label: string;
  /** Name of a built-in icon, or your own 1em-sized element. */
  icon: IconName | ReactElement;
  /** Makes the diamond a link; without it the diamond is a button. */
  href?: string;
  /** Neon colour of this diamond. Wins over the menu's `colors`. */
  color?: string;
}

export interface DiamondMenuProps extends Omit<BaseProps, "onSelect"> {
  /** The diamonds, in reading order. */
  items?: readonly DiamondMenuItem[];
  /** Called when a diamond is clicked, tapped or activated from the keyboard. */
  onSelect?: (item: DiamondMenuItem, index: number) => void;
  /** Neon colours, used in turn. */
  colors?: readonly string[];
  /** Colour behind the diamonds. @default "#14161c" */
  background?: string;
  /** How far the neighbours step aside (0-2). @default 1 */
  push?: number;
  /** Write the name of the lit diamond below the menu. @default true */
  labels?: boolean;
  /** Light the diamonds one after the other until someone uses the menu. @default true */
  autoPlay?: boolean;
}

const DEFAULT_ITEMS: readonly DiamondMenuItem[] = [
  { label: "Home", icon: "home" },
  { label: "Messages", icon: "chat" },
  { label: "Photos", icon: "camera" },
  { label: "Favourites", icon: "heart" },
  { label: "Starred", icon: "star" },
  { label: "Inbox", icon: "mail" },
];

const DEFAULT_COLORS = ["#39e67f", "#2fd3ff", "#8b8cff", "#ff5a52", "#ffb52e", "#ff62c4"] as const;

const AUTO_PLAY_MS = 1500;

/*
 * A rounded square on a 100 grid, cut at the top-left and bottom-right corners. The tile is
 * turned by 45 degrees, so the two halves start at the top and bottom tips and chase each other.
 */
const EDGE_PATHS = [
  "M6.2 6.2A16 16 0 0 1 17.5 1.5H82.5A16 16 0 0 1 98.5 17.5V82.5A16 16 0 0 1 93.8 93.8",
  "M93.8 93.8A16 16 0 0 1 82.5 98.5H17.5A16 16 0 0 1 1.5 82.5V17.5A16 16 0 0 1 6.2 6.2",
] as const;

const styles = {
  id: "diamond-menu",
  css: `
.mxac-root .mxac-diamond-menu {
  /* d: tip to tip. pitch: distance between centres in the row, in diamonds. */
  --mxac-diamond-menu-pitch: 1.16;
  --mxac-diamond-menu-d: min(148px, 46cqh, calc(92cqw / (var(--mxac-diamond-menu-count) * 1.16 + 0.5)));
  --mxac-diamond-menu-ease: cubic-bezier(0.25, 1.35, 0.4, 1);
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  overflow: hidden;
  background:
    radial-gradient(70% 90% at 50% 46%, rgba(150, 165, 215, 0.11), transparent 70%),
    var(--mxac-diamond-menu-background);
  color: #fff;
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-diamond-menu-list {
  position: relative;
  flex: none;
  width: 100%;
  height: calc(var(--mxac-diamond-menu-d) * 1.2);
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  font-size: calc(var(--mxac-diamond-menu-d) * 0.7071);
  line-height: 1;
  list-style: none;
}
.mxac-root .mxac-diamond-menu-item {
  /* Diamonds away from the middle of the list; the lattices below swap the two axes. */
  --mxac-diamond-menu-along: calc(var(--mxac-diamond-menu-i) - (var(--mxac-diamond-menu-count) - 1) / 2);
  --mxac-diamond-menu-x: calc(var(--mxac-diamond-menu-along) * var(--mxac-diamond-menu-pitch));
  --mxac-diamond-menu-y: 0;
  --mxac-diamond-menu-dx: var(--mxac-diamond-menu-away);
  --mxac-diamond-menu-dy: 0;
  position: absolute;
  top: calc(50% + var(--mxac-diamond-menu-y) * var(--mxac-diamond-menu-d));
  left: calc(50% + var(--mxac-diamond-menu-x) * var(--mxac-diamond-menu-d));
  width: 1em;
  height: 1em;
  margin: -0.5em 0 0 -0.5em;
  padding: 0;
  border: 0;
  background: none;
  font-size: inherit;
  list-style: none;
  transform:
    translate(
      calc(var(--mxac-diamond-menu-dx) * var(--mxac-diamond-menu-d)),
      calc(var(--mxac-diamond-menu-dy) * var(--mxac-diamond-menu-d))
    )
    scale(var(--mxac-diamond-menu-scale));
  transition: transform 0.55s var(--mxac-diamond-menu-ease);
}
.mxac-root .mxac-diamond-menu-item::before,
.mxac-root .mxac-diamond-menu-item::marker {
  content: none;
}
.mxac-root .mxac-diamond-menu-item[data-lit="true"] {
  z-index: 1;
}

.mxac-root .mxac-diamond-menu-tile {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 16%;
  outline: none;
  background: linear-gradient(135deg, #2b2f3a, #1b1e26 60%, #181a21);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.055),
    inset 1px 1px 0 rgba(255, 255, 255, 0.09),
    0.07em 0.07em 0.16em rgba(0, 0, 0, 0.42);
  color: var(--mxac-diamond-menu-neon);
  font: inherit;
  text-decoration: none;
  cursor: pointer;
  appearance: none;
  touch-action: manipulation;
  transform: rotate(45deg);
  transition: transform 0.2s;
  -webkit-user-select: none;
  user-select: none;
}
.mxac-root .mxac-diamond-menu-tile:active {
  transform: rotate(45deg) scale(0.93);
}
.mxac-root .mxac-diamond-menu-tile:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 0.055em;
}
.mxac-root .mxac-diamond-menu-tile::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: radial-gradient(circle, currentColor, transparent 72%);
  opacity: 0;
  transform: scale(0.5);
  transition: opacity 0.3s, transform 0.5s cubic-bezier(0.16, 1, 0.3, 1);
}
.mxac-root .mxac-diamond-menu-item[data-lit="true"] .mxac-diamond-menu-tile::before {
  opacity: 0.2;
  transform: none;
}

.mxac-root .mxac-diamond-menu-edge {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  fill: none;
  stroke: currentColor;
  pointer-events: none;
}
.mxac-root .mxac-diamond-menu-edge path {
  stroke-width: 2.6;
  stroke-dasharray: 1 1.2;
  stroke-dashoffset: 0.87;
  opacity: 0.6;
  transition: stroke-dashoffset 0.4s cubic-bezier(0.5, 0, 0.3, 1), opacity 0.3s;
}
.mxac-root .mxac-diamond-menu-edge path[data-glow] {
  stroke-width: 8;
  opacity: 0;
  filter: blur(4px);
}
.mxac-root .mxac-diamond-menu-item[data-lit="true"] .mxac-diamond-menu-edge path {
  stroke-dashoffset: 0;
  opacity: 1;
  transition: stroke-dashoffset 0.62s cubic-bezier(0.45, 0, 0.15, 1), opacity 0.2s;
}
.mxac-root .mxac-diamond-menu-item[data-lit="true"] .mxac-diamond-menu-edge path[data-glow] {
  opacity: 0.6;
}

.mxac-root .mxac-diamond-menu-icon {
  position: relative;
  display: block;
  width: 0.5em;
  height: 0.5em;
  color: #98a0b3;
  transform: rotate(-45deg);
}
.mxac-root .mxac-diamond-menu-icon svg {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
}
/* The coloured copy rises through the grey outline like a liquid. */
.mxac-root .mxac-diamond-menu-fill {
  position: absolute;
  inset: -8%;
  color: var(--mxac-diamond-menu-neon);
  clip-path: inset(100% 0 0);
  transition: clip-path 0.3s cubic-bezier(0.5, 0, 0.7, 0.4);
}
.mxac-root .mxac-diamond-menu-fill svg {
  inset: 6.9%;
  width: 86.2%;
  height: 86.2%;
  fill: currentColor;
  fill-opacity: 0.5;
}
.mxac-root .mxac-diamond-menu-item[data-lit="true"] .mxac-diamond-menu-fill {
  clip-path: inset(0);
  transition: clip-path 0.55s cubic-bezier(0.3, 0.1, 0.2, 1) 0.1s;
}

.mxac-root .mxac-diamond-menu-caption {
  position: relative;
  flex: none;
  width: 100%;
  height: 1.3em;
  margin-top: 0.75em;
  font-size: clamp(12px, calc(var(--mxac-diamond-menu-d) * 0.15), 20px);
  font-weight: 600;
  line-height: 1.3;
  text-align: center;
  /* Under its diamond, but a long name at either end stops at the side of the box. */
  --mxac-diamond-menu-reach: max(0px, 50cqw - var(--mxac-diamond-menu-letters) * 0.3em - 1em);
  transform: translateX(
    clamp(
      var(--mxac-diamond-menu-reach) * -1,
      var(--mxac-diamond-menu-caption-x) * var(--mxac-diamond-menu-pitch) * var(--mxac-diamond-menu-d),
      var(--mxac-diamond-menu-reach)
    )
  );
  transition: transform 0.55s cubic-bezier(0.2, 0.9, 0.25, 1);
}
.mxac-root .mxac-diamond-menu-name {
  position: absolute;
  inset: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  opacity: 0;
  transform: translateY(-0.4em);
  transition: opacity 0.16s, transform 0.3s;
}
.mxac-root .mxac-diamond-menu-name[data-lit="true"] {
  opacity: 1;
  transform: none;
  transition: opacity 0.3s 0.1s, transform 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.08s;
}

/* Small boxes: two interlocking rows, so the diamonds stay big enough to tap. */
@container (max-width: 560px) {
  .mxac-root .mxac-diamond-menu {
    --mxac-diamond-menu-pitch: 0.58;
    --mxac-diamond-menu-d: min(
      148px,
      38cqh,
      calc(92cqw / ((var(--mxac-diamond-menu-count) - 1) * 0.58 + 1.45))
    );
  }
  .mxac-root .mxac-diamond-menu-list {
    height: calc(var(--mxac-diamond-menu-d) * 1.74);
  }
  .mxac-root .mxac-diamond-menu-item {
    --mxac-diamond-menu-y: calc(var(--mxac-diamond-menu-odd) * 0.58 - 0.29);
    --mxac-diamond-menu-dy: calc(var(--mxac-diamond-menu-side) * 0.08);
  }
  .mxac-root .mxac-diamond-menu-caption {
    margin-top: 0.35em;
    transform: none;
  }
}
/* Tall boxes: the same lattice standing up. */
@container (max-width: 560px) and (aspect-ratio < 1) {
  .mxac-root .mxac-diamond-menu {
    --mxac-diamond-menu-d: min(
      148px,
      46cqw,
      calc(82cqh / ((var(--mxac-diamond-menu-count) - 1) * 0.58 + 1.3))
    );
  }
  .mxac-root .mxac-diamond-menu-list {
    height: calc(var(--mxac-diamond-menu-d) * ((var(--mxac-diamond-menu-count) - 1) * 0.58 + 1.3));
  }
  .mxac-root .mxac-diamond-menu-item {
    --mxac-diamond-menu-x: calc(var(--mxac-diamond-menu-odd) * 0.58 - 0.29);
    --mxac-diamond-menu-y: calc(var(--mxac-diamond-menu-along) * 0.58);
    --mxac-diamond-menu-dx: calc(var(--mxac-diamond-menu-side) * 0.08);
    --mxac-diamond-menu-dy: var(--mxac-diamond-menu-away);
  }
}
`,
};

function renderIcon(icon: DiamondMenuItem["icon"]) {
  return typeof icon === "string" ? <Icon name={icon} strokeWidth={1.7} /> : icon;
}

/** A row of dark diamonds: the one you point at draws a neon edge around itself, fills its icon with colour and pushes its neighbours aside. */
export function DiamondMenu({
  items = DEFAULT_ITEMS,
  onSelect,
  colors = DEFAULT_COLORS,
  background = "#14161c",
  push = 1,
  labels = true,
  autoPlay = true,
  paused,
  respectReducedMotion,
  ...rest
}: DiamondMenuProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const pushValue = toNumber(push, 1, 0, 2);
  const stageRef = useRef<HTMLDivElement>(null);
  const [used, setUsed] = useState(false);
  const [lit, setLit] = useState(autoPlay ? 0 : -1);
  const count = items.length;

  const lightNext = useLatest(() => setLit((lit + 1) % Math.max(1, count)));
  const playing = autoPlay && !used && !stopped;
  useEffect(() => {
    if (!playing) return undefined;
    const timer = setInterval(() => {
      if (!stageRef.current?.closest("[data-mxac-offscreen]")) lightNext.current();
    }, AUTO_PLAY_MS);
    return () => clearInterval(timer);
  }, [playing, lightNext]);

  const light = (index: number) => {
    setUsed(true);
    setLit(index);
  };
  const handleLeave = (event: PointerEvent) => {
    // A finger that lifts also "leaves"; the tapped diamond should stay lit.
    if (event.pointerType === "mouse") setLit(-1);
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={320}
      label="Diamond menu"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-diamond-menu-background": background,
        "--mxac-diamond-menu-count": Math.max(1, count),
        "--mxac-diamond-menu-caption-x": lit < 0 ? 0 : lit - (count - 1) / 2,
        "--mxac-diamond-menu-letters": items[lit]?.label.length ?? 0,
      }}
    >
      <div className="mxac-diamond-menu" ref={stageRef}>
        <ul className="mxac-diamond-menu-list">
          {items.map((item, index) => {
            const distance = lit < 0 ? 0 : index - lit;
            const away = Math.sign(distance) * 0.17 * 0.66 ** (Math.abs(distance) - 1) * pushValue;
            const side = Math.abs(distance) === 1 ? ((index % 2) * 2 - 1) * pushValue : 0;
            const content = (
              <>
                <svg
                  className="mxac-diamond-menu-edge"
                  viewBox="0 0 100 100"
                  aria-hidden="true"
                  focusable="false"
                >
                  {EDGE_PATHS.map((d) => (
                    <path d={d} pathLength={1} data-glow="" key={d} />
                  ))}
                  {EDGE_PATHS.map((d) => (
                    <path d={d} pathLength={1} key={d} />
                  ))}
                </svg>
                <span className="mxac-diamond-menu-icon" aria-hidden="true">
                  {renderIcon(item.icon)}
                  <span className="mxac-diamond-menu-fill">{renderIcon(item.icon)}</span>
                </span>
              </>
            );
            const shared = {
              className: "mxac-diamond-menu-tile",
              "aria-label": item.label,
              onPointerEnter: () => light(index),
              onPointerLeave: handleLeave,
              onFocus: () => light(index),
              onBlur: () => setLit(-1),
              onClick: () => {
                light(index);
                onSelect?.(item, index);
              },
            };
            return (
              <li
                className="mxac-diamond-menu-item"
                key={`${index}-${item.label}`}
                data-lit={index === lit}
                style={
                  {
                    "--mxac-diamond-menu-i": index,
                    "--mxac-diamond-menu-odd": index % 2,
                    "--mxac-diamond-menu-away": away,
                    "--mxac-diamond-menu-side": side,
                    "--mxac-diamond-menu-scale": index === lit ? 1.16 : 1,
                    "--mxac-diamond-menu-neon":
                      item.color ?? colors[index % Math.max(1, colors.length)] ?? "#39e67f",
                  } as CSSProperties
                }
              >
                {item.href ? (
                  <a {...shared} href={item.href} draggable={false}>
                    {content}
                  </a>
                ) : (
                  <button {...shared} type="button">
                    {content}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        {labels ? (
          <div className="mxac-diamond-menu-caption" aria-hidden="true">
            {items.map((item, index) => (
              <span
                className="mxac-diamond-menu-name"
                key={`${index}-${item.label}`}
                data-lit={index === lit}
              >
                {item.label}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </EffectRoot>
  );
}
